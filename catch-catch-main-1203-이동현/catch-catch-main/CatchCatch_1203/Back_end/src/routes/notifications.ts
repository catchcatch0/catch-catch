// 알림 API용 - 동현 | PRD 8.6 (F-10)
// GET   /api/notifications                도달한 알림 목록 및 unread_count (로그인 필요)
// PATCH /api/notifications/:alertId/read  알림 읽음 처리 (로그인 필요)
import { Router, Response } from 'express';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../config/db.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// 도달한 알림 목록 조회 (GET /api/notifications)
router.get('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
        a.alert_id,
        a.product_id,
        a.target_price,
        a.is_triggered,
        a.is_read,
        a.triggered_price,
        a.triggered_at,
        a.created_at,
        p.title,
        p.mall_name,
        p.category,
        p.current_price,
        p.prev_price,
        p.image_url,
        p.product_url
      FROM catch_alerts a
      JOIN products p ON a.product_id = p.product_id
      WHERE a.user_id = ? AND a.is_triggered = TRUE
      ORDER BY COALESCE(a.triggered_at, a.created_at) DESC`,
      [userId]
    );

    const items = rows.map((row) => ({
      alert_id: row.alert_id,
      product_id: row.product_id,
      target_price: row.target_price,
      is_triggered: Boolean(row.is_triggered),
      is_read: Boolean(row.is_read),
      triggered_price: row.triggered_price,
      triggered_at: row.triggered_at,
      product: {
        product_id: row.product_id,
        title: row.title,
        mall_name: row.mall_name,
        category: row.category,
        current_price: row.current_price,
        prev_price: row.prev_price,
        price_changed_at: row.triggered_at,
        image_url: row.image_url,
        product_url: row.product_url,
      },
    }));

    const unreadCount = items.filter((item) => !item.is_read).length;

    res.json({
      unread_count: unreadCount,
      items,
    });
  } catch (error) {
    console.error('알림 목록 조회 오류:', error);
    res.status(500).json({ message: '알림 목록을 불러오는 중 오류가 발생했습니다.' });
  }
});

// 알림 읽음 처리 (PATCH /api/notifications/:alertId/read)
router.patch('/:alertId/read', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const alertId = Number(req.params.alertId);

    if (!alertId || Number.isNaN(alertId)) {
      res.status(400).json({ message: '유효하지 않은 알림 ID입니다.' });
      return;
    }

    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT alert_id, user_id FROM catch_alerts WHERE alert_id = ?',
      [alertId]
    );

    if (existing.length === 0) {
      res.status(404).json({ message: '알림을 찾을 수 없습니다.' });
      return;
    }

    if (existing[0].user_id !== userId) {
      res.status(403).json({ message: '본인의 알림만 읽음 처리할 수 있습니다.' });
      return;
    }

    await pool.query<ResultSetHeader>(
      'UPDATE catch_alerts SET is_read = TRUE WHERE alert_id = ?',
      [alertId]
    );

    res.json({ message: '알림을 읽음 처리했습니다.' });
  } catch (error) {
    console.error('알림 읽음 처리 오류:', error);
    res.status(500).json({ message: '알림 읽음 처리 중 오류가 발생했습니다.' });
  }
});

export default router;
