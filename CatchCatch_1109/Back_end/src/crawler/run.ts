// 크롤러 1회 실행 진입점 - 재윤 | 실행: pnpm crawl
import "dotenv/config";
import { pool } from "../config/db.js";
import { runCollect } from "./collect.js";
import { COLLECT_KEYWORDS } from "./keywords.js";

runCollect(COLLECT_KEYWORDS)
  .then(async (summary) => {
    console.log("[Crawler] 1회 수집 실행 결과:", summary);
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("[Crawler] 1회 수집 실행 오류:", err);
    await pool.end();
    process.exit(1);
  });