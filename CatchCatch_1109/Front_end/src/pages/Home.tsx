import { FormEvent, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import { CATEGORIES, calcDropRate, formatPrice } from "../types/product";
import type { CatchAlertItem, Product } from "../types/product";

// TODO(건웅): GET /api/products (최근 뜨는 상품 / 인기 CATCH), GET /api/catches (추적 중 상품) 연동
export default function Home({
  products,
  trackedCatches,
  wishedIds,
  onNavigate,
  onSearch,
  onSelect,
  onCatch,
  onToggleWish,
  onMove,
  onOpenLogin,
}: {
  products: Product[];
  trackedCatches: CatchAlertItem[];
  wishedIds: number[];
  onNavigate: (v: string) => void;
  onSearch: (term: string) => void;
  onSelect: (p: Product) => void;
  onCatch: (p: Product) => void;
  onToggleWish: (p: Product) => void;
  onMove: (p: Product) => void;
  onOpenLogin: () => void;
}) {
  const { user } = useAuth();
  const [category, setCategory] = useState<string>("전체");
  const [searchInput, setSearchInput] = useState("");

  const popularProducts = products.slice(0, 4);
  const visible = [...products]
    .filter((p) => category === "전체" || p.category === category)
    .sort((a, b) => calcDropRate(b.current_price, b.prev_price) - calcDropRate(a.current_price, a.prev_price))
    .slice(0, 4);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    onSearch(searchInput.trim());
  };

  return (
    <main>
      <section className="catch-home container">
        {/* 상단 AI 자연어 검색 패널 (최종 화면 디자인 기반 + PRD v0.2 자연어 검색) */}
        <div className="catch-url-panel">
          <span className="eyebrow">AI NATURAL SEARCH · CATCH YOUR PRICE</span>
          <h1>
            원하는 조건을 말하듯 검색하세요.
            <br />
            <b>AI가 최저가순으로 찾아드려요.</b>
          </h1>
          <p>네이버 쇼핑 기반 상품 정제·최저가 비교부터 목표가 하락 알림까지 한 번에 확인하세요.</p>
          <form onSubmit={handleSubmit}>
            <span><Icon name="search" size={19} /></span>
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="CATCH 하고 싶은 상품을 입력해주세요. 예) 3만원 이하 회색 목도리 등..."
              aria-label="자연어 상품 검색"
            />
            <button type="submit">AI 검색</button>
          </form>
          <div className="search-tips">
            {["5만원 이하 무선 가습기", "3만원 이하 회색 목도리", "가성비 블루투스 스피커"].map((tip) => (
              <button type="button" key={tip} onClick={() => onSearch(tip)}>
                {tip}
              </button>
            ))}
          </div>
        </div>

        {/* 내가 추적 중인 상품 */}
        <div className="tracked-head">
          <div>
            <span className="live-label"><i className="live-dot" /> TRACKING</span>
            <h2>내가 추적 중인 상품</h2>
            <p>설정한 목표 가격 도달 여부를 지켜보고 있어요.</p>
          </div>
          <button type="button" onClick={() => onNavigate("catches")}>
            CATCH 전체보기 <Icon name="chevron" size={16} />
          </button>
        </div>

        {!user ? (
          <div className="empty" style={{ minHeight: "180px", border: "1px solid var(--line)", borderRadius: "14px" }}>
            <p style={{ marginBottom: "14px" }}>로그인하면 내가 설정한 목표가 상품을 여기서 바로 확인할 수 있어요.</p>
            <button type="button" className="primary" onClick={onOpenLogin}>로그인하고 목표가 확인하기</button>
          </div>
        ) : trackedCatches.length === 0 ? (
          <div className="empty" style={{ minHeight: "180px", border: "1px solid var(--line)", borderRadius: "14px" }}>
            <p style={{ marginBottom: "14px" }}>아직 추적 중인 상품이 없어요. 상품 카드에서 CATCH 버튼을 눌러 목표가를 걸어보세요.</p>
            <button type="button" className="primary" onClick={() => onNavigate("catch-deals")}>상품 둘러보기</button>
          </div>
        ) : (
          <div className="tracked-grid">
            {trackedCatches.slice(0, 2).map((item) => {
              const diff = item.product.current_price - item.target_price;
              const statusText =
                item.is_triggered || diff <= 0
                  ? "목표가 도달! 지금 바로 확인하세요"
                  : `목표가까지 ${formatPrice(diff)} 남음`;
              return (
                <article
                  className="tracked-card"
                  key={item.alert_id}
                  onClick={() => onSelect(item.product)}
                >
                  <div className="tracked-image">
                    <img src={item.product.image_url} alt={item.product.title} />
                    <span className="market-badge">{item.product.mall_name}</span>
                  </div>
                  <div className="tracked-info">
                    <span>{item.product.category}</span>
                    <h3>{item.product.title}</h3>
                    <dl>
                      <div><dt>현재가</dt><dd>{formatPrice(item.product.current_price)}</dd></div>
                      <div><dt>목표가</dt><dd>{formatPrice(item.target_price)}</dd></div>
                    </dl>
                    <p><i className="live-dot" /> {statusText}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCatch(item.product);
                    }}
                    aria-label={`${item.product.title} 목표가 수정`}
                  >
                    <Icon name="bell" size={18} />
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {/* 다른 유저들이 많이 등록한 상품 (인기 CATCH) */}
        <div className="popular-tracking">
          <div className="tracked-head">
            <div>
              <span className="live-label">POPULAR CATCH</span>
              <h2>다른 유저들이 많이 등록한 상품</h2>
            </div>
            <button type="button" onClick={() => onNavigate("catch-deals")}>
              TOP 상품 전체보기 <Icon name="chevron" size={16} />
            </button>
          </div>
          <div className="popular-grid">
            {popularProducts.map((product, index) => (
              <button type="button" key={product.product_id} onClick={() => onSelect(product)}>
                <em>0{index + 1}</em>
                <img src={product.image_url} alt="" />
                <span>
                  <small>{product.mall_name}</small>
                  <b>{product.title}</b>
                  <strong>{formatPrice(product.current_price)}</strong>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 최근 뜨고 있는 상품 (교수님 피드백 반영: 실시간 핫딜 대신 배치 수집 + 가격 하락/인기 추천) */}
      <section className="live-section">
        <div className="container">
          <div className="section-title">
            <div>
              <span className="live-label"><i className="live-dot" /> TRENDING &amp; PRICE DROP</span>
              <h2>최근 뜨고 있는 상품</h2>
              <p>수집된 상품 중 가격 하락폭과 관심도가 높은 상품을 모았어요</p>
            </div>
            <button type="button" onClick={() => onNavigate("catch-deals")}>
              전체보기 <Icon name="chevron" size={17} />
            </button>
          </div>

          <div className="category-tabs">
            {CATEGORIES.map((item) => (
              <button
                type="button"
                key={item}
                className={category === item ? "active" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="empty" style={{ minHeight: "220px" }}>
              <p>선택한 카테고리에 등록된 상품이 아직 없어요.</p>
            </div>
          ) : (
            <div className="product-grid">
              {visible.map((p) => (
                <ProductCard
                  key={p.product_id}
                  product={p}
                  isWished={wishedIds.includes(p.product_id)}
                  onClick={() => onSelect(p)}
                  onCatch={() => onCatch(p)}
                  onToggleWish={() => onToggleWish(p)}
                  onMove={() => onMove(p)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CATCH 3단계 소개 (뉴스레터 구독 박스는 제거) */}
      <section className="catch-intro container">
        <div className="catch-copy">
          <span>CATCH YOUR DEAL</span>
          <h2>기다리던 가격,<br />놓치지 않게 잡아드려요</h2>
          <p>원하는 조건으로 검색하고 목표가만 정해두세요.<br />가격이 내려가는 순간 바로 알려드릴게요.</p>
          <button type="button" onClick={() => products[0] && onCatch(products[0])}>
            CATCH 알림 설정하기 <Icon name="arrow" />
          </button>
        </div>
        <div className="catch-steps">
          <div>
            <b>01</b>
            <span className="step-icon"><Icon name="search" /></span>
            <strong>자연어로 찾고</strong>
            <p>AI가 조건을 파악해 최저가순 정렬해요</p>
          </div>
          <div>
            <b>02</b>
            <span className="step-icon"><span>₩</span></span>
            <strong>목표가를 정하면</strong>
            <p>가격 변동을 계속 지켜봐요</p>
          </div>
          <div>
            <b>03</b>
            <span className="step-icon"><Icon name="bell" /></span>
            <strong>바로 알려드려요</strong>
            <p>목표가 도달 시 알림을 보내요</p>
          </div>
        </div>
      </section>
    </main>
  );
}
