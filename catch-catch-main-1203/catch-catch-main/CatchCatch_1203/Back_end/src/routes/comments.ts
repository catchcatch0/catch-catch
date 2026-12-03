// 댓글 삭제 API용 - 동현 | PRD 8.7 (F-14, 여유)
// DELETE /api/comments/:id  댓글 삭제 (작성자만, 로그인 필요)
import { Router, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const commentId = Number(req.params.id);

    if (!commentId || Number.isNaN(commentId)) {
      res.status(400).json({ message: '유효하지 않은 댓글 ID입니다.' });
      return;
    }

    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT user_id FROM comments WHERE comment_id = ?',
      [commentId]
    );

    if (existing.length === 0) {
      res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });
      return;
    }

    if (existing[0].user_id !== userId) {
      res.status(403).json({ message: '본인이 작성한 댓글만 삭제할 수 있습니다.' });
      return;
    }

    await pool.query('DELETE FROM comments WHERE comment_id = ?', [commentId]);
    res.json({ message: '댓글이 삭제되었습니다.' });
  } catch (error) {
    console.error('댓글 삭제 오류:', error);
    res.status(500).json({ message: '댓글 삭제 중 오류가 발생했습니다.' });
  }
});

export default router;