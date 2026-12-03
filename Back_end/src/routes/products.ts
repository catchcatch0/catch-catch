// 상품 API - 건웅 | PRD 8.3 (F-04~F-06) & 8.4 (POST /api/products/import)
// GET  /api/products                   자연어 검색(parseNaturalQuery), 카테고리, 정렬(price_asc/latest/drop_recent/drop_rate)
// GET  /api/products/:id               상품 상세 + 가격 통계 + product_url
// GET  /api/products/:id/price-history 가격 추이 목록
// POST /api/products/:id/ai-comment    AI 구매 타이밍 코멘트 (24시간 캐시)
// POST /api/products/import            외부 검색 상품 DB 등록 (재윤과 연동, 로그인 필요)
import { Router, Request, Response, NextFunction } from 'express';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../config/db.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import {
  parseNaturalQuery,
  refineProduct,
  generatePriceComment,
  ParsedNaturalQuery,
} from '../services/ai.js';
import { checkAlerts } from '../services/alertEngine.js';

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
  ai_comment: string | null;
  ai_comment_at: string | null;
  created_at: string;
  updated_at: string;
}

// 1. 상품 목록 및 자연어 검색
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const explicitCategory =
      typeof req.query.category === 'string' && req.query.category !== '전체'
        ? req.query.category.trim()
        : null;
    const explicitMaxPrice =
      typeof req.query.max_price === 'string' && Number(req.query.max_price) > 0
        ? Number(req.query.max_price)
        : null;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'latest';
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 40));

    let parsedQuery: ParsedNaturalQuery = {
      keyword: '',
      max_price: null,
      category: null,
    };

    if (rawQuery) {
      parsedQuery = await parseNaturalQuery({ query: rawQuery });
    }

    const effectiveKeyword = parsedQuery.keyword;
    const effectiveCategory = explicitCategory ?? parsedQuery.category;
    const effectiveMaxPrice = explicitMaxPrice ?? parsedQuery.max_price;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (effectiveKeyword) {
      const tokens = effectiveKeyword.split(/\s+/).filter(Boolean);
      for (const token of tokens) {
        conditions.push('(title LIKE ? OR original_title LIKE ? OR mall_name LIKE ?)');
        const pattern = `%${token}%`;
        params.push(pattern, pattern, pattern);
      }
    }

    if (effectiveCategory) {
      conditions.push('category = ?');
      params.push(effectiveCategory);
    }

    if (effectiveMaxPrice !== null) {
      conditions.push('current_price <= ?');
      params.push(effectiveMaxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'ORDER BY created_at DESC, product_id DESC';
    if (sort === 'price_asc') {
      orderBy = 'ORDER BY current_price ASC, product_id DESC';
    } else if (sort === 'drop_recent') {
      orderBy =
        'ORDER BY (prev_price IS NOT NULL AND prev_price > current_price) DESC, price_changed_at DESC, product_id DESC';
    } else if (sort === 'drop_rate') {
      orderBy =
        'ORDER BY CASE WHEN prev_price IS NOT NULL AND prev_price > current_price THEN (prev_price - current_price) / prev_price ELSE 0 END DESC, product_id DESC';
    }

    const [rows] = await pool.query<ProductRow[]>(
      `SELECT * FROM products ${whereClause} ${orderBy} LIMIT ?`,
      [...params, limit]
    );

    res.json({
      items: rows,
      parsed_query: rawQuery ? parsedQuery : null,
    });
  } catch (err) {
    next(err);
  }
});

// 2. 외부 검색 상품 DB 등록 (로그인 필요)
router.post('/import', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const {
      external_id,
      search_keyword,
      mall_name,
      original_title,
      title,
      category,
      current_price,
      image_url,
      product_url,
    } = req.body as Record<string, unknown>;

    if (
      typeof external_id !== 'string' ||
      !external_id.trim() ||
      typeof product_url !== 'string' ||
      !product_url.trim() ||
      typeof current_price !== 'number' ||
      current_price <= 0
    ) {
      res.status(400).json({ message: '필수 상품 정보(external_id, current_price, product_url)가 누락되었습니다.' });
      return;
    }

    const rawTitle =
      typeof original_title === 'string' && original_title.trim()
        ? original_title.replace(/<[^>]*>/g, '').trim()
        : typeof title === 'string'
        ? title.replace(/<[^>]*>/g, '').trim()
        : '';

    if (!rawTitle) {
      res.status(400).json({ message: '상품명이 필요합니다.' });
      return;
    }

    const refined = await refineProduct({ title: rawTitle });
    const finalTitle = typeof title === 'string' && title.trim() ? title.trim().slice(0, 255) : refined.title;
    const finalCategory =
      typeof category === 'string' && category.trim() ? category.trim() : refined.category;
    const finalMall = typeof mall_name === 'string' && mall_name.trim() ? mall_name.trim() : '네이버쇼핑';
    const priceInt = Math.round(current_price);

    const [existingRows] = await pool.query<ProductRow[]>(
      'SELECT * FROM products WHERE external_id = ? LIMIT 1',
      [external_id.trim()]
    );

    let productId: number;

    if (existingRows.length > 0) {
      const existing = existingRows[0];
      productId = existing.product_id;
      const isPriceChanged = existing.current_price !== priceInt;

      await pool.query(
        `UPDATE products
         SET mall_name = ?,
             original_title = ?,
             title = ?,
             category = ?,
             prev_price = ?,
             current_price = ?,
             price_changed_at = ?,
             image_url = ?,
             product_url = ?
         WHERE product_id = ?`,
        [
          finalMall,
          rawTitle,
          finalTitle,
          finalCategory,
          isPriceChanged ? existing.current_price : existing.prev_price,
          priceInt,
          isPriceChanged ? new Date() : existing.price_changed_at,
          typeof image_url === 'string' ? image_url : existing.image_url,
          product_url.trim(),
          productId,
        ]
      );
    } else {
      const [insertRes] = await pool.query<ResultSetHeader>(
        `INSERT INTO products
          (external_id, search_keyword, mall_name, original_title, title, category, current_price, prev_price, price_changed_at, image_url, product_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NOW(), ?, ?)`,
        [
          external_id.trim(),
          typeof search_keyword === 'string' ? search_keyword.trim() : null,
          finalMall,
          rawTitle,
          finalTitle,
          finalCategory,
          priceInt,
          typeof image_url === 'string' ? image_url : null,
          product_url.trim(),
        ]
      );
      productId = insertRes.insertId;
    }

    await pool.query(
      'INSERT INTO price_history (product_id, price, source) VALUES (?, ?, ?)',
      [productId, priceInt, 'CRAWLER']
    );

    await checkAlerts();

    const [savedRows] = await pool.query<ProductRow[]>(
      'SELECT * FROM products WHERE product_id = ?',
      [productId]
    );

    res.status(existingRows.length > 0 ? 200 : 201).json(savedRows[0]);
  } catch (err) {
    next(err);
  }
});

// 3. 상품 상세 + 가격 통계
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ message: '유효하지 않은 상품 ID입니다.' });
      return;
    }

    const [rows] = await pool.query<ProductRow[]>(
      'SELECT * FROM products WHERE product_id = ?',
      [productId]
    );

    if (rows.length === 0) {
      res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
      return;
    }

    const product = rows[0];

    const [statRows] = await pool.query<RowDataPacket[]>(
      `SELECT
         MIN(price) AS lowest_price,
         MAX(price) AS highest_price,
         ROUND(AVG(price)) AS avg_price
       FROM price_history
       WHERE product_id = ?`,
      [productId]
    );

    const stats = statRows[0] || {};
    res.json({
      ...product,
      stats: {
        lowest_price: Number(stats.lowest_price ?? product.current_price),
        highest_price: Number(stats.highest_price ?? product.current_price),
        avg_price: Number(stats.avg_price ?? product.current_price),
      },
    });
  } catch (err) {
    next(err);
  }
});

// 4. 가격 추이 목록
router.get('/:id/price-history', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ message: '유효하지 않은 상품 ID입니다.' });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT history_id, product_id, price, source, checked_at
       FROM price_history
       WHERE product_id = ?
       ORDER BY checked_at ASC
       LIMIT 60`,
      [productId]
    );

    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// 5. AI 구매 타이밍 코멘트 (24시간 캐시)
router.post('/:id/ai-comment', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ message: '유효하지 않은 상품 ID입니다.' });
      return;
    }

    const [rows] = await pool.query<
      Array<ProductRow & { is_cache_valid: number }>
    >(
      `SELECT *,
         CASE
           WHEN ai_comment IS NOT NULL
            AND ai_comment_at IS NOT NULL
            AND TIMESTAMPDIFF(HOUR, ai_comment_at, NOW()) < 24
           THEN 1 ELSE 0
         END AS is_cache_valid
       FROM products
       WHERE product_id = ?`,
      [productId]
    );

    if (rows.length === 0) {
      res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
      return;
    }

    const product = rows[0];
    if (product.is_cache_valid === 1 && product.ai_comment) {
      res.json({ ai_comment: product.ai_comment, cached: true });
      return;
    }

    const [statRows] = await pool.query<RowDataPacket[]>(
      `SELECT
         MIN(price) AS lowest,
         MAX(price) AS highest,
         ROUND(AVG(price)) AS avg
       FROM price_history
       WHERE product_id = ?`,
      [productId]
    );

    const [weekRows] = await pool.query<RowDataPacket[]>(
      `SELECT price
       FROM price_history
       WHERE product_id = ?
         AND checked_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
       ORDER BY checked_at ASC
       LIMIT 1`,
      [productId]
    );

    const lowest = Number(statRows[0]?.lowest ?? product.current_price);
    const highest = Number(statRows[0]?.highest ?? product.current_price);
    const avg = Number(statRows[0]?.avg ?? product.current_price);
    const price7dAgo = Number(weekRows[0]?.price ?? product.prev_price ?? product.current_price);
    const change7d = product.current_price - price7dAgo;

    const generated = await generatePriceComment({
      title: product.title,
      current: product.current_price,
      lowest,
      highest,
      avg,
      change_7d: change7d,
    });

    const fallbackComment =
      avg > product.current_price
        ? `현재가(${product.current_price.toLocaleString()}원)는 최근 평균가(${avg.toLocaleString()}원)보다 낮은 구간으로 구매를 고려하기 좋습니다.`
        : `현재가(${product.current_price.toLocaleString()}원)는 최근 평균가(${avg.toLocaleString()}원) 수준입니다. 목표가 CATCH 알림 설정을 추천합니다.`;

    const finalComment = generated || fallbackComment;

    if (generated) {
      await pool.query(
        'UPDATE products SET ai_comment = ?, ai_comment_at = NOW() WHERE product_id = ?',
        [generated, productId]
      );
    }

    res.json({ ai_comment: finalComment, cached: false });
  } catch (err) {
    next(err);
  }
});

export default router;