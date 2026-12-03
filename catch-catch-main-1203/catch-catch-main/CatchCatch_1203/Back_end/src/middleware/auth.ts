import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// JWT 키는 환경변수에서만 읽는다 (없으면 서버 시작 차단)
const secret = process.env.JWT_SECRET;
if (!secret) {
  throw new Error('JWT_SECRET 환경변수가 없습니다.');
}

export interface JwtUserPayload {
  user_id: number;
  email: string;
  nickname: string;
}

export interface AuthRequest extends Request {
  user?: JwtUserPayload;
}

export const authenticateToken = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer <TOKEN>"

  if (!token) {
    res.status(401).json({ message: '로그인이 필요합니다. (토큰 없음)' });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtUserPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(403).json({ message: '유효하지 않거나 만료된 토큰입니다.' });
  }
};