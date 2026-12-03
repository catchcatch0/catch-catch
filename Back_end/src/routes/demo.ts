// 시연용 가격 조작 API용 - 건웅 | PRD 8.8 (F-11)
// DEMO_MODE=true 및 x-demo-key 헤더 일치 시 동작
// POST /api/demo/drop-price   특정 상품 가격 강제 하락 + price_history('DEMO') + checkAlerts()
// POST /api/demo/reset-price  시연 가격 원복
import { Router } from 'express';

const router = Router();

export default router;
