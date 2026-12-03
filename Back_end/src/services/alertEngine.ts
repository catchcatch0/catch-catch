// 알림 엔진 - 건웅 | PRD 9.1 (F-09)
import { ResultSetHeader } from 'mysql2';
import { pool } from '../config/db.js';

/**
 * 크롤러 갱신 직후 및 시연용 drop-price 직후 호출한다.
 * is_triggered = FALSE AND p.current_price <= a.target_price 조건을 만족하는 알림을 활성화한다.
 */
export async function checkAlerts(): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE catch_alerts a
     INNER JOIN products p ON a.product_id = p.product_id
     SET a.is_triggered = TRUE,
         a.is_read = FALSE,
         a.triggered_price = p.current_price,
         a.triggered_at = NOW()
     WHERE a.is_triggered = FALSE
       AND p.current_price <= a.target_price`
  );

  return result.affectedRows ?? 0;
}