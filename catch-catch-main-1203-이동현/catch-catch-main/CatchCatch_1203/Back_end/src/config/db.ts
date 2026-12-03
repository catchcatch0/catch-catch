import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// .env 우선 적용 (기본값은 db/schema.sql 및 .env.example 기준)
export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'dlehdgus',
  database: process.env.DB_NAME || 'catchcatch_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});
