// 담당: 재윤 | PRD 8.4 외부 실시간 검색 후 등록 (F-13, 필수)
// 구현할 API:
//   GET  /api/external/search?q=       네이버 쇼핑 검색 (자연어 파싱 + 가격 낮은순 정렬)
//   POST /api/products/import          선택한 상품을 DB 에 등록 (로그인 필요)
// API 호출은 src/api/client.ts 의 apiFetch 를 사용한다.
import { FormEvent, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch, ApiError } from "../api/client";
import Icon from "../components/Icon";
import { formatPrice } from "../types/product";
import type { ExternalSearchItem } from "../types/product";

interface SearchResultItem extends ExternalSearchItem {
  is_imported?: boolean;
}

interface ExternalSearchResponse {
  query: string;
  parsed?: {
    keyword: string;
    max_price: number | null;
    category: string | null;
  };
  items: SearchResultItem[];
}

interface ImportProductResponse {
  message: string;
  alreadyExists?: boolean;
}

export default function SearchImport({
  onRequireLogin,
}: {
  onRequireLogin: () => void;
}) {
  const { user } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [newlyImportedIds, setNewlyImportedIds] = useState<string[]>([]);
  const [alreadyImportedIds, setAlreadyImportedIds] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const executeSearch = async (rawKeyword: string) => {
    const trimmed = rawKeyword.trim();
    if (!trimmed) return;

    setSearchedQuery(trimmed);
    setIsLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const data = await apiFetch<ExternalSearchResponse>(
        `/external/search?q=${encodeURIComponent(trimmed)}`
      );
      const items = Array.isArray(data.items) ? data.items : [];
      setResults(items);
      setNewlyImportedIds([]);
      setAlreadyImportedIds(
        items.filter((item) => item.is_imported).map((item) => item.external_id)
      );
    } catch (err) {
      setResults([]);
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "검색 중 오류가 발생했습니다. 백엔드 서버 연결 상태를 확인해주세요."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    void executeSearch(keyword);
  };

  const handleImport = async (item: SearchResultItem) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    if (
      importingId ||
      newlyImportedIds.includes(item.external_id) ||
      alreadyImportedIds.includes(item.external_id)
    ) {
      return;
    }

    setImportingId(item.external_id);
    setStatusMessage(null);

    try {
      const res = await apiFetch<ImportProductResponse>("/products/import", {
        method: "POST",
        body: JSON.stringify({
          q: searchedQuery,
          external_id: item.external_id,
          item,
        }),
      });
      setNewlyImportedIds((prev) => [...prev, item.external_id]);
      setStatusMessage(res.message || "추적 목록에 등록되었습니다.");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        onRequireLogin();
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        setAlreadyImportedIds((prev) =>
          prev.includes(item.external_id) ? prev : [...prev, item.external_id]
        );
        setStatusMessage(err.message);
        alert(err.message);
        return;
      }
      setStatusMessage(
        err instanceof ApiError ? err.message : "상품 등록 중 오류가 발생했습니다."
      );
    } finally {
      setImportingId(null);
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
        <b>{results.length}개의 검색 결과</b>
      </div>

      <form className="external-search-box" onSubmit={handleSearch}>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="찾고 싶은 상품이나 조건을 입력하세요 (예: 무선 가습기, 회색 목도리)"
          aria-label="네이버 쇼핑 검색어"
        />
        <button type="submit" disabled={isLoading}>
          {isLoading ? "검색 중..." : "네이버 검색"}
        </button>
      </form>

      {statusMessage && (
        <p style={{ marginBottom: "1rem", fontWeight: 600, color: "#d9480f" }}>
          {statusMessage}
        </p>
      )}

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
                  void executeSearch(chip);
                }}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      ) : isLoading ? (
        <div className="empty">
          <Icon name="search" size={38} />
          <h2>&apos;{searchedQuery}&apos; 상품을 찾고 있어요...</h2>
          <p>낮은 가격순으로 정렬해 결과를 불러오고 있습니다.</p>
        </div>
      ) : errorMessage ? (
        <div className="empty">
          <Icon name="search" size={38} />
          <h2>검색 요청을 처리하지 못했어요</h2>
          <p>{errorMessage}</p>
        </div>
      ) : results.length === 0 ? (
        <div className="empty">
          <Icon name="search" size={38} />
          <h2>&apos;{searchedQuery}&apos; 검색 결과가 없어요</h2>
          <p>다른 검색어나 조건으로 다시 검색해보세요.</p>
        </div>
      ) : (
        <div className="product-grid wide">
          {results.map((item) => {
            const isNewlyImported = newlyImportedIds.includes(item.external_id);
            const isAlreadyImported = alreadyImportedIds.includes(item.external_id);
            const isDisabled = isNewlyImported || isAlreadyImported || importingId === item.external_id;

            let buttonLabel = "추적 등록";
            if (isAlreadyImported) buttonLabel = "이미 등록됨";
            else if (isNewlyImported) buttonLabel = "등록 완료";
            else if (importingId === item.external_id) buttonLabel = "등록 중...";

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
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => void handleImport(item)}
                  >
                    <Icon name={isNewlyImported || isAlreadyImported ? "check" : "plus"} size={14} />
                    {buttonLabel}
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