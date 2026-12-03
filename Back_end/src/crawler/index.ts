// 상품 수집 크롤러 스켈레톤 - 재윤 | PRD 9.2 (F-02, F-03 연결)
// 실행 명령: pnpm crawl
import { checkAlerts } from '../services/alertEngine.js';

export async function runCollect(
  _keywords: string[]
): Promise<{ inserted: number; updated: number; failed: number }> {
  // TODO(재윤): searchNaverShopping + refineProduct 호출 → products / price_history 저장 후 checkAlerts() 호출
  await checkAlerts();
  return { inserted: 0, updated: 0, failed: 0 };
}

const defaultKeywords = ['무선 가습기', '블루투스 스피커', '목도리', '수분 크림'];

runCollect(defaultKeywords)
  .then((summary) => {
    console.log('수집 스켈레톤 실행 결과:', summary);
    process.exit(0);
  })
  .catch((err) => {
    console.error('수집 실행 오류:', err);
    process.exit(1);
  });
