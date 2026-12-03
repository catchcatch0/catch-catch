// 크롤러 주기 실행 스케줄러 - 재윤 | 실행: pnpm crawl:schedule
import "dotenv/config";
import { pool } from "../config/db.js";
import { runCollect } from "./collect.js";
import { COLLECT_KEYWORDS } from "./keywords.js";

const intervalMinutes = Number(process.env.CRAWL_INTERVAL_MINUTES) || 60;
const intervalMs = Math.max(intervalMinutes, 1) * 60 * 1000;

let isRunning = false;

async function executeScheduledCrawl() {
  if (isRunning) {
    console.warn("[Scheduler] 이전 수집 작업이 아직 진행 중이어서 이번 주기를 건너뜁니다.");
    return;
  }

  isRunning = true;
  try {
    console.log(`[Scheduler] 정기 수집 시작 (${new Date().toLocaleString("ko-KR")})`);
    const summary = await runCollect(COLLECT_KEYWORDS);
    console.log("[Scheduler] 정기 수집 완료:", summary);
  } catch (err) {
    console.error("[Scheduler] 정기 수집 오류:", err);
  } finally {
    isRunning = false;
  }
}

console.log(`[Scheduler] 크롤러 스케줄러 시작 (주기: ${intervalMinutes}분)`);
void executeScheduledCrawl();

const timer = setInterval(() => {
  void executeScheduledCrawl();
}, intervalMs);

const shutdown = async () => {
  console.log("\n[Scheduler] 스케줄러 종료 중...");
  clearInterval(timer);
  await pool.end();
  process.exit(0);
};

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());