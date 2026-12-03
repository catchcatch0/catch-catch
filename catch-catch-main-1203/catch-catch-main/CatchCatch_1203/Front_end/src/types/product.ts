// PRD 7.2 / 8.3 기준 공통 상품·API 타입 및 UI 확인용 임시 샘플 데이터
// 백엔드 API 연동 시 이 타입(snake_case)을 그대로 사용한다.

export const CATEGORIES = [
  "전체",
  "디지털/가전",
  "패션/의류",
  "뷰티",
  "식품",
  "생활/건강",
  "스포츠/레저",
  "도서/취미",
  "기타",
] as const;

export type CategoryFilter = (typeof CATEGORIES)[number];

export type SortOption = "price_asc" | "drop_recent" | "drop_rate" | "latest";

export const SORT_LABELS: Record<SortOption, string> = {
  price_asc: "가격 낮은순",
  drop_recent: "최근 하락순",
  drop_rate: "하락률 높은순",
  latest: "최신 등록순",
};

export interface Product {
  product_id: number;
  external_id?: string;
  mall_name: string;
  title: string;
  original_title?: string;
  category: string;
  current_price: number;
  prev_price: number | null;
  price_changed_at: string | null;
  image_url: string;
  product_url: string;
  ai_comment?: string | null;
  ai_comment_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ParsedQuery {
  keyword: string;
  max_price: number | null;
  category: string | null;
}

export interface PriceHistoryPoint {
  price: number;
  source: "CRAWLER" | "DEMO";
  checked_at: string;
}

export interface CatchAlertItem {
  alert_id: number;
  product_id: number;
  target_price: number;
  is_triggered: boolean;
  is_read: boolean;
  triggered_price: number | null;
  triggered_at: string | null;
  product: Product;
}

export interface ExternalSearchItem {
  external_id: string;
  title: string;
  mall_name: string;
  price: number;
  image_url: string;
  product_url: string;
}

export interface MarketComment {
  comment_id: number;
  post_id?: number;
  user_id?: number;
  author_nickname: string;
  content: string;
  created_at: string;
}

export interface MarketPost {
  post_id: number;
  user_id: number;
  author_nickname: string;
  title: string;
  content: string;
  image_url: string | null;
  likes_count: number;
  is_liked?: boolean;
  comments: MarketComment[];
  created_at: string;
}

export const formatPrice = (price: number): string => `${price.toLocaleString("ko-KR")}원`;

export const calcDropRate = (currentPrice: number, prevPrice: number | null): number => {
  if (!prevPrice || prevPrice <= currentPrice) return 0;
  return Math.round(((prevPrice - currentPrice) / prevPrice) * 100);
};

export const formatRelativeTime = (isoString: string | null | undefined): string => {
  if (!isoString) return "방금 수집";
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(isoString).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  return `${Math.floor(diffHour / 24)}일 전`;
};

// 백엔드 DB 연동 전 화면 동작 확인용 임시 샘플 데이터
export const sampleProducts: Product[] = [
  {
    product_id: 1,
    mall_name: "쿠팡",
    title: "소니 WH-1000XM5 노이즈 캔슬링 헤드폰",
    category: "디지털/가전",
    current_price: 349000,
    prev_price: 399000,
    price_changed_at: new Date(Date.now() - 4 * 60000).toISOString(),
    image_url: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=900&q=85",
    product_url: "https://search.shopping.naver.com/search/all?query=WH-1000XM5",
  },
  {
    product_id: 2,
    mall_name: "네이버",
    title: "무소음 무선 미니 가습기 500ml",
    category: "디지털/가전",
    current_price: 24900,
    prev_price: 32000,
    price_changed_at: new Date(Date.now() - 12 * 60000).toISOString(),
    image_url: "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=900&q=85",
    product_url: "https://search.shopping.naver.com/search/all?query=무선+미니+가습기",
  },
  {
    product_id: 3,
    mall_name: "무신사",
    title: "캐시미어 블렌드 회색 목도리",
    category: "패션/의류",
    current_price: 26900,
    prev_price: 35000,
    price_changed_at: new Date(Date.now() - 18 * 60000).toISOString(),
    image_url: "https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=900&q=85",
    product_url: "https://search.shopping.naver.com/search/all?query=회색+목도리",
  },
  {
    product_id: 4,
    mall_name: "11번가",
    title: "비알레띠 모카 익스프레스 3컵 커피메이커",
    category: "생활/건강",
    current_price: 37900,
    prev_price: 49000,
    price_changed_at: new Date(Date.now() - 29 * 60000).toISOString(),
    image_url: "https://images.unsplash.com/photo-1638129284529-bed6d6f588e7?auto=format&fit=crop&w=900&q=85",
    product_url: "https://search.shopping.naver.com/search/all?query=비알레띠+모카포트",
  },
  {
    product_id: 5,
    mall_name: "올리브영",
    title: "라운드랩 자작나무 수분 크림 80ml",
    category: "뷰티",
    current_price: 18900,
    prev_price: 24000,
    price_changed_at: new Date(Date.now() - 40 * 60000).toISOString(),
    image_url: "https://images.unsplash.com/photo-1585945037805-5fd82c2e60b1?auto=format&fit=crop&w=900&q=85",
    product_url: "https://search.shopping.naver.com/search/all?query=자작나무+수분크림",
  },
  {
    product_id: 6,
    mall_name: "G마켓",
    title: "JBL FLIP 6 방수 블루투스 스피커",
    category: "디지털/가전",
    current_price: 99900,
    prev_price: null,
    price_changed_at: null,
    image_url: "https://images.unsplash.com/photo-1582978571763-2d039e56f0c3?auto=format&fit=crop&w=900&q=85",
    product_url: "https://search.shopping.naver.com/search/all?query=JBL+FLIP+6",
  },
  {
    product_id: 7,
    mall_name: "쿠팡",
    title: "삼성 갤럭시 워치6 블루투스 44mm",
    category: "디지털/가전",
    current_price: 219000,
    prev_price: 259000,
    price_changed_at: new Date(Date.now() - 55 * 60000).toISOString(),
    image_url: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=85",
    product_url: "https://search.shopping.naver.com/search/all?query=갤럭시+워치6",
  },
  {
    product_id: 8,
    mall_name: "네이버",
    title: "나이키 에어 포스 1 '07 화이트",
    category: "패션/의류",
    current_price: 89900,
    prev_price: null,
    price_changed_at: null,
    image_url: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=85",
    product_url: "https://search.shopping.naver.com/search/all?query=에어포스1",
  },
];
