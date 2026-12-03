// 상품 API용 - 건웅 | PRD 8.3 (F-04~F-06) & 8.4 (POST /api/products/import)
// GET  /api/products                   자연어 검색(parseNaturalQuery), 카테고리, 정렬(price_asc/latest/drop_recent/drop_rate)
// GET  /api/products/:id               상품 상세 + 가격 통계 + product_url
// GET  /api/products/:id/price-history 가격 추이 목록
// POST /api/products/:id/ai-comment    AI 구매 타이밍 코멘트 (24시간 캐시)
// POST /api/products/import            외부 검색 상품 DB 등록 (재윤과 연동, 로그인 필요)
import { Router } from 'express';

const router = Router();

export default router;
