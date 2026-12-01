// 찜하기 API용 - 동현 | PRD 8.5 (F-07)
// GET    /api/wishlists             내 찜 목록 (로그인 필요)
// POST   /api/wishlists             찜 추가 { product_id } (로그인 필요)
// DELETE /api/wishlists/:productId  찜 삭제 (로그인 필요)
import { Router } from 'express';

const router = Router();

export default router;
