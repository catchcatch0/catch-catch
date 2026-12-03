// CATCH 목표가 API - 건웅 | PRD 8.6 (F-08)
// GET    /api/catches             내 목표가 목록 (로그인 필요)
// POST   /api/catches             목표가 설정·수정 (로그인 필요)
// DELETE /api/catches/:productId  목표가 삭제 (로그인 필요)
import { Router, Response, NextFunction } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

interface CatchJoinRow extends RowDataPacket {
  alert_id: number;
  user_id: number;
  product_id: number;
  target_price: number;
  is_triggered: number | boolean;
  is_read: number | boolean;
  triggered_price: number | null;
  triggered_at: string | null;
  created_at: string;
  mall_name: string;
  title: string;
  category: string;
  current_price: number;
  prev_price: number | null;
  price_changed_at: string | null;
  image_url: string | null;
  product_url: string;
  ai_comment: string | null;
}

function formatCatchRow(row: CatchJoinRow) {
  return {
    alert_id: row.alert_id,
    product_id: row.product_id,
    target_price: row.target_price,
    is_triggered: Boolean(row.is_triggered),
    is_read: Boolean(row.is_read),
    triggered_price: row.triggered_price,
    triggered_at: row.triggered_at,
    created_at: row.created_at,
    product: {
      product_id: row.product_id,
      mall_name: row.mall_name,
      title: row.title,
      category: row.category,
      current_price: row.current_price,
      prev_price: row.prev_price,
      price_changed_at: row.price_changed_at,
      image_url: row.image_url,
      product_url: row.product_url,
      ai_comment: row.ai_comment,
    },
  };
}

// 1. 내 목표가 목록 조회
router.get('/', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.user_id;

    const [rows] = await pool.query<CatchJoinRow[]>(
      `SELECT
         a.alert_id, a.user_id, a.product_id, a.target_price,
         a.is_triggered, a.is_read, a.triggered_price, a.triggered_at, a.created_at,
         p.mall_name, p.title, p.category, p.current_price, p.prev_price,
         p.price_changed_at, p.image_url, p.product_url, p.ai_comment
       FROM catch_alerts a
       INNER JOIN products p ON a.product_id = p.product_id
       WHERE a.user_id = ?
       ORDER BY a.created_at DESC, a.alert_id DESC`,
      [userId]
    );

    res.json({ items: rows.map(formatCatchRow) });
  } catch (err) {
    next(err);
  }
});

// 2. 목표가 설정 · 수정 (UPSERT)
router.post('/', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.user_id;
    const productId = Number(req.body?.product_id);
    const targetPrice = Math.round(Number(req.body?.target_price));

    if (!Number.isInteger(productId) || productId <= 0 || !Number.isFinite(targetPrice) || targetPrice <= 0) {
      res.status(400).json({ message: '유효한 상품 ID와 목표 가격을 입력해 주세요.' });
      return;
    }

    const [productRows] = await pool.query<RowDataPacket[]>(
      'SELECT product_id, current_price FROM products WHERE product_id = ?',
      [productId]
    );

    if (productRows.length === 0) {
      res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
      return;
    }

    const currentPrice = Number(productRows[0].current_price);
    if (targetPrice >= currentPrice) {
      res.status(400).json({
        message: `목표가는 현재가(${currentPrice.toLocaleString()}원)보다 낮게 설정해야 합니다.`,
      });
      return;
    }

    await pool.query(
      `INSERT INTO catch_alerts (user_id, product_id, target_price, is_triggered, is_read, triggered_price, triggered_at)
       VALUES (?, ?, ?, FALSE, FALSE, NULL, NULL)
       ON DUPLICATE KEY UPDATE
         target_price = VALUES(target_price),
         is_triggered = FALSE,
         is_read = FALSE,
         triggered_price = NULL,
         triggered_at = NULL`,
      [userId, productId, targetPrice]
    );

    const [savedRows] = await pool.query<CatchJoinRow[]>(
      `SELECT
         a.alert_id, a.user_id, a.product_id, a.target_price,
         a.is_triggered, a.is_read, a.triggered_price, a.triggered_at, a.created_at,
         p.mall_name, p.title, p.category, p.current_price, p.prev_price,
         p.price_changed_at, p.image_url, p.product_url, p.ai_comment
       FROM catch_alerts a
       INNER JOIN products p ON a.product_id = p.product_id
       WHERE a.user_id = ? AND a.product_id = ?`,
      [userId, productId]
    );

    res.status(201).json(formatCatchRow(savedRows[0]));
  } catch (err) {
    next(err);
  }
});

// 3. 목표가 삭제
router.delete('/:productId', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.user_id;
    const productId = Number(req.params.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ message: '유효하지 않은 상품 ID입니다.' });
      return;
    }

    await pool.query(
      'DELETE FROM catch_alerts WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );

    res.json({ message: '목표가 알림이 삭제되었습니다.' });
  } catch (err) {
    next(err);
  }
});

export default router;