// 네이버 실시간 검색 API용 - 재윤 | PRD 8.4 (F-13)
// GET /api/external/search?q=&max_price=  자연어/키워드 네이버 쇼핑 검색 (낮은 가격순 반환)
import { Router, Request, Response, NextFunction } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { parseNaturalQuery } from '../services/ai.js';
import { searchNaverShopping } from '../services/naver.js';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.json({ message: 'External search router ready' });
});

router.get('/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawQuery = String(req.query.q || '').trim();
    if (!rawQuery) {
      res.status(400).json({ message: '검색어(q)를 입력해주세요.' });
      return;
    }

    const parsed = await parseNaturalQuery({ query: rawQuery });
    const searchKeyword = (parsed.keyword || rawQuery).trim();

    const queryMaxPrice = req.query.max_price ? Number(req.query.max_price) : NaN;
    const effectiveMaxPrice =
      Number.isFinite(queryMaxPrice) && queryMaxPrice > 0
        ? queryMaxPrice
        : parsed.max_price;

    const items = await searchNaverShopping(searchKeyword, {
      display: 20,
      maxPrice: effectiveMaxPrice,
    });

    // DB에 이미 등록된 external_id 목록 조회
    let importedSet = new Set<string>();
    if (items.length > 0) {
      const externalIds = items.map((item) => item.external_id);
      const placeholders = externalIds.map(() => '?').join(', ');
      const [existingRows] = await pool.query<RowDataPacket[]>(
        `SELECT external_id FROM products WHERE external_id IN (${placeholders})`,
        externalIds
      );
      importedSet = new Set(existingRows.map((row) => String(row.external_id)));
    }

    const itemsWithStatus = items.map((item) => ({
      ...item,
      is_imported: importedSet.has(item.external_id),
    }));

    res.json({
      query: rawQuery,
      parsed: {
        keyword: searchKeyword,
        max_price: effectiveMaxPrice,
        category: parsed.category,
      },
      items: itemsWithStatus,
    });
  } catch (error) {
    next(error);
  }
});

export default router;