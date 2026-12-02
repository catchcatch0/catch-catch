// 알림 엔진 스켈레톤 - 건웅 | PRD 9.1 (F-09)

/**
 * 크롤러 갱신 직후 및 시연용 drop-price 직후 호출한다.
 * is_triggered = FALSE AND p.current_price <= a.target_price 조건을 만족하는 알림을 활성화한다.
 */
export async function checkAlerts(): Promise<number> {
  // TODO(건웅): catch_alerts + products 조인 조건 검사 및 UPDATE 구현
  return 0;
}
