// AI 모듈 스켈레톤 - 건웅 | PRD 9.3 (F-03, F-05, F-06)
// Gemini API 호출 실패 시에도 서비스가 멈추지 않도록 Fallback 반환을 반드시 유지한다.

export interface ParsedNaturalQuery {
  keyword: string;
  max_price: number | null;
  category: string | null;
}

export interface RefinedProduct {
  title: string;
  category: string;
}

export interface PriceCommentInput {
  title: string;
  current: number;
  lowest: number;
  highest: number;
  avg: number;
  change_7d: number;
}

/**
 * 자연어 검색 문장에서 핵심 키워드, 예산 상한, 카테고리를 추출한다.
 * 실패 시 { keyword: query.trim(), max_price: null, category: null } 반환.
 */
export async function parseNaturalQuery(input: { query: string }): Promise<ParsedNaturalQuery> {
  // TODO(건웅): Gemini API 연동 및 JSON 파싱 구현
  return {
    keyword: input.query.trim(),
    max_price: null,
    category: null,
  };
}

/**
 * 원본 상품명을 짧게 정제하고 PRD 7.3 고정 8개 카테고리 중 하나로 분류한다.
 * 실패 시 원본 앞 60자와 '기타' 반환.
 */
export async function refineProduct(input: { title: string }): Promise<RefinedProduct> {
  // TODO(건웅): Gemini API 연동 구현
  return {
    title: input.title.trim().slice(0, 60),
    category: '기타',
  };
}

/**
 * 가격 통계를 바탕으로 2문장 이내의 한국어 구매 타이밍 코멘트를 생성한다.
 * 실패 시 null 반환.
 */
export async function generatePriceComment(_input: PriceCommentInput): Promise<string | null> {
  // TODO(건웅): Gemini API 연동 구현
  return null;
}
