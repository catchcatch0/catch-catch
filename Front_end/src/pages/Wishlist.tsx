// 담당: 동현 | PRD 8.5 찜 (F-07)
// 구현할 API:
//   GET    /api/wishlists             내 찜 목록 조회 (로그인 필요)
//   DELETE /api/wishlists/:productId  찜 삭제 (로그인 필요)
// API 호출은 src/api/client.ts 의 apiFetch 를 사용한다.
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import type { Product } from "../types/product";

export default function Wishlist({
  products,
  wishedIds,
  onSelect,
  onCatch,
  onToggleWish,
  onMove,
  onNavigate,
  onOpenLogin,
}: {
  products: Product[];
  wishedIds: number[];
  onSelect: (p: Product) => void;
  onCatch: (p: Product) => void;
  onToggleWish: (p: Product) => void;
  onMove: (p: Product) => void;
  onNavigate: (view: string) => void;
  onOpenLogin: () => void;
}) {
  const { user } = useAuth();
  const wishedProducts = products.filter((p) => wishedIds.includes(p.product_id));

  return (
    <main className="container listing">
      <div className="breadcrumb">홈 <Icon name="chevron" size={13} /> 찜한 상품</div>
      <div className="listing-head">
        <div>
          <span className="eyebrow">MY WISHLIST</span>
          <h1>찜한 상품</h1>
          <p>관심 있는 상품을 모아두고 가격 변동과 목표가를 함께 관리할 수 있어요.</p>
        </div>
        <b>{user ? `${wishedProducts.length}개의 상품` : "로그인 필요"}</b>
      </div>

      {!user ? (
        <div className="empty">
          <Icon name="heart" size={38} />
          <h2>로그인 후 찜한 상품을 볼 수 있어요</h2>
          <p>마음에 드는 상품을 찜해두면 언제든 한곳에서 모아볼 수 있습니다.</p>
          <button type="button" className="primary" onClick={onOpenLogin}>로그인하기</button>
        </div>
      ) : wishedProducts.length === 0 ? (
        <div className="empty">
          <Icon name="heart" size={38} />
          <h2>아직 찜한 상품이 없어요</h2>
          <p>상품 카드의 하트 버튼을 눌러 관심 상품을 담아보세요.</p>
          <button type="button" className="primary" onClick={() => onNavigate("catch-deals")}>
            상품 둘러보기
          </button>
        </div>
      ) : (
        <div className="product-grid wide wishlist-grid">
          {wishedProducts.map((p) => (
            <ProductCard
              key={p.product_id}
              product={p}
              isWished
              onClick={() => onSelect(p)}
              onCatch={() => onCatch(p)}
              onToggleWish={() => onToggleWish(p)}
              onMove={() => onMove(p)}
            />
          ))}
        </div>
      )}
    </main>
  );
}
