import { useMemo } from "react";
import Icon from "../components/Icon";
import { calcDropRate, formatPrice, formatRelativeTime } from "../types/product";
import type { PriceHistoryPoint, Product } from "../types/product";

// TODO(건웅):
// 1. GET  /api/products/:id                상품 상세 + 통계(최저/최고/평균)
// 2. GET  /api/products/:id/price-history  가격 변동 이력 차트
// 3. POST /api/products/:id/ai-comment     AI 구매 타이밍 코멘트 (24시간 캐시)
export default function ProductDetail({
  product,
  isWished,
  onCatch,
  onToggleWish,
  onMove,
}: {
  product: Product;
  isWished: boolean;
  onCatch: () => void;
  onToggleWish: () => void;
  onMove: () => void;
}) {
  const dropRate = calcDropRate(product.current_price, product.prev_price);

  // 백엔드 연동 전 UI 미리보기용 샘플 가격 추이
  const sampleHistory: PriceHistoryPoint[] = useMemo(() => {
    const base = product.prev_price ?? Math.round(product.current_price * 1.12);
    return [
      { price: base, source: "CRAWLER", checked_at: new Date(Date.now() - 6 * 86400000).toISOString() },
      { price: Math.round(base * 0.97), source: "CRAWLER", checked_at: new Date(Date.now() - 4 * 86400000).toISOString() },
      { price: Math.round(base * 0.95), source: "CRAWLER", checked_at: new Date(Date.now() - 2 * 86400000).toISOString() },
      { price: product.current_price, source: "CRAWLER", checked_at: product.price_changed_at || new Date().toISOString() },
    ];
  }, [product]);

  const prices = sampleHistory.map((h) => h.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const avgPrice = Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length);

  // 간단한 SVG 라인 차트 좌표 계산
  const chartPoints = useMemo(() => {
    const w = 480;
    const h = 150;
    const pad = 18;
    const range = Math.max(1, maxPrice - minPrice);
    return sampleHistory
      .map((pt, idx) => {
        const x = pad + (idx * (w - pad * 2)) / Math.max(1, sampleHistory.length - 1);
        const y = h - pad - ((pt.price - minPrice) / range) * (h - pad * 2);
        return `${x},${y}`;
      })
      .join(" ");
  }, [sampleHistory, minPrice, maxPrice]);

  return (
    <main className="container detail">
      <div className="breadcrumb">
        홈 <Icon name="chevron" size={13} /> {product.category} <Icon name="chevron" size={13} /> {product.mall_name}
      </div>

      <div className="detail-grid">
        <div className="detail-image">
          <img src={product.image_url} alt={product.title} />
          <span className={`deal-tag ${dropRate > 0 ? "" : "neutral"}`}>
            {dropRate > 0 ? `${dropRate}% 하락` : product.category}
          </span>
          <span className="market-ribbon">{product.mall_name}</span>
        </div>

        <div className="detail-info">
          <div className="detail-brand">
            <span>{product.mall_name} · {product.category}</span>
            <button
              type="button"
              className={isWished ? "liked" : ""}
              onClick={onToggleWish}
              aria-label="찜하기"
            >
              <Icon name="heart" />
            </button>
          </div>

          <h1>{product.title}</h1>

          <div className="detail-price">
            {product.prev_price && product.prev_price > product.current_price && (
              <del>직전가 {formatPrice(product.prev_price)}</del>
            )}
            <div>
              {dropRate > 0 && <b>{dropRate}% ↓</b>}
              <strong>{formatPrice(product.current_price)}</strong>
            </div>
          </div>

          <div className="detail-benefit">
            <span>판매처</span>
            <p>
              <b>{product.mall_name}</b>
              <br />
              <small>최근 확인: {formatRelativeTime(product.price_changed_at)}</small>
            </p>
          </div>

          <div className="detail-benefit">
            <span>배송비</span>
            <p>
              <b>판매 페이지에서 별도 확인</b>
              <br />
              <small>네이버 쇼핑 API 기준 최저가(배송비 미포함)</small>
            </p>
          </div>

          <button type="button" className="catch-button" onClick={onCatch}>
            <Icon name="bell" /> 목표가가 되면 알려주세요 <span>목표가 설정</span>
          </button>

          <div className="detail-actions">
            <button
              type="button"
              className="outline"
              onClick={onToggleWish}
              style={
                isWished
                  ? {
                      backgroundColor: "#fff1f0",
                      borderColor: "#ff4b31",
                      color: "#ff4b31",
                      transition: "all 0.2s ease",
                    }
                  : {
                      backgroundColor: "#ffffff",
                      borderColor: "#111827",
                      color: "#111827",
                      transition: "all 0.2s ease",
                    }
              }
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill={isWished ? "#ff4b31" : "none"}
                stroke={isWished ? "#ff4b31" : "currentColor"}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              {isWished ? "찜 해제" : "찜하기"}
            </button>
            <button type="button" className="primary" onClick={onMove}>
              판매 페이지 이동하기 <Icon name="arrow" size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* PRD F-06: 가격 추이 차트 & AI 구매 타이밍 코멘트 */}
      <section className="detail-analytics">
        <div className="analytics-card">
          <span className="eyebrow">PRICE HISTORY</span>
          <h2>최근 가격 변동 추이</h2>
          <p>수집된 가격 기록을 바탕으로 최저가와 평균가를 비교해 드려요.</p>
          <div style={{ marginTop: "16px", background: "#fff", borderRadius: "10px", padding: "12px", border: "1px solid var(--line)" }}>
            <svg viewBox="0 0 480 150" style={{ width: "100%", height: "150px", display: "block" }}>
              <polyline
                fill="none"
                stroke="#ff4b31"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartPoints}
              />
            </svg>
          </div>
          <div className="price-stats-row">
            <div><small>역대 최저가</small><b>{formatPrice(minPrice)}</b></div>
            <div><small>평균 가격</small><b>{formatPrice(avgPrice)}</b></div>
            <div><small>역대 최고가</small><b>{formatPrice(maxPrice)}</b></div>
          </div>
        </div>

        <div className="analytics-card">
          <span className="eyebrow">AI BUYING TIMING</span>
          <h2>AI 구매 타이밍 코멘트</h2>
          <p>
            {product.ai_comment ||
              `현재 가격(${formatPrice(product.current_price)})은 최근 평균가(${formatPrice(avgPrice)})보다 ${
                avgPrice > product.current_price ? "낮은 구간으로 구매를 고려하기 좋습니다." : "높거나 비슷한 수준입니다. 목표가 CATCH 알림 설정을 추천해요."
              }`}
          </p>
          <p style={{ marginTop: "12px", fontSize: "11px", color: "#888" }}>
            * 백엔드 `POST /api/products/:id/ai-comment` 연동 시 Gemini 분석 결과가 24시간 캐시로 표시됩니다.
          </p>
        </div>
      </section>
    </main>
  );
}