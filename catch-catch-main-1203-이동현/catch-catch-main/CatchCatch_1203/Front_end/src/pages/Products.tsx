import { useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import { CATEGORIES, SORT_LABELS, calcDropRate, formatPrice } from "../types/product";
import type { ParsedQuery, Product, SortOption } from "../types/product";

// TODO(건웅): GET /api/products?q=&category=&sort=&page=&limit= 연동 및 parsed_query 수신
export default function Products({
  products,
  query,
  initialCategory = "전체",
  catchDeals = false,
  wishedIds,
  onSelect,
  onCatch,
  onToggleWish,
  onMove,
  onSearch,
  onGoSearchImport,
}: {
  products: Product[];
  query: string;
  initialCategory?: string;
  catchDeals?: boolean;
  wishedIds: number[];
  onSelect: (p: Product) => void;
  onCatch: (p: Product) => void;
  onToggleWish: (p: Product) => void;
  onMove: (p: Product) => void;
  onSearch: (term: string) => void;
  onGoSearchImport: () => void;
}) {
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [sort, setSort] = useState<SortOption>(catchDeals ? "drop_recent" : "price_asc");

  useEffect(() => {
    setActiveCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setSort(catchDeals ? "drop_recent" : "price_asc");
  }, [catchDeals, query]);

  // 임시 클라이언트 AI 해석 예시 (실제 연동 시 GET /api/products 응답의 parsed_query 사용)
  const parsedQueryPreview: ParsedQuery | null = useMemo(() => {
    if (!query.trim()) return null;
    const priceMatch = query.match(/(\d+)\s*만\s*원/);
    const maxPrice = priceMatch ? Number(priceMatch[1]) * 10000 : null;
    const keyword = query.replace(/(\d+)\s*만\s*원\s*(이하|미만)?/g, "").trim() || query.trim();
    return { keyword, max_price: maxPrice, category: null };
  }, [query]);

  const result = useMemo(() => {
    const filtered = products.filter((p) => {
      const matchCategory = activeCategory === "전체" || p.category === activeCategory;
      const matchDropOnly = !catchDeals || (p.prev_price !== null && p.prev_price > p.current_price);
      if (!query.trim()) return matchCategory && matchDropOnly;

      const kw = (parsedQueryPreview?.keyword || query).toLowerCase();
      const matchKeyword = `${p.mall_name} ${p.title} ${p.category}`.toLowerCase().includes(kw) ||
        kw.split(/\s+/).some((word) => word && `${p.title} ${p.category}`.toLowerCase().includes(word));
      const matchMaxPrice =
        !parsedQueryPreview?.max_price || p.current_price <= parsedQueryPreview.max_price;
      return matchCategory && matchKeyword && matchMaxPrice;
    });

    return [...filtered].sort((a, b) => {
      if (sort === "price_asc") return a.current_price - b.current_price;
      if (sort === "drop_rate") {
        return calcDropRate(b.current_price, b.prev_price) - calcDropRate(a.current_price, a.prev_price);
      }
      if (sort === "drop_recent") {
        const ta = a.price_changed_at ? new Date(a.price_changed_at).getTime() : 0;
        const tb = b.price_changed_at ? new Date(b.price_changed_at).getTime() : 0;
        return tb - ta;
      }
      return b.product_id - a.product_id;
    });
  }, [products, activeCategory, query, catchDeals, sort, parsedQueryPreview]);

  return (
    <main className="container listing">
      <div className="breadcrumb">
        홈 <Icon name="chevron" size={13} /> {query ? "자연어 검색 결과" : "CATCH 특가"}
      </div>

      <div className="listing-head">
        <div>
          <span className="eyebrow">{query ? "AI NATURAL SEARCH" : "PRICE DROP DEALS"}</span>
          <h1>{query ? `'${query}' 검색 결과` : "CATCH 특가"}</h1>
          <p>
            {query
              ? "AI가 검색 의도를 파악해 낮은 가격순으로 정렬했어요."
              : "최근 가격이 하락한 상품을 모아 빠르게 보여드려요."}
          </p>
        </div>
        <b>{result.length}개의 상품</b>
      </div>

      {parsedQueryPreview && (
        <div className="ai-parsed-banner">
          <span className="badge">AI 검색 해석</span>
          <span>키워드: <b>{parsedQueryPreview.keyword}</b></span>
          {parsedQueryPreview.max_price && (
            <span>예산 상한: <b>{formatPrice(parsedQueryPreview.max_price)} 이하</b></span>
          )}
          {parsedQueryPreview.category && (
            <span>카테고리: <b>{parsedQueryPreview.category}</b></span>
          )}
        </div>
      )}

      <div className="filter-row">
        <div className="filter-cats">
          {CATEGORIES.map((c) => (
            <button
              type="button"
              className={activeCategory === c ? "active" : ""}
              onClick={() => setActiveCategory(c)}
              key={c}
            >
              {c}
            </button>
          ))}
        </div>
        <select
          className="filter-select"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          aria-label="정렬 기준"
        >
          {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
            <option key={key} value={key}>{SORT_LABELS[key]}</option>
          ))}
        </select>
      </div>

      {result.length > 0 ? (
        <div className="product-grid wide">
          {result.map((p) => (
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
      ) : (
        <div className="empty">
          <Icon name="search" size={36} />
          <h2>조건에 맞는 상품이 아직 DB에 없어요</h2>
          <p>다른 검색어를 입력하거나 네이버 쇼핑에서 실시간으로 검색해 바로 등록할 수 있어요.</p>
          <div className="empty-chips">
            {["무선 가습기", "회색 목도리", "스피커"].map((kw) => (
              <button type="button" key={kw} onClick={() => onSearch(kw)}>{kw}</button>
            ))}
          </div>
          <button type="button" className="primary" onClick={onGoSearchImport}>
            네이버 쇼핑에서 직접 검색·등록하기
          </button>
        </div>
      )}
    </main>
  );
}
