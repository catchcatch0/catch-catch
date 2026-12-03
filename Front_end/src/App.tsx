import { useState, useEffect, useCallback } from "react";
import { useAuth } from "./context/AuthContext";
import { apiFetch } from "./api/client";
import { sampleProducts } from "./types/product";
import type { CatchAlertItem, Product } from "./types/product";
import Icon from "./components/Icon";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Modal from "./components/Modal";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Wishlist from "./pages/Wishlist";
import MyPage from "./pages/MyPage";
import SearchImport from "./pages/SearchImport";
import Board from "./pages/Board";
import PostDetail from "./pages/PostDetail";

// 화면 전환은 view 문자열 상태로 관리한다.
// (home, products, catch-deals, wishlist, detail, catches, mypage, searchimport, board, postdetail)

export default function App() {
  const { user, logout: authLogout } = useAuth();
  const isLoggedIn = Boolean(user);

  const [view, setView] = useState("home");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("전체");
  const [selected, setSelected] = useState<Product>(sampleProducts[0]);
  const [modal, setModal] = useState<"login" | "catch" | null>(null);
  const [authModalMode, setAuthModalMode] = useState<"login" | "signup">("login");
  const [showLoginNotice, setShowLoginNotice] = useState(false);
  const [appBar, setAppBar] = useState(true);
  const [postId, setPostId] = useState<number | null>(null);

  // 로그인 상태에 따라 백엔드 GET /api/wishlists 및 GET /api/notifications 와 동기화
  const [wishedIds, setWishedIds] = useState<number[]>([]);
  const [serverUnreadCount, setServerUnreadCount] = useState<number>(0);
  const [catches, setCatches] = useState<CatchAlertItem[]>([
    {
      alert_id: 1,
      product_id: sampleProducts[1].product_id,
      target_price: 23000,
      is_triggered: false,
      is_read: false,
      triggered_price: null,
      triggered_at: null,
      product: sampleProducts[1],
    },
    {
      alert_id: 2,
      product_id: sampleProducts[2].product_id,
      target_price: 27000,
      is_triggered: true,
      is_read: false,
      triggered_price: 26900,
      triggered_at: new Date().toISOString(),
      product: sampleProducts[2],
    },
  ]);

  const syncNotifications = useCallback(async () => {
    if (!isLoggedIn) {
      setServerUnreadCount(0);
      return;
    }
    try {
      const res = await apiFetch<{
        unread_count: number;
        items?: CatchAlertItem[];
      }>("/notifications");

      setServerUnreadCount(res.unread_count ?? 0);
      if (Array.isArray(res.items) && res.items.length > 0) {
        setCatches(res.items);
      }
    } catch {
      // 백엔드 미실행 또는 초기 상태일 경우 기존 상태 유지
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) {
      setWishedIds([]);
      setServerUnreadCount(0);
      return;
    }

    apiFetch<{ product_ids: number[] }>("/wishlists")
      .then((res) => setWishedIds(res.product_ids || []))
      .catch((err) => console.error("찜 목록 조회 실패:", err));

    syncNotifications();

    const handleFocus = () => syncNotifications();
    window.addEventListener("focus", handleFocus);
    const intervalId = window.setInterval(syncNotifications, 30_000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.clearInterval(intervalId);
    };
  }, [isLoggedIn, syncNotifications]);

  const unreadCount = isLoggedIn ? serverUnreadCount : 0;

  const navigate = (v: string) => {
    setView(v);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const search = (term: string) => {
    setQuery(term);
    setCategoryFilter("전체");
    navigate("products");
  };

  const selectCategory = (category: string) => {
    setQuery("");
    setCategoryFilter(category);
    navigate("catch-deals");
  };

  const selectProduct = (p: Product) => {
    setSelected(p);
    navigate("detail");
  };

  // A안 확정: 외부 판매 페이지 이동은 로그인 없이 바로 product_url 오픈
  const moveToStore = (product: Product) => {
    window.open(product.product_url, "_blank", "noopener,noreferrer");
  };

  const openAuthModal = (mode: "login" | "signup") => {
    setAuthModalMode(mode);
    setModal("login");
  };

  const openCatchModal = (product: Product) => {
    if (!isLoggedIn) {
      openAuthModal("login");
      return;
    }
    setSelected(product);
    setModal("catch");
  };

  const toggleWish = async (product: Product) => {
    if (!isLoggedIn) {
      openAuthModal("login");
      return;
    }
    const alreadyWished = wishedIds.includes(product.product_id);
    try {
      if (alreadyWished) {
        await apiFetch(`/wishlists/${product.product_id}`, { method: "DELETE" });
        setWishedIds((prev) => prev.filter((id) => id !== product.product_id));
      } else {
        await apiFetch("/wishlists", {
          method: "POST",
          body: JSON.stringify({ product_id: product.product_id }),
        });
        setWishedIds((prev) => [...new Set([...prev, product.product_id])]);
      }
    } catch (err) {
      console.error("찜하기 처리 실패:", err);
    }
  };

  const saveCatch = async (product: Product, targetPrice: number) => {
    try {
      const saved = await apiFetch<CatchAlertItem>("/catches", {
        method: "POST",
        body: JSON.stringify({
          product_id: product.product_id,
          target_price: targetPrice,
        }),
      });

      setCatches((prev) => {
        const nextItem: CatchAlertItem = {
          ...saved,
          product: saved.product ?? product,
        };
        const exists = prev.some((c) => c.product_id === product.product_id);
        return exists
          ? prev.map((c) => (c.product_id === product.product_id ? nextItem : c))
          : [nextItem, ...prev];
      });
      syncNotifications();
    } catch (err) {
      console.error("목표가 저장 실패:", err);
      setCatches((prev) => {
        const existing = prev.find((c) => c.product_id === product.product_id);
        if (existing) {
          return prev.map((c) =>
            c.product_id === product.product_id
              ? { ...c, target_price: targetPrice, is_triggered: false, is_read: false }
              : c
          );
        }
        return [
          {
            alert_id: Date.now(),
            product_id: product.product_id,
            target_price: targetPrice,
            is_triggered: false,
            is_read: false,
            triggered_price: null,
            triggered_at: null,
            product,
          },
          ...prev,
        ];
      });
    }
  };

  const deleteCatch = async (productId: number) => {
    try {
      await apiFetch(`/catches/${productId}`, { method: "DELETE" });
    } catch (err) {
      console.error("목표가 삭제 실패:", err);
    }
    setCatches((prev) => prev.filter((c) => c.product_id !== productId));
    syncNotifications();
  };

  const markAlertRead = async (alertId: number) => {
    const target = catches.find((c) => c.alert_id === alertId);
    if (target?.is_read) return;

    try {
      await apiFetch(`/notifications/${alertId}/read`, { method: "PATCH" });
    } catch {
      // 로컬 샘플 알림일 경우 무시
    }
    setCatches((prev) =>
      prev.map((c) => (c.alert_id === alertId ? { ...c, is_read: true } : c))
    );
    setServerUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const completeAuthentication = () => {
    setShowLoginNotice(true);
    setModal(null);
  };

  const logout = () => {
    authLogout();
    setShowLoginNotice(false);
    setServerUnreadCount(0);
    navigate("home");
  };

  return (
    <div className="app">
      {appBar && (
        <div className="app-bar">
          <div className="container">
            <span className="app-mark">C</span>
            <div>
              <b>원하는 조건을 말하듯 검색하고 최저가를 CATCH 하세요</b>
              <small>목표가 도달 시 바로 알림을 받아볼 수 있어요</small>
            </div>
            <button type="button" className="download" onClick={() => navigate("searchimport")}>
              상품 찾아보기
            </button>
            <button type="button" className="bar-close" onClick={() => setAppBar(false)} aria-label="배너 닫기">
              <Icon name="close" size={18} />
            </button>
          </div>
        </div>
      )}

      <Header
        currentView={view}
        onLogin={() => openAuthModal("login")}
        onSignup={() => openAuthModal("signup")}
        onLogout={logout}
        onSearch={search}
        onSelectCategory={selectCategory}
        onNavigate={navigate}
        unreadCount={unreadCount}
      />

      {showLoginNotice && (
        <div className="login-notice">
          <span><Icon name="check" size={17} /></span>
          <div>
            <b>로그인되었습니다</b>
            <small>이제 찜하기, CATCH 목표가 알림, 장터 글쓰기를 이용할 수 있어요.</small>
          </div>
          <button type="button" onClick={() => setShowLoginNotice(false)} aria-label="로그인 알림 닫기">
            <Icon name="close" size={16} />
          </button>
        </div>
      )}

      {view === "home" && (
        <Home
          products={sampleProducts}
          trackedCatches={catches}
          wishedIds={isLoggedIn ? wishedIds : []}
          onNavigate={navigate}
          onSearch={search}
          onSelect={selectProduct}
          onCatch={openCatchModal}
          onToggleWish={toggleWish}
          onMove={moveToStore}
          onOpenLogin={() => openAuthModal("login")}
        />
      )}

      {(view === "products" || view === "catch-deals") && (
        <Products
          products={sampleProducts}
          query={query}
          initialCategory={categoryFilter}
          catchDeals={view === "catch-deals"}
          wishedIds={isLoggedIn ? wishedIds : []}
          onSelect={selectProduct}
          onCatch={openCatchModal}
          onToggleWish={toggleWish}
          onMove={moveToStore}
          onSearch={search}
          onGoSearchImport={() => navigate("searchimport")}
        />
      )}

      {view === "wishlist" && (
        <Wishlist
          products={sampleProducts}
          wishedIds={isLoggedIn ? wishedIds : []}
          onSelect={selectProduct}
          onCatch={openCatchModal}
          onToggleWish={toggleWish}
          onMove={moveToStore}
          onNavigate={navigate}
          onOpenLogin={() => openAuthModal("login")}
        />
      )}

      {view === "detail" && (
        <ProductDetail
          product={selected}
          isWished={isLoggedIn && wishedIds.includes(selected.product_id)}
          onCatch={() => openCatchModal(selected)}
          onToggleWish={() => toggleWish(selected)}
          onMove={() => moveToStore(selected)}
        />
      )}

      {(view === "catches" || view === "mypage") && (
        <MyPage
          type={view}
          catches={catches}
          wishedCount={wishedIds.length}
          onNavigate={navigate}
          onSelect={selectProduct}
          onCatch={openCatchModal}
          onDeleteCatch={deleteCatch}
          onMarkRead={markAlertRead}
          onMove={moveToStore}
          onOpenLogin={() => openAuthModal("login")}
          nickname={user?.nickname}
          email={user?.email}
        />
      )}

      {view === "searchimport" && (
        <SearchImport onRequireLogin={() => openAuthModal("login")} />
      )}

      {view === "board" && (
        <Board
          onSelectPost={(id) => {
            setPostId(id);
            navigate("postdetail");
          }}
          onRequireLogin={() => openAuthModal("login")}
        />
      )}

      {view === "postdetail" && (
        <PostDetail postId={postId} onBack={() => navigate("board")} />
      )}

      <Footer onNavigate={navigate} />

      {modal && (
        <Modal
          type={modal}
          initialAuthMode={authModalMode}
          product={selected}
          onClose={() => setModal(null)}
          onAuthenticated={completeAuthentication}
          onSaveCatch={saveCatch}
        />
      )}

      <nav className="mobile-nav">
        <button type="button" onClick={() => navigate("home")}>
          <Icon name="home" /><span>홈</span>
        </button>
        <button type="button" onClick={() => navigate("catch-deals")}>
          <Icon name="search" /><span>검색</span>
        </button>
        <button type="button" onClick={() => navigate("board")}>
          <Icon name="comment" /><span>장터</span>
        </button>
        <button type="button" onClick={() => (isLoggedIn ? navigate("mypage") : openAuthModal("login"))}>
          <Icon name="user" /><span>활동</span>
        </button>
      </nav>
    </div>
  );
}