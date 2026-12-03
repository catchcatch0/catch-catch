// 담당: 재윤 | PRD 8.4 외부 실시간 검색 후 등록 (F-13, 필수)
// 구현할 API:
//   GET  /api/external/search?q=       네이버 쇼핑 검색 (자연어 파싱 + 가격 낮은순 정렬)
//   POST /api/products/import          선택한 상품을 DB 에 등록 (로그인 필요)
// API 호출은 src/api/client.ts 의 apiFetch 를 사용한다.
import { FormEvent, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import { formatPrice, sampleProducts } from "../types/product";
import type { ExternalSearchItem } from "../types/product";

export default function SearchImport({
  onRequireLogin,
}: {
  onRequireLogin: () => void;
}) {
  const { user } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [importedIds, setImportedIds] = useState<string[]>([]);

  // TODO(재윤): GET /api/external/search?q= 응답 데이터로 교체
  const previewResults: ExternalSearchItem[] = searchedQuery
    ? sampleProducts
        .filter((p) =>
          `${p.title} ${p.category} ${p.mall_name}`
            .toLowerCase()
            .includes(searchedQuery.toLowerCase()) ||
          searchedQuery.split(/\s+/).some((w) => w && p.title.toLowerCase().includes(w.toLowerCase()))
        )
        .sort((a, b) => a.current_price - b.current_price)
        .map((p) => ({
          external_id: String(p.product_id),
          title: p.title,
          mall_name: p.mall_name,
          price: p.current_price,
          image_url: p.image_url,
          product_url: p.product_url,
        }))
    : [];

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!keyword.trim()) return;
    setSearchedQuery(keyword.trim());
  };

  const handleImport = (item: ExternalSearchItem) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    // TODO(재윤): POST /api/products/import { q: searchedQuery, external_id: item.external_id } 호출
    if (!importedIds.includes(item.external_id)) {
      setImportedIds((prev) => [...prev, item.external_id]);
    }
  };

  return (
    <main className="container listing">
      <div className="breadcrumb">홈 <Icon name="chevron" size={13} /> 상품 검색·등록</div>

      <div className="listing-head">
        <div>
          <span className="eyebrow">NAVER SHOPPING LIVE SEARCH</span>
          <h1>상품 검색·등록</h1>
          <p>DB에 없는 상품도 네이버 쇼핑에서 낮은 가격순으로 찾고, 바로 추적 목록에 등록할 수 있어요.</p>
        </div>
        <b>{previewResults.length}개의 검색 결과</b>
      </div>

      <form className="external-search-box" onSubmit={handleSearch}>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="찾고 싶은 상품이나 조건을 입력하세요 (예: 무선 가습기, 회색 목도리)"
          aria-label="네이버 쇼핑 검색어"
        />
        <button type="submit">네이버 검색</button>
      </form>

      {!searchedQuery ? (
        <div className="empty">
          <Icon name="search" size={38} />
          <h2>원하는 상품을 검색해보세요</h2>
          <p>검색 결과를 낮은 가격순으로 확인하고, 원하는 상품만 골라 DB 추적 대상에 등록할 수 있습니다.</p>
          <div className="empty-chips">
            {["가습기", "목도리", "스피커"].map((chip) => (
              <button
                type="button"
                key={chip}
                onClick={() => {
                  setKeyword(chip);
                  setSearchedQuery(chip);
                }}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      ) : previewResults.length === 0 ? (
        <div className="empty">
          <Icon name="search" size={38} />
          <h2>&apos;{searchedQuery}&apos; 검색 결과가 없어요</h2>
          <p>백엔드 `GET /api/external/search` 연동 후 네이버 쇼핑 API 실시간 결과가 이곳에 표시됩니다.</p>
        </div>
      ) : (
        <div className="product-grid wide">
          {previewResults.map((item) => {
            const isImported = importedIds.includes(item.external_id);
            return (
              <article className="product-card" key={item.external_id}>
                <div
                  className="product-image"
                  onClick={() => window.open(item.product_url, "_blank", "noopener,noreferrer")}
                >
                  <img src={item.image_url} alt={item.title} />
                  <span className="deal-tag neutral">네이버 검색</span>
                  <span className="market-ribbon">{item.mall_name}</span>
                </div>
                <div className="product-info">
                  <span className="brand">{item.mall_name}</span>
                  <strong>{item.title}</strong>
                  <div className="price"><em>{formatPrice(item.price)}</em></div>
                </div>
                <div className="product-foot">
                  <button
                    type="button"
                    className="direct-link"
                    onClick={() => window.open(item.product_url, "_blank", "noopener,noreferrer")}
                  >
                    판매 페이지 이동
                  </button>
                  <button type="button" onClick={() => handleImport(item)}>
                    <Icon name={isImported ? "check" : "plus"} size={14} />
                    {isImported ? "등록 완료" : "추적 등록"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
