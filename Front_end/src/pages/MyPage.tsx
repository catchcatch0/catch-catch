// 담당: 건웅(CATCH·알림 탭), 동현(찜 탭, NotificationList) | PRD 8.6 (F-08, F-10) & 8.5 (F-12)
import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "../api/client";
import Icon from "../components/Icon";
import NotificationList from "../components/NotificationList";
import { formatPrice } from "../types/product";
import type { CatchAlertItem, Product } from "../types/product";

export default function MyPage({
  type,
  catches,
  wishedCount,
  onNavigate,
  onSelect,
  onCatch,
  onDeleteCatch,
  onMarkRead,
  onMove,
  onOpenLogin,
  nickname,
  email,
}: {
  type: "catches" | "mypage";
  catches: CatchAlertItem[];
  wishedCount: number;
  onNavigate: (v: string) => void;
  onSelect: (product: Product) => void;
  onCatch: (product: Product) => void;
  onDeleteCatch: (productId: number) => void;
  onMarkRead: (alertId: number) => void;
  onMove: (product: Product) => void;
  onOpenLogin: () => void;
  nickname?: string;
  email?: string;
}) {
  const [serverAlerts, setServerAlerts] = useState<CatchAlertItem[] | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!nickname) {
      setServerAlerts(null);
      return;
    }
    try {
      const res = await apiFetch<{ unread_count: number; items: CatchAlertItem[] }>(
        "/notifications"
      );
      if (Array.isArray(res.items)) {
        setServerAlerts(res.items);
      }
    } catch {
      // 서버 데이터 미연동 상태에서는 부모 props(catches)를 fallback으로 유지
    }
  }, [nickname]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const triggeredAlerts =
    serverAlerts !== null
      ? serverAlerts
      : catches.filter((c) => c.is_triggered);

  const unreadCount = triggeredAlerts.filter((c) => !c.is_read).length;

  const handleMarkRead = async (alertId: number) => {
    try {
      await apiFetch(`/notifications/${alertId}/read`, { method: "PATCH" });
      setServerAlerts((prev) =>
        prev ? prev.map((a) => (a.alert_id === alertId ? { ...a, is_read: true } : a)) : prev
      );
    } catch {
      // 로컬 샘플 알림일 경우 상태만 갱신
    }
    onMarkRead(alertId);
  };

  if (!nickname) {
    return (
      <main className="container simple-page">
        <div className="simple-title">
          <span>{type === "catches" ? "CATCH & ALERTS" : "MY ACTIVITY"}</span>
          <h1>{type === "catches" ? "CATCH 목표가 · 알림" : "마이페이지"}</h1>
        </div>
        <div className="empty">
          <Icon name="user" size={40} />
          <h2>로그인이 필요한 페이지예요</h2>
          <p>로그인하면 내가 설정한 목표가와 가격 도달 알림을 한눈에 확인할 수 있습니다.</p>
          <button type="button" className="primary" onClick={onOpenLogin}>로그인하기</button>
        </div>
      </main>
    );
  }

  // CATCH 목표가 · 도달 알림함 (헤더 CATCH 버튼)
  if (type === "catches") {
    return (
      <main className="container simple-page">
        <div className="simple-title">
          <span>CATCH &amp; ALERTS</span>
          <h1>CATCH 목표가 · 알림</h1>
        </div>

        {/* 도달한 알림 영역 (F-10: NotificationList 컴포넌트 사용) */}
        <NotificationList
          alerts={triggeredAlerts}
          onMarkRead={handleMarkRead}
          onMove={onMove}
          onSelectProduct={onSelect}
        />

        {/* 내가 추적 중인 목표가 목록 (F-08) */}
        <section>
          <h2 style={{ fontSize: "18px", marginBottom: "14px" }}>
            내가 설정한 목표가 ({catches.length}개)
          </h2>
          {catches.length === 0 ? (
            <div className="empty">
              <Icon name="bell" size={40} />
              <h2>설정된 목표가가 없어요</h2>
              <p>원하는 상품에서 CATCH 버튼을 눌러 목표 가격을 설정해보세요.</p>
              <button type="button" className="primary" onClick={() => onNavigate("catch-deals")}>
                상품 보러가기
              </button>
            </div>
          ) : (
            <div className="cart-layout">
              {catches.map((item) => (
                <div className="cart-item" key={item.alert_id}>
                  <img
                    src={item.product.image_url}
                    alt={item.product.title}
                    style={{ cursor: "pointer" }}
                    onClick={() => onSelect(item.product)}
                  />
                  <div>
                    <span>{item.product.mall_name} · {item.product.category}</span>
                    <strong style={{ cursor: "pointer" }} onClick={() => onSelect(item.product)}>
                      {item.product.title}
                    </strong>
                    <small>목표가: {formatPrice(item.target_price)} 이하</small>
                  </div>
                  <div className="cart-item-action">
                    <b>현재 {formatPrice(item.product.current_price)}</b>
                    <div className="btn-row">
                      <button type="button" className="outline" onClick={() => onCatch(item.product)}>
                        수정
                      </button>
                      <button
                        type="button"
                        className="outline"
                        onClick={() => onDeleteCatch(item.product_id)}
                      >
                        삭제
                      </button>
                      <button
                        type="button"
                        className="primary"
                        onClick={() => onMove(item.product)}
                      >
                        이동하기
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    );
  }

  // 마이페이지
  return (
    <main className="container simple-page">
      <div className="simple-title">
        <span>MY ACTIVITY</span>
        <h1>마이페이지</h1>
      </div>

      <div className="profile-card">
        <div className="avatar"><Icon name="user" size={30} /></div>
        <div>
          <span>안녕하세요</span>
          <h2>{nickname}님</h2>
          <p>{email ? `${email} · ` : ""}현재 <b>CATCH</b> 서비스를 이용 중이에요</p>
        </div>
        <button type="button" onClick={() => onNavigate("catches")}>
          알림함 바로가기 <Icon name="chevron" size={15} />
        </button>
      </div>

      <div className="my-stats">
        <div><b>{catches.length}</b><span>CATCH 목표가</span></div>
        <div><b>{unreadCount}</b><span>안 읽은 알림</span></div>
        <div><b>{wishedCount}</b><span>찜한 상품</span></div>
        <div><b>0</b><span>장터 게시물</span></div>
      </div>

      <div className="my-menu">
        <button type="button" onClick={() => onNavigate("catches")}>
          <Icon name="bell" />
          <span>
            <b>내 CATCH · 알림함</b>
            <small>목표가 설정 및 도달 알림을 확인해요</small>
          </span>
          <Icon name="chevron" />
        </button>
        <button type="button" onClick={() => onNavigate("wishlist")}>
          <Icon name="heart" />
          <span>
            <b>찜한 상품</b>
            <small>저장해 둔 관심 상품을 모아봐요</small>
          </span>
          <Icon name="chevron" />
        </button>
        <button type="button" onClick={() => onNavigate("board")}>
          <Icon name="comment" />
          <span>
            <b>장터 커뮤니티</b>
            <small>구매 인증샷과 댓글을 확인해요</small>
          </span>
          <Icon name="chevron" />
        </button>
      </div>
    </main>
  );
}