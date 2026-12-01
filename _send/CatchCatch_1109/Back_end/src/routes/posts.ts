// 장터 게시판 API용 - 동현 | PRD 8.7 (F-14, F-15, 여유)
// GET    /api/posts                게시글 목록
// GET    /api/posts/:id            게시글 상세
// POST   /api/posts                게시글 작성 (로그인 필요)
// PUT    /api/posts/:id            게시글 수정 (작성자만)
// DELETE /api/posts/:id            게시글 삭제 (작성자만)
// POST   /api/posts/:id/like       좋아요 토글 (로그인 필요)
// GET    /api/posts/:id/comments   댓글 목록
// POST   /api/posts/:id/comments   댓글 작성 (로그인 필요)
import { Router } from 'express';

const router = Router();

export default router;
