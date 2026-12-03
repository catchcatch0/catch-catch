// 네이버 쇼핑 검색 API 연동 모듈 - 재윤 | PRD 8.4, 9.2 (F-02, F-13)

export interface NaverSearchItem {
  external_id: string;
  title: string;
  original_title: string;
  mall_name: string;
  price: number;
  image_url: string;
  product_url: string;
}

export interface NaverSearchOptions {
  display?: number;
  maxPrice?: number | null;
}

interface NaverApiItem {
  title: string;
  link: string;
  image: string;
  lprice: string;
  mallName: string;
  productId: string;
}

interface NaverApiResponse {
  items?: NaverApiItem[];
}

function cleanHtmlText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function buildFallbackProducts(query: string, maxPrice?: number | null): NaverSearchItem[] {
  const cleanQuery = query.trim() || "추천 상품";
  const baseHash = Array.from(cleanQuery).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const candidates: NaverSearchItem[] = [
    {
      external_id: `mock_${baseHash}_1`,
      title: `[가성비] ${cleanQuery} 기본형 실속 패키지`,
      original_title: `[가성비] ${cleanQuery} 기본형 실속 패키지`,
      mall_name: "스마트스토어",
      price: 14900,
      image_url: "https://placehold.co/400x400/f3f4f6/111827?text=CATCH+1",
      product_url: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(cleanQuery)}`,
    },
    {
      external_id: `mock_${baseHash}_2`,
      title: `${cleanQuery} 미니멀 에디션 화이트`,
      original_title: `${cleanQuery} 미니멀 에디션 화이트`,
      mall_name: "쿠팡",
      price: 23500,
      image_url: "https://placehold.co/400x400/f3f4f6/111827?text=CATCH+2",
      product_url: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(cleanQuery)}`,
    },
    {
      external_id: `mock_${baseHash}_3`,
      title: `${cleanQuery} 프로 저소음 2026년형`,
      original_title: `${cleanQuery} 프로 저소음 2026년형`,
      mall_name: "11번가",
      price: 38900,
      image_url: "https://placehold.co/400x400/f3f4f6/111827?text=CATCH+3",
      product_url: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(cleanQuery)}`,
    },
    {
      external_id: `mock_${baseHash}_4`,
      title: `[공식몰] ${cleanQuery} 프리미엄 세트`,
      original_title: `[공식몰] ${cleanQuery} 프리미엄 세트`,
      mall_name: "G마켓",
      price: 54000,
      image_url: "https://placehold.co/400x400/f3f4f6/111827?text=CATCH+4",
      product_url: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(cleanQuery)}`,
    },
  ];

  return candidates
    .filter((item) => (maxPrice && maxPrice > 0 ? item.price <= maxPrice : true))
    .sort((a, b) => a.price - b.price);
}

/**
 * 네이버 쇼핑 검색 Open API를 호출해 정제된 상품 목록을 낮은 가격순으로 반환한다.
 */
export async function searchNaverShopping(
  query: string,
  options?: NaverSearchOptions
): Promise<NaverSearchItem[]> {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return [];

  const display = Math.min(Math.max(options?.display ?? 20, 1), 100);
  const maxPrice = options?.maxPrice ?? null;

  const clientId = process.env.NAVER_CLIENT_ID?.trim();
  const clientSecret = process.env.NAVER_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    console.warn("[naver.ts] NAVER_CLIENT_ID/SECRET 미설정 -> fallback 데이터 반환");
    return buildFallbackProducts(trimmedQuery, maxPrice);
  }

  try {
    const url = new URL("https://openapi.naver.com/v1/search/shop.json");
    url.searchParams.set("query", trimmedQuery);
    url.searchParams.set("display", String(display));
    url.searchParams.set("sort", "sim");

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "X-Naver-Client-Id": clientId,
        "X-Naver-Client-Secret": clientSecret,
      },
    });

    if (!response.ok) {
      console.error(`[naver.ts] 네이버 API 응답 오류 (${response.status}) -> fallback 반환`);
      return buildFallbackProducts(trimmedQuery, maxPrice);
    }

    const data = (await response.json()) as NaverApiResponse;
    const rawItems = Array.isArray(data.items) ? data.items : [];

    return rawItems
      .map((item) => {
        const cleanedTitle = cleanHtmlText(item.title || "");
        const parsedPrice = Number.parseInt(String(item.lprice || "0"), 10);
        return {
          external_id: String(item.productId || "").trim(),
          title: cleanedTitle,
          original_title: cleanedTitle,
          mall_name: (item.mallName || "네이버쇼핑").trim(),
          price: Number.isFinite(parsedPrice) ? parsedPrice : 0,
          image_url: (item.image || "").trim(),
          product_url: (item.link || "").trim(),
        };
      })
      .filter((item) => item.external_id && item.title && item.price > 0 && item.product_url)
      .filter((item) => (maxPrice && maxPrice > 0 ? item.price <= maxPrice : true))
      .sort((a, b) => a.price - b.price);
  } catch (error) {
    console.error("[naver.ts] 네이버 API 호출 예외 -> fallback 반환:", error);
    return buildFallbackProducts(trimmedQuery, maxPrice);
  }
}

/**
 * PRD 9.2 시그니처 호환용 래퍼 함수
 */
export async function searchNaver(
  query: string,
  display = 20
): Promise<NaverSearchItem[]> {
  return searchNaverShopping(query, { display });
}