// 상품 API용 - 건웅 | PRD 8.3 (F-04~F-06) & 8.4 (POST /api/products/import)
// GET  /api/products                   자연어 검색(parseNaturalQuery), 카테고리, 정렬(price_asc/latest/drop_recent/drop_rate)
// GET  /api/products/:id               상품 상세 + 가격 통계 + product_url
// GET  /api/products/:id/price-history 가격 추이 목록
// POST /api/products/:id/ai-comment    AI 구매 타이밍 코멘트 (24시간 캐시)
// POST /api/products/import            외부 검색 상품 DB 등록 (재윤과 연동, 로그인 필요)
import { Router, Response, NextFunction } from 'express';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../config/db.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { parseNaturalQuery, refineProduct } from '../services/ai.js';
import { searchNaverShopping, NaverSearchItem } from '../services/naver.js';

const router = Router();

interface ProductRow extends RowDataPacket {
  product_id: number;
  external_id: string;
  search_keyword: string | null;
  mall_name: string;
  original_title: string;
  title: string;
  category: string;
  current_price: number;
  prev_price: number | null;
  price_changed_at: string | null;
  image_url: string | null;
  product_url: string;
}

// POST /api/products/import (재윤 담당 - 외부 실시간 검색 상품 DB 등록)
router.post(
  '/import',
  authenticateToken,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { q, external_id, item } = req.body as {
        q?: string;
        external_id?: string;
        item?: Partial<NaverSearchItem>;
      };

      const targetExternalId = String(external_id || item?.external_id || '').trim();
      if (!targetExternalId) {
        res.status(400).json({ message: '등록할 상품의 external_id가 필요합니다.' });
        return;
      }

      // 1. 이미 DB에 등록된 상품인지 확인 (중복 방지)
      const [existingRows] = await pool.query<ProductRow[]>(
        'SELECT * FROM products WHERE external_id = ? LIMIT 1',
        [targetExternalId]
      );

      if (existingRows.length > 0) {
        res.status(200).json({
          message: '이미 추적 목록에 등록된 상품입니다.',
          alreadyExists: true,
          product: existingRows[0],
        });
        return;
      }

      // 2. 전달된 item 정보가 있으면 우선 사용하고, 없으면 검색어(q)로 재조회하여 매칭
      let targetItem: NaverSearchItem | undefined;

      if (
        item &&
        typeof item.title === 'string' &&
        typeof item.price === 'number' &&
        typeof item.product_url === 'string' &&
        item.title.trim() &&
        item.price > 0 &&
        item.product_url.trim()
      ) {
        targetItem = {
          external_id: targetExternalId,
          title: item.title.trim(),
          original_title: (item.original_title || item.title).trim(),
          mall_name: (item.mall_name || '네이버쇼핑').trim(),
          price: item.price,
          image_url: (item.image_url || '').trim(),
          product_url: item.product_url.trim(),
        };
      } else if (q && q.trim()) {
        const parsed = await parseNaturalQuery({ query: q.trim() });
        const candidates = await searchNaverShopping(parsed.keyword || q.trim(), {
          display: 30,
        });
        targetItem = candidates.find((p) => p.external_id === targetExternalId);
      }

      if (!targetItem) {
        res.status(404).json({
          message: '선택한 상품 정보를 찾을 수 없습니다. 다시 검색 후 시도해주세요.',
        });
        return;
      }

      // 3. AI 상품명 정제 및 카테고리 분류 후 products + price_history 저장
      const refined = await refineProduct({
        title: targetItem.original_title || targetItem.title,
      });
      const refinedTitle = (refined.title || targetItem.title).trim().slice(0, 255);
      const category = (refined.category || '기타').trim().slice(0, 50);
      const keyword = q ? q.trim().slice(0, 100) : null;

      const [insertResult] = await pool.query<ResultSetHeader>(
        `INSERT INTO products (
          external_id, search_keyword, mall_name, original_title, title,
          category, current_price, prev_price, price_changed_at, image_url, product_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
        [
          targetItem.external_id,
          keyword,
          targetItem.mall_name,
          (targetItem.original_title || targetItem.title).slice(0, 500),
          refinedTitle,
          category,
          targetItem.price,
          targetItem.image_url || null,
          targetItem.product_url,
        ]
      );

      await pool.query(
        `INSERT INTO price_history (product_id, price, source) VALUES (?, ?, 'CRAWLER')`,
        [insertResult.insertId, targetItem.price]
      );

      const [createdRows] = await pool.query<ProductRow[]>(
        'SELECT * FROM products WHERE product_id = ? LIMIT 1',
        [insertResult.insertId]
      );

      res.status(201).json({
        message: '상품이 추적 목록에 등록되었습니다.',
        alreadyExists: false,
        product: createdRows[0],
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;