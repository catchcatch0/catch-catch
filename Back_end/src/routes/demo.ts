// 시연용 가격 조작 API - 건웅 | PRD 8.8 (F-11)
// DEMO_MODE=true 및 x-demo-key 헤더 일치 시 동작
// POST /api/demo/drop-price   특정 상품 가격 강제 하락 + price_history('DEMO') + checkAlerts()
// POST /api/demo/reset-price  시연 가격 원복
import { Router, Request, Response, NextFunction } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { checkAlerts } from '../services/alertEngine.js';

const router = Router();

interface ProductPriceRow extends RowDataPacket {
  product_id: number;
  title: string;
  current_price: number;
  prev_price: number | null;
}

function verifyDemoAccess(req: Request, res: Response, next: NextFunction): void {
  if (process.env.DEMO_MODE !== 'true') {
    res.status(403).json({ message: '시연 모드(DEMO_MODE=true)가 비활성화되어 있습니다.' });
    return;
  }

  const expectedKey = process.env.DEMO_KEY;
  const providedKey = req.header('x-demo-key');

  if (!expectedKey || !providedKey || providedKey !== expectedKey) {
    res.status(401).json({ message: '유효하지 않은 시연 인증 키(x-demo-key)입니다.' });
    return;
  }

  next();
}

// 1. 특정 상품 가격 강제 하락 (POST /api/demo/drop-price)
router.post('/drop-price', verifyDemoAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = Number(req.body?.product_id);
    const rawNewPrice = req.body?.new_price !== undefined ? Number(req.body.new_price) : null;
    const rawDropRate = req.body?.drop_rate !== undefined ? Number(req.body.drop_rate) : null;

    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ message: '유효한 product_id가 필요합니다.' });
      return;
    }

    const [rows] = await pool.query<ProductPriceRow[]>(
      'SELECT product_id, title, current_price, prev_price FROM products WHERE product_id = ?',
      [productId]
    );

    if (rows.length === 0) {
      res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
      return;
    }

    const product = rows[0];
    let targetNewPrice: number;

    if (rawNewPrice !== null && Number.isFinite(rawNewPrice) && rawNewPrice > 0) {
      targetNewPrice = Math.round(rawNewPrice);
    } else if (rawDropRate !== null && Number.isFinite(rawDropRate) && rawDropRate > 0 && rawDropRate < 100) {
      targetNewPrice = Math.max(100, Math.round((product.current_price * (100 - rawDropRate)) / 100));
    } else {
      // 별도 가격 미지정 시 기본 20% 인하
      targetNewPrice = Math.max(100, Math.round(product.current_price * 0.8));
    }

    if (targetNewPrice >= product.current_price) {
      res.status(400).json({
        message: `하락 가격(${targetNewPrice.toLocaleString()}원)은 현재가(${product.current_price.toLocaleString()}원)보다 낮아야 합니다.`,
      });
      return;
    }

    await pool.query(
      `UPDATE products
       SET prev_price = current_price,
           current_price = ?,
           price_changed_at = NOW()
       WHERE product_id = ?`,
      [targetNewPrice, productId]
    );

    await pool.query(
      'INSERT INTO price_history (product_id, price, source) VALUES (?, ?, ?)',
      [productId, targetNewPrice, 'DEMO']
    );

    const triggeredCount = await checkAlerts();

    res.json({
      message: '시연용 가격 하락이 반영되었습니다.',
      product_id: productId,
      title: product.title,
      prev_price: product.current_price,
      current_price: targetNewPrice,
      triggered_alerts: triggeredCount,
    });
  } catch (err) {
    next(err);
  }
});

// 2. 시연 가격 원복 (POST /api/demo/reset-price)
router.post('/reset-price', verifyDemoAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = Number(req.body?.product_id);
    const resetAlerts = req.body?.reset_alerts !== false;

    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ message: '유효한 product_id가 필요합니다.' });
      return;
    }

    const [rows] = await pool.query<ProductPriceRow[]>(
      'SELECT product_id, title, current_price, prev_price FROM products WHERE product_id = ?',
      [productId]
    );

    if (rows.length === 0) {
      res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
      return;
    }

    const product = rows[0];

    // DEMO 이전의 가장 최근 CRAWLER 가격 또는 prev_price로 복구
    const [crawlerRows] = await pool.query<RowDataPacket[]>(
      `SELECT price
       FROM price_history
       WHERE product_id = ? AND source = 'CRAWLER'
       ORDER BY checked_at DESC, history_id DESC
       LIMIT 1`,
      [productId]
    );

    const restoredPrice =
      crawlerRows.length > 0
        ? Number(crawlerRows[0].price)
        : product.prev_price ?? product.current_price;

    await pool.query(
      'DELETE FROM price_history WHERE product_id = ? AND source = ?',
      [productId, 'DEMO']
    );

    await pool.query(
      `UPDATE products
       SET current_price = ?,
           prev_price = NULL,
           price_changed_at = NOW()
       WHERE product_id = ?`,
      [restoredPrice, productId]
    );

    if (resetAlerts) {
      await pool.query(
        `UPDATE catch_alerts
         SET is_triggered = FALSE,
             is_read = FALSE,
             triggered_price = NULL,
             triggered_at = NULL
         WHERE product_id = ?`,
        [productId]
      );
    }

    res.json({
      message: '시연 가격이 원래 가격으로 복구되었습니다.',
      product_id: productId,
      title: product.title,
      restored_price: restoredPrice,
    });
  } catch (err) {
    next(err);
  }
});

export default router;