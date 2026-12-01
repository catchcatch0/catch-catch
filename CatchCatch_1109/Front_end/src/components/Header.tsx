import { FormEvent, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES } from "../types/product";
import Icon from "./Icon";

export default function Header({
  currentView,
  onLogin,
  onSignup,
  onLogout,
  onSearch,
  onSelectCategory,
  onNavigate,
  unreadCount,
}: {
  currentView: string;
  onLogin: () => void;
  onSignup: () => void;
  onLogout: () => void;
  onSearch: (term: string) => void;
  onSelectCategory: (category: string) => void;
  onNavigate: (view: string) => void;
  unreadCount: number;
}) {
  const { user } = useAuth();
  const nickname = user?.nickname;
  const isLoggedIn = Boolean(user);

  const [term, setTerm] = useState("");
  const [catOpen, setCatOpen] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(term);
  };

  return (
    <header className="header">
      <div className="utility">
        <div className="container utility-inner">
          <span>자연어 AI 검색 · 네이버 쇼핑 최저가 비교 <b>CATCHCATCH</b></span>
          {isLoggedIn ? (
            <div className="member-utility">
              <span><b>{nickname}님</b>, 반가워요</span>
              <i />
              <button type="button" onClick={() => onNavigate("mypage")}>마이페이지</button>
              <i />
              <button type="button" onClick={onLogout}>로그아웃</button>
            </div>
          ) : (
            <div>
              <button type="button" onClick={onLogin}>로그인</button>
              <i />
              <button type="button" onClick={onSignup}>회원가입</button>
            </div>
          )}
        </div>
      </div>

      <div className="container header-main">
        <button type="button" className="logo" onClick={() => onNavigate("home")} aria-label="캐치캐치 홈">
          CATCH<span>CATCH</span><em>●</em>
        </button>
        <form className="search" onSubmit={submit}>
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="CATCH 하고 싶은 상품을 입력해주세요. 예) 3만원 이하 회색 목도리 등..."
            aria-label="자연어 상품 검색"
          />
          <button type="submit" aria-label="검색"><Icon name="search" size={22} /></button>
        </form>
        <div className="quick-menu">
          <button
            type="button"
            className={isLoggedIn ? "member-button" : ""}
            onClick={() => (isLoggedIn ? onNavigate("mypage") : onLogin())}
          >
            <Icon name="user" />
            <span>{isLoggedIn ? "내 정보" : "마이"}</span>
            {isLoggedIn && <em />}
          </button>
          <button type="button" onClick={() => onNavigate("wishlist")}>
            <Icon name="heart" />
            <span>찜</span>
          </button>
          <button type="button" className="cart-button" onClick={() => onNavigate("catches")}>
            <Icon name="bell" />
            <span>CATCH</span>
            {unreadCount > 0 && <b>{unreadCount}</b>}
          </button>
        </div>
      </div>

      <nav className="gnb">
        <div className="container nav-inner">
          <button type="button" className="category-all" onClick={() => setCatOpen((prev) => !prev)}>
            <span className="hamburger" />전체 카테고리
          </button>
          {catOpen && (
            <div className="category-dropdown">
              {CATEGORIES.map((category) => (
                <button
                  type="button"
                  key={category}
                  onClick={() => {
                    setCatOpen(false);
                    onSelectCategory(category);
                  }}
                >
                  {category}
                </button>
              ))}
            </div>
          )}
          <button type="button" className={currentView === "home" ? "active" : ""} onClick={() => onNavigate("home")}>
            홈
          </button>
          <button
            type="button"
            className={currentView === "catch-deals" || currentView === "products" ? "active" : ""}
            onClick={() => onNavigate("catch-deals")}
          >
            CATCH 특가
          </button>
          <button
            type="button"
            className={currentView === "searchimport" ? "active" : ""}
            onClick={() => onNavigate("searchimport")}
          >
            상품 검색·등록
          </button>
          <button
            type="button"
            className={currentView === "board" || currentView === "postdetail" ? "active" : ""}
            onClick={() => onNavigate("board")}
          >
            장터
          </button>
        </div>
      </nav>
    </header>
  );
}
