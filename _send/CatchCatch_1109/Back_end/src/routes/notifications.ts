// 알림 확인 API용 - 건웅 | PRD 8.6 (F-10)
// GET   /api/notifications                도달한 알림 목록 및 unread_count (로그인 필요)
// PATCH /api/notifications/:alertId/read  알림 읽음 처리 (로그인 필요)
import { Router } from 'express';

const router = Router();

export default router;
