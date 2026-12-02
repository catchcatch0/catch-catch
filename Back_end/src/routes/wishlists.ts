// 찜하기 API용 - 동현 | PRD 8.5 (F-07)
// GET    /api/wishlists             내 찜 목록 (로그인 필요)
// POST   /api/wishlists             찜 추가 { product_id } (로그인 필요)
// DELETE /api/wishlists/:productId  찜 삭제 (로그인 필요)
import { Router, Response } from 'express';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../config/db.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// 내 찜 목록 조회 (PRD 8.5: 200 { items: [상품 정보 + wishlist_id, created_at] })
router.get('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
        w.wishlist_id,
        w.created_at,
        p.*
      FROM wishlists w
      JOIN products p ON w.product_id = p.product_id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC`,
      [userId]
    );

    const productIds = rows.map((row) => row.product_id);
    res.json({ items: rows, wishlists: rows, product_ids: productIds });
  } catch (error) {
    console.error('찜 목록 조회 오류:', error);
    res.status(500).json({ message: '찜 목록을 불러오는 중 오류가 발생했습니다.' });
  }
});

// 찜 추가 (PRD 8.5: 201 { message }, 오류 400, 404, 409)
router.post('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const productId = Number(req.body.product_id ?? req.body.productId);

    if (!productId || Number.isNaN(productId)) {
      res.status(400).json({ message: 'product_id가 필요합니다.' });
      return;
    }

    // 상품 존재 여부 검증 (없으면 404)
    const [products] = await pool.query<RowDataPacket[]>(
      'SELECT product_id FROM products WHERE product_id = ?',
      [productId]
    );
    if (products.length === 0) {
      res.status(404).json({ message: '존재하지 않는 상품입니다.' });
      return;
    }

    // 중복 찜 검증 (PRD 3장 완료 기준: 같은 상품 중복 찜 시 409)
    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT wishlist_id FROM wishlists WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );
    if (existing.length > 0) {
      res.status(409).json({ message: '이미 찜한 상품입니다.' });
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

// 찜 삭제 (PRD 8.5: 200 { message }, 오류 404)
router.delete('/:productId', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const productId = Number(req.params.productId);

    if (!productId || Number.isNaN(productId)) {
      res.status(400).json({ message: '유효하지 않은 productId입니다.' });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM wishlists WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ message: '찜 목록에 없는 상품입니다.' });
      return;
    }

    res.json({ wished: false, message: '찜 목록에서 해제되었습니다.' });
  } catch (error) {
    console.error('찜 삭제 오류:', error);
    res.status(500).json({ message: '찜 삭제 중 오류가 발생했습니다.' });
  }
});

export default router;