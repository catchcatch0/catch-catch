// 찜하기 API용 - 동현 | PRD 8.5 (F-07)
// GET    /api/wishlists             내 찜 목록 (로그인 필요)
// POST   /api/wishlists             찜 추가 { product_id } (로그인 필요)
// DELETE /api/wishlists/:productId  찜 삭제 (로그인 필요)
import { Router, Response } from 'express';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../config/db.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// 내 찜 목록 조회 (상품 정보 JOIN + product_ids 배열 함께 반환)
router.get('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
        w.wishlist_id,
        w.created_at AS wished_at,
        p.*
      FROM wishlists w
      JOIN products p ON w.product_id = p.product_id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC`,
      [userId]
    );

    const productIds = rows.map((row) => row.product_id);
    res.json({ wishlists: rows, product_ids: productIds });
  } catch (error) {
    console.error('찜 목록 조회 오류:', error);
    res.status(500).json({ message: '찜 목록을 불러오는 중 오류가 발생했습니다.' });
  }
});

// 찜 추가
router.post('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const productId = Number(req.body.product_id ?? req.body.productId);

    if (!productId || Number.isNaN(productId)) {
      res.status(400).json({ message: 'product_id가 필요합니다.' });
      return;
    }

    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT wishlist_id FROM wishlists WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );

    if (existing.length > 0) {
      res.status(200).json({
        wished: true,
        wishlist_id: existing[0].wishlist_id,
        message: '이미 찜한 상품입니다.',
      });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)',
      [userId, productId]
    );

    res.status(201).json({
      wished: true,
      wishlist_id: result.insertId,
      message: '찜 목록에 추가되었습니다.',
    });
  } catch (error) {
    console.error('찜 추가 오류:', error);
    res.status(500).json({ message: '찜하기 처리 중 오류가 발생했습니다.' });
  }
});

// 찜 삭제 (DELETE /api/wishlists/:productId)
router.delete('/:productId', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const productId = Number(req.params.productId);

    if (!productId || Number.isNaN(productId)) {
      res.status(400).json({ message: '유효하지 않은 productId입니다.' });
      return;
    }

    await pool.query<ResultSetHeader>(
      'DELETE FROM wishlists WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );

    res.json({ wished: false, message: '찜 목록에서 해제되었습니다.' });
  } catch (error) {
    console.error('찜 삭제 오류:', error);
    res.status(500).json({ message: '찜 삭제 중 오류가 발생했습니다.' });
  }
});

export default router;