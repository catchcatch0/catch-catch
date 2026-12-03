// AI 모듈 - 건웅 | PRD 9.3 (F-03, F-05, F-06)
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

const VALID_CATEGORIES = [
  '식품/음료',
  '생활용품',
  '가전/디지털',
  '패션/뷰티',
  '스포츠/레저',
  '유아/완구',
  '반려동물',
  '기타',
] as const;

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

async function callGemini(prompt: string, jsonMode = false): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const body: Record<string, unknown> = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      console.error(`Gemini API 응답 오류 (${res.status}):`, await res.text());
      return null;
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch (err) {
    console.error('Gemini API 호출 실패 (Fallback 적용):', err);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function cleanJsonString(raw: string): string {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

/**
 * 자연어 검색 문장에서 핵심 키워드, 예산 상한, 카테고리를 추출한다.
 * 실패 시 { keyword: query.trim(), max_price: null, category: null } 반환.
 */
export async function parseNaturalQuery(input: { query: string }): Promise<ParsedNaturalQuery> {
  const trimmed = input.query.trim();
  const fallback: ParsedNaturalQuery = {
    keyword: trimmed,
    max_price: null,
    category: null,
  };

  if (!trimmed) return fallback;

  const prompt = `사용자의 쇼핑 검색 문장을 분석해 반드시 아래 JSON 형식으로만 응답하라.
가능한 카테고리 목록: ${VALID_CATEGORIES.join(', ')}
규칙:
1. "keyword": 브랜드, 상품명, 핵심 검색어만 간결하게 추출 (가격/조건 표현 제외).
2. "max_price": 예산 상한 금액이 언급된 경우 원 단위 정수(예: "3만원 이하" -> 30000, "15만 원대" -> 150000), 없으면 null.
3. "category": 위 카테고리 목록 중 가장 알맞은 1개 또는 명확하지 않으면 null.

입력 문장: "${trimmed}"
출력 JSON 형식: {"keyword": string, "max_price": number | null, "category": string | null}`;

  const raw = await callGemini(prompt, true);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(cleanJsonString(raw)) as Partial<ParsedNaturalQuery>;
    const keyword =
      typeof parsed.keyword === 'string' && parsed.keyword.trim()
        ? parsed.keyword.trim()
        : trimmed;
    const maxPrice =
      typeof parsed.max_price === 'number' && Number.isFinite(parsed.max_price) && parsed.max_price > 0
        ? Math.round(parsed.max_price)
        : null;
    const category =
      typeof parsed.category === 'string' &&
      (VALID_CATEGORIES as readonly string[]).includes(parsed.category)
        ? parsed.category
        : null;

    return { keyword, max_price: maxPrice, category };
  } catch {
    return fallback;
  }
}

/**
 * 원본 상품명을 짧게 정제하고 PRD 7.3 고정 8개 카테고리 중 하나로 분류한다.
 * 실패 시 원본 앞 60자와 '기타' 반환.
 */
export async function refineProduct(input: { title: string }): Promise<RefinedProduct> {
  const cleanOriginal = input.title.replace(/<[^>]*>/g, '').trim();
  const fallback: RefinedProduct = {
    title: cleanOriginal.slice(0, 60),
    category: '기타',
  };

  if (!cleanOriginal) return fallback;

  const prompt = `쇼핑몰 원본 상품명을 깔끔하게 정제하고 카테고리를 분류해 JSON으로만 응답하라.
가능한 카테고리 목록: ${VALID_CATEGORIES.join(', ')}
규칙:
1. "title": 불필요한 홍보 문구([특가], 무료배송, 당일발송 등)를 제거하고 핵심 브랜드+제품명+주요옵션 위주로 45자 이내로 정리.
2. "category": 위 카테고리 목록 중 가장 적합한 1개 선택.

원본 상품명: "${cleanOriginal}"
출력 JSON 형식: {"title": string, "category": string}`;

  const raw = await callGemini(prompt, true);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(cleanJsonString(raw)) as Partial<RefinedProduct>;
    const title =
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim().slice(0, 60)
        : fallback.title;
    const category =
      typeof parsed.category === 'string' &&
      (VALID_CATEGORIES as readonly string[]).includes(parsed.category)
        ? parsed.category
        : '기타';

    return { title, category };
  } catch {
    return fallback;
  }
}

/**
 * 가격 통계를 바탕으로 2문장 이내의 한국어 구매 타이밍 코멘트를 생성한다.
 * 실패 시 null 반환.
 */
export async function generatePriceComment(input: PriceCommentInput): Promise<string | null> {
  const prompt = `다음 상품의 가격 데이터를 보고 소비자에게 도움이 되는 구매 타이밍 조언을 한국어 2문장 이내로 작성하라. 과장 없이 간결하게 작성하라.
- 상품명: ${input.title}
- 현재가: ${input.current.toLocaleString()}원
- 역대 최저가: ${input.lowest.toLocaleString()}원
- 역대 최고가: ${input.highest.toLocaleString()}원
- 평균가: ${input.avg.toLocaleString()}원
- 최근 7일 가격 변동: ${input.change_7d > 0 ? `+${input.change_7d.toLocaleString()}원` : `${input.change_7d.toLocaleString()}원`}`;

  return callGemini(prompt, false);
}