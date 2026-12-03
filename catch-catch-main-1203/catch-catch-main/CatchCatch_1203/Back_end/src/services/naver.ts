// 네이버 쇼핑 검색 API 연동 모듈 스켈레톤 - 재윤 | PRD 8.4, 9.2 (F-02, F-13)

export interface NaverSearchItem {
  external_id: string;
  title: string;
  mall_name: string;
  price: number;
  image_url: string;
  product_url: string;
}

/**
 * 네이버 쇼핑 검색 Open API를 호출해 정제된 상품 목록을 반환한다.
 */
export async function searchNaverShopping(_query: string): Promise<NaverSearchItem[]> {
  // TODO(재윤): https://openapi.naver.com/v1/search/shop.json 호출 및 HTML 태그 제거 구현
  return [];
}
