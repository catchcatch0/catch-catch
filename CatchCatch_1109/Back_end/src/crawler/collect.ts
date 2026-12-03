// 상품 수집 핵심 모듈 - 재윤 | PRD 9.2 (F-02, F-03 연결)
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { pool } from "../config/db.js";
import { searchNaver } from "../services/naver.js";
import { refineProduct } from "../services/ai.js";
import { checkAlerts } from "../services/alertEngine.js";
import { COLLECT_KEYWORDS } from "./keywords.js";

interface ExistingProductRow extends RowDataPacket {
  product_id: number;
  current_price: number;
}

export async function runCollect(
  keywords: string[] = COLLECT_KEYWORDS
): Promise<{ inserted: number; updated: number; failed: number }> {
  let inserted = 0;
  let updated = 0;
  let failed = 0;

  for (const rawKeyword of keywords) {
    const keyword = rawKeyword.trim();
    if (!keyword) continue;

    console.log(`[Crawler] 키워드 수집 시작: "${keyword}"`);
    const items = await searchNaver(keyword, 15);

    for (const item of items) {
      try {
        const [rows] = await pool.query<ExistingProductRow[]>(
          "SELECT product_id, current_price FROM products WHERE external_id = ? LIMIT 1",
          [item.external_id]
        );

        if (rows.length === 0) {
          const refined = await refineProduct({
            title: item.original_title || item.title,
          });
          const refinedTitle = (refined?.title || item.title).trim().slice(0, 255);
          const category = (refined?.category || "기타").trim().slice(0, 50);

          const [insertResult] = await pool.query<ResultSetHeader>(
            `INSERT INTO products (
              external_id, search_keyword, mall_name, original_title, title,
              category, current_price, prev_price, price_changed_at, image_url, product_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
            [
              item.external_id,
              keyword,
              item.mall_name,
              (item.original_title || item.title).slice(0, 500),
              refinedTitle,
              category,
              item.price,
              item.image_url || null,
              item.product_url,
            ]
          );

          await pool.query(
            `INSERT INTO price_history (product_id, price, source) VALUES (?, ?, 'CRAWLER')`,
            [insertResult.insertId, item.price]
          );

          inserted += 1;
        } else {
          const existing = rows[0];
          const isPriceChanged = existing.current_price !== item.price;

          if (isPriceChanged) {
            await pool.query(
              `UPDATE products
               SET prev_price = current_price,
                   current_price = ?,
                   price_changed_at = NOW(),
                   mall_name = ?,
                   image_url = COALESCE(NULLIF(?, ''), image_url),
                   product_url = ?,
                   search_keyword = COALESCE(?, search_keyword)
               WHERE product_id = ?`,
              [
                item.price,
                item.mall_name,
                item.image_url,
                item.product_url,
                keyword,
                existing.product_id,
              ]
            );
          } else {
            await pool.query(
              `UPDATE products
               SET mall_name = ?,
                   image_url = COALESCE(NULLIF(?, ''), image_url),
                   product_url = ?,
                   search_keyword = COALESCE(?, search_keyword)
               WHERE product_id = ?`,
              [item.mall_name, item.image_url, item.product_url, keyword, existing.product_id]
            );
          }

          await pool.query(
            `INSERT INTO price_history (product_id, price, source) VALUES (?, ?, 'CRAWLER')`,
            [existing.product_id, item.price]
          );

          updated += 1;
        }
      } catch (err) {
        failed += 1;
        console.error(`[Crawler] 상품 저장 실패 (${item.external_id}):`, err);
      }
    }
  }

  const triggeredCount = await checkAlerts();
  console.log(`[Crawler] 알림 조건 검사 완료: ${triggeredCount ?? 0}건 트리거됨`);

  return { inserted, updated, failed };
}