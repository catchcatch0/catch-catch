import Icon from "./Icon";
import { calcDropRate, formatPrice, formatRelativeTime } from "../types/product";
import type { Product } from "../types/product";

function getRibbonClass(mallName: string): string {
  const lower = mallName.toLowerCase();
  if (lower.includes("네이버") || lower.includes("naver")) return "naver";
  if (lower.includes("쿠팡") || lower.includes("coupang")) return "coupang";
  return "";
}

export default function ProductCard({
  product,
  isWished = false,
  onClick,
  onCatch,
  onToggleWish,
  onMove,
}: {
  product: Product;
  isWished?: boolean;
  onClick: () => void;
  onCatch: () => void;
  onToggleWish: () => void;
  onMove?: () => void;
}) {
  const dropRate = calcDropRate(product.current_price, product.prev_price);

  return (
    <article className="product-card">
      <div className="product-image" onClick={onClick}>
        <img src={product.image_url} alt={product.title} />
        <span className={`deal-tag ${dropRate > 0 ? "" : "neutral"}`}>
          {dropRate > 0 ? `${dropRate}% 하락` : product.category}
        </span>
        <span className={`market-ribbon ${getRibbonClass(product.mall_name)}`}>
          {product.mall_name}
        </span>
        <button
          type="button"
          className={`heart ${isWished ? "liked" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWish();
          }}
          aria-label="찜하기"
        >
          <Icon name="heart" size={19} />
        </button>
      </div>

      <button type="button" className="product-info" onClick={onClick}>
        <span className="brand">{product.mall_name} · {product.category}</span>
        <strong>{product.title}</strong>
        <div className="price">
          {dropRate > 0 && <b>{dropRate}% ↓</b>}
          <em>{formatPrice(product.current_price)}</em>
        </div>
        {product.prev_price && product.prev_price > product.current_price && (
          <del>{formatPrice(product.prev_price)}</del>
        )}
      </button>

      <div className="product-foot">
        <span><i className="live-dot" />{formatRelativeTime(product.price_changed_at)}</span>
        <div className="product-foot-actions">
          {onMove && (
            <button type="button" className="direct-link" onClick={onMove}>
              바로가기
            </button>
          )}
          <button type="button" onClick={onCatch}>
            <Icon name="bell" size={14} /> CATCH
          </button>
        </div>
      </div>
    </article>
  );
}
