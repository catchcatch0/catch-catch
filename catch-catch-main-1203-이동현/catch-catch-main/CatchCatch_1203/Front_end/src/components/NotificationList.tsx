// 담당: 동현 | PRD 8.6 (F-10)
import { formatPrice, formatRelativeTime } from "../types/product";
import type { CatchAlertItem, Product } from "../types/product";

export default function NotificationList({
  alerts,
  onMarkRead,
  onMove,
  onSelectProduct,
}: {
  alerts: CatchAlertItem[];
  onMarkRead: (alertId: number) => void;
  onMove: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
}) {
  const unreadCount = alerts.filter((item) => !item.is_read).length;

  return (
    <section style={{ marginBottom: "36px" }}>
      <h2 style={{ fontSize: "18px", marginBottom: "14px" }}>
        도달한 알림 ({unreadCount}개 안 읽음)
      </h2>

      {alerts.length === 0 ? (
        <div className="alert-banner read">
          <span>
            아직 목표가에 도달한 알림이 없습니다. 시연용 가격 하락 또는 크롤러 갱신 시 여기에 알림이 도착합니다.
          </span>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {alerts.map((alert) => (
            <div
              key={alert.alert_id}
              className={`alert-banner ${alert.is_read ? "read" : ""}`}
            >
              <div
                style={{ cursor: onSelectProduct ? "pointer" : "default" }}
                onClick={() => onSelectProduct && onSelectProduct(alert.product)}
              >
                <b>{alert.product.title}</b>
                <div style={{ fontSize: "12px", color: "#555", marginTop: "4px" }}>
                  목표가 {formatPrice(alert.target_price)} 도달! (현재{" "}
                  {formatPrice(alert.triggered_price ?? alert.product.current_price)})
                  {alert.triggered_at && ` · ${formatRelativeTime(alert.triggered_at)}`}
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                {!alert.is_read && (
                  <button
                    type="button"
                    className="outline"
                    style={{
                      height: "34px",
                      padding: "0 12px",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    onClick={() => onMarkRead(alert.alert_id)}
                  >
                    읽음 확인
                  </button>
                )}
                <button
                  type="button"
                  className="primary"
                  style={{ height: "34px", padding: "0 14px", fontSize: "12px" }}
                  onClick={() => onMove(alert.product)}
                >
                  이동하기
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}