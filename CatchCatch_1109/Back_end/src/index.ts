import 'dotenv/config'; // 반드시 최상단에서 환경변수 먼저 로드
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { pool } from './config/db.js';

import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import catchesRouter from './routes/catches.js';
import notificationsRouter from './routes/notifications.js';
import demoRouter from './routes/demo.js';
import externalRouter from './routes/external.js';
import wishlistsRouter from './routes/wishlists.js';
import postsRouter from './routes/posts.js';
import commentsRouter from './routes/comments.js';

const app = express();
const PORT = process.env.PORT || 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json());

// 기본 안내
app.get('/', (_req: Request, res: Response) => {
  res.send('CATCHCATCH 백엔드 서버가 정상 작동 중입니다.');
});

// DB 연결 확인 API
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query('SHOW TABLES');
    res.json({
      status: 'OK',
      message: 'CATCHCATCH 백엔드 및 MariaDB 연결 성공',
      tables: rows,
    });
  } catch (error) {
    console.error('DB 연결 실패:', error);
    res.status(500).json({
      status: 'ERROR',
      message: 'MariaDB 연결에 실패했습니다. .env 설정과 DB 실행 상태를 확인하세요.',
    });
  }
});

// API 라우터 연결 (PRD 8장 확정 경로)
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/catches', catchesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/demo', demoRouter);
app.use('/api/external', externalRouter);
app.use('/api/wishlists', wishlistsRouter);
app.use('/api/posts', postsRouter);
app.use('/api/comments', commentsRouter);

// 공통 에러 핸들러 (PRD 8.1 응답 규칙: { message })
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('서버 내부 오류:', err);
  res.status(500).json({ message: '서버 오류가 발생했습니다.' });
});

app.listen(PORT, () => {
  console.log(`🚀 CATCHCATCH Back_end server running on http://localhost:${PORT}`);
});
