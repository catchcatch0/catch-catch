// 장터 게시판 API용 - 동현 | PRD 8.7 (F-14, F-15, 여유)
// GET    /api/posts                게시글 목록 (페이지, 작성자 닉네임, 댓글 수)
// GET    /api/posts/:id            게시글 상세
// POST   /api/posts                게시글 작성 (로그인 필요)
// PUT    /api/posts/:id            게시글 수정 (작성자만)
// DELETE /api/posts/:id            게시글 삭제 (작성자만)
// POST   /api/posts/:id/like       좋아요 토글 (로그인 필요)
// GET    /api/posts/:id/comments   댓글 목록
// POST   /api/posts/:id/comments   댓글 작성 (로그인 필요)
import { Router, Request, Response } from 'express';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { authenticateToken, AuthRequest, JwtUserPayload } from '../middleware/auth.js';

const router = Router();

function extractOptionalUserId(req: Request): number | null {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!token || !secret) return null;
    const decoded = jwt.verify(token, secret) as JwtUserPayload;
    return decoded.user_id ?? null;
  } catch {
    return null;
  }
}

// 게시글 목록 조회 (GET /api/posts?page=1&limit=20&search=)
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId = extractOptionalUserId(req);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const filterParams: unknown[] = [];

    if (search) {
      whereClause += ' AND (p.title LIKE ? OR p.content LIKE ? OR u.nickname LIKE ?)';
      const kw = `%${search}%`;
      filterParams.push(kw, kw, kw);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM posts p
       JOIN users u ON p.user_id = u.user_id
       ${whereClause}`,
      filterParams
    );
    const total = Number(countRows[0]?.total ?? 0);

    const [postRows] = await pool.query<RowDataPacket[]>(
      `SELECT
        p.post_id,
        p.user_id,
        u.nickname AS author_nickname,
        p.title,
        p.content,
        p.image_url,
        p.likes_count,
        p.created_at,
        p.updated_at
      FROM posts p
      JOIN users u ON p.user_id = u.user_id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?`,
      [...filterParams, limit, offset]
    );

    const postIds = postRows.map((r) => r.post_id);
    const commentsByPost = new Map<number, RowDataPacket[]>();
    const likedPostSet = new Set<number>();

    if (postIds.length > 0) {
      const [commentRows] = await pool.query<RowDataPacket[]>(
        `SELECT
          c.comment_id,
          c.post_id,
          c.user_id,
          u.nickname AS author_nickname,
          c.content,
          c.created_at
        FROM comments c
        JOIN users u ON c.user_id = u.user_id
        WHERE c.post_id IN (?)
        ORDER BY c.created_at ASC`,
        [postIds]
      );

      for (const c of commentRows) {
        const list = commentsByPost.get(c.post_id) || [];
        list.push(c);
        commentsByPost.set(c.post_id, list);
      }

      if (currentUserId) {
        const [likeRows] = await pool.query<RowDataPacket[]>(
          'SELECT post_id FROM post_likes WHERE user_id = ? AND post_id IN (?)',
          [currentUserId, postIds]
        );
        for (const l of likeRows) {
          likedPostSet.add(l.post_id);
        }
      }
    }

    const posts = postRows.map((row) => {
      const comments = commentsByPost.get(row.post_id) || [];
      return {
        ...row,
        is_liked: likedPostSet.has(row.post_id),
        comments_count: comments.length,
        comments,
      };
    });

    res.json({
      items: posts,
      posts,
      page,
      limit,
      total,
    });
  } catch (error) {
    console.error('게시글 목록 조회 오류:', error);
    res.status(500).json({ message: '게시글 목록을 불러오는 중 오류가 발생했습니다.' });
  }
});

// 게시글 상세 조회 (GET /api/posts/:id)
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const postId = Number(req.params.id);
    if (!postId || Number.isNaN(postId)) {
      res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });
      return;
    }

    const currentUserId = extractOptionalUserId(req);

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
        p.post_id,
        p.user_id,
        u.nickname AS author_nickname,
        p.title,
        p.content,
        p.image_url,
        p.likes_count,
        p.created_at,
        p.updated_at
      FROM posts p
      JOIN users u ON p.user_id = u.user_id
      WHERE p.post_id = ?`,
      [postId]
    );

    if (rows.length === 0) {
      res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
      return;
    }

    let isLiked = false;
    if (currentUserId) {
      const [likeRows] = await pool.query<RowDataPacket[]>(
        'SELECT post_id FROM post_likes WHERE post_id = ? AND user_id = ?',
        [postId, currentUserId]
      );
      isLiked = likeRows.length > 0;
    }

    const [comments] = await pool.query<RowDataPacket[]>(
      `SELECT
        c.comment_id,
        c.post_id,
        c.user_id,
        u.nickname AS author_nickname,
        c.content,
        c.created_at
      FROM comments c
      JOIN users u ON c.user_id = u.user_id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC`,
      [postId]
    );

    res.json({
      post: {
        ...rows[0],
        is_liked: isLiked,
        comments_count: comments.length,
        comments,
      },
    });
  } catch (error) {
    console.error('게시글 상세 조회 오류:', error);
    res.status(500).json({ message: '게시글 상세 정보를 불러오는 중 오류가 발생했습니다.' });
  }
});

// 게시글 작성 (POST /api/posts)
router.post('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const { title, content, image_url } = req.body;

    if (!title?.trim() || !content?.trim()) {
      res.status(400).json({ message: '제목과 내용을 모두 입력해주세요.' });
      return;
    }

    if (title.trim().length > 100) {
      res.status(400).json({ message: '제목은 100자 이내로 입력해주세요.' });
      return;
    }

    const cleanImageUrl = typeof image_url === 'string' && image_url.trim() ? image_url.trim() : null;

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO posts (user_id, title, content, image_url) VALUES (?, ?, ?, ?)',
      [userId, title.trim(), content.trim(), cleanImageUrl]
    );

    res.status(201).json({
      post_id: result.insertId,
      message: '게시글이 등록되었습니다.',
    });
  } catch (error) {
    console.error('게시글 작성 오류:', error);
    res.status(500).json({ message: '게시글 등록 중 오류가 발생했습니다.' });
  }
});

// 게시글 수정 (PUT /api/posts/:id)
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const postId = Number(req.params.id);
    const { title, content, image_url } = req.body;

    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT user_id FROM posts WHERE post_id = ?',
      [postId]
    );

    if (existing.length === 0) {
      res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
      return;
    }

    if (existing[0].user_id !== userId) {
      res.status(403).json({ message: '본인이 작성한 게시글만 수정할 수 있습니다.' });
      return;
    }

    if (!title?.trim() || !content?.trim()) {
      res.status(400).json({ message: '제목과 내용을 모두 입력해주세요.' });
      return;
    }

    const cleanImageUrl = typeof image_url === 'string' && image_url.trim() ? image_url.trim() : null;

    await pool.query(
      'UPDATE posts SET title = ?, content = ?, image_url = ? WHERE post_id = ?',
      [title.trim(), content.trim(), cleanImageUrl, postId]
    );

    res.json({ message: '게시글이 수정되었습니다.' });
  } catch (error) {
    console.error('게시글 수정 오류:', error);
    res.status(500).json({ message: '게시글 수정 중 오류가 발생했습니다.' });
  }
});

// 게시글 삭제 (DELETE /api/posts/:id)
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const postId = Number(req.params.id);

    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT user_id FROM posts WHERE post_id = ?',
      [postId]
    );

    if (existing.length === 0) {
      res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
      return;
    }

    if (existing[0].user_id !== userId) {
      res.status(403).json({ message: '본인이 작성한 게시글만 삭제할 수 있습니다.' });
      return;
    }

    await pool.query('DELETE FROM posts WHERE post_id = ?', [postId]);
    res.json({ message: '게시글이 삭제되었습니다.' });
  } catch (error) {
    console.error('게시글 삭제 오류:', error);
    res.status(500).json({ message: '게시글 삭제 중 오류가 발생했습니다.' });
  }
});

// 좋아요 토글 (POST /api/posts/:id/like)
router.post('/:id/like', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  const conn = await pool.getConnection();
  try {
    const userId = req.user!.user_id;
    const postId = Number(req.params.id);

    await conn.beginTransaction();

    const [postRows] = await conn.query<RowDataPacket[]>(
      'SELECT post_id FROM posts WHERE post_id = ?',
      [postId]
    );
    if (postRows.length === 0) {
      await conn.rollback();
      res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
      return;
    }

    const [liked] = await conn.query<RowDataPacket[]>(
      'SELECT post_id FROM post_likes WHERE post_id = ? AND user_id = ?',
      [postId, userId]
    );

    let isLiked = false;
    if (liked.length > 0) {
      await conn.query('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
      await conn.query('UPDATE posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE post_id = ?', [postId]);
      isLiked = false;
    } else {
      await conn.query('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
      await conn.query('UPDATE posts SET likes_count = likes_count + 1 WHERE post_id = ?', [postId]);
      isLiked = true;
    }

    const [updated] = await conn.query<RowDataPacket[]>(
      'SELECT likes_count FROM posts WHERE post_id = ?',
      [postId]
    );

    await conn.commit();
    res.json({
      is_liked: isLiked,
      likes_count: updated[0].likes_count,
    });
  } catch (error) {
    await conn.rollback();
    console.error('좋아요 토글 오류:', error);
    res.status(500).json({ message: '좋아요 처리 중 오류가 발생했습니다.' });
  } finally {
    conn.release();
  }
});

// 특정 게시글 댓글 목록 조회 (GET /api/posts/:id/comments)
router.get('/:id/comments', async (req: Request, res: Response): Promise<void> => {
  try {
    const postId = Number(req.params.id);
    if (!postId || Number.isNaN(postId)) {
      res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
        c.comment_id,
        c.post_id,
        c.user_id,
        u.nickname AS author_nickname,
        c.content,
        c.created_at
      FROM comments c
      JOIN users u ON c.user_id = u.user_id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC`,
      [postId]
    );

    res.json({ comments: rows });
  } catch (error) {
    console.error('댓글 목록 조회 오류:', error);
    res.status(500).json({ message: '댓글을 불러오는 중 오류가 발생했습니다.' });
  }
});

// 특정 게시글 댓글 작성 (POST /api/posts/:id/comments)
router.post('/:id/comments', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.user_id;
    const postId = Number(req.params.id);
    const { content } = req.body;

    if (!postId || Number.isNaN(postId)) {
      res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });
      return;
    }

    if (!content?.trim()) {
      res.status(400).json({ message: '댓글 내용을 입력해주세요.' });
      return;
    }

    if (content.trim().length > 500) {
      res.status(400).json({ message: '댓글은 500자 이내로 입력해주세요.' });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [postId, userId, content.trim()]
    );

    res.status(201).json({
      comment: {
        comment_id: result.insertId,
        post_id: postId,
        user_id: userId,
        author_nickname: req.user!.nickname,
        content: content.trim(),
        created_at: new Date().toISOString(),
      },
      message: '댓글이 등록되었습니다.',
    });
  } catch (error) {
    console.error('댓글 작성 오류:', error);
    res.status(500).json({ message: '댓글 등록 중 오류가 발생했습니다.' });
  }
});

export default router;