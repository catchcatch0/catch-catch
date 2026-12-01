// 담당: 건웅(CATCH·알림 탭), 동현(찜 탭) | PRD 8.6 (F-08, F-10) & 8.5 (F-12)
// 구현할 API:
//   GET    /api/catches                    내 목표가 목록
//   DELETE /api/catches/:productId         목표가 삭제
//   GET    /api/notifications              도달한 알림 목록 + unread_count
//   PATCH  /api/notifications/:alertId/read 알림 읽음 처리
import Icon from "../components/Icon";
import { formatPrice } from "../types/product";
import type { CatchAlertItem, Product } from "../types/product";

export default function MyPage({
  type,
  catches,
  wishedCount,
  onNavigate,
  onSelect,
  onCatch,
  onDeleteCatch,
  onMarkRead,
  onMove,
  onOpenLogin,
  nickname,
  email,
}: {
  type: "catches" | "mypage";
  catches: CatchAlertItem[];
  wishedCount: number;
  onNavigate: (v: string) => void;
  onSelect: (product: Product) => void;
  onCatch: (product: Product) => void;
  onDeleteCatch: (productId: number) => void;
  onMarkRead: (alertId: number) => void;
  onMove: (product: Product) => void;
  onOpenLogin: () => void;
  nickname?: string;
  email?: string;
}) {
  const triggeredAlerts = catches.filter((c) => c.is_triggered);
  const unreadCount = triggeredAlerts.filter((c) => !c.is_read).length;

  if (!nickname) {
    return (
      <main className="container simple-page">
        <div className="simple-title">
          <span>{type === "catches" ? "CATCH & ALERTS" : "MY ACTIVITY"}</span>
          <h1>{type === "catches" ? "CATCH 목표가 · 알림" : "마이페이지"}</h1>
        </div>
        <div className="empty">
          <Icon name="user" size={40} />
          <h2>로그인이 필요한 페이지예요</h2>
          <p>로그인하면 내가 설정한 목표가와 가격 도달 알림을 한눈에 확인할 수 있습니다.</p>
          <button type="button" className="primary" onClick={onOpenLogin}>로그인하기</button>
        </div>
      </main>
    );
  }

  // CATCH 목표가 · 도달 알림함 (헤더 CATCH 버튼)
  if (type === "catches") {
    return (
      <main className="container simple-page">
        <div className="simple-title">
          <span>CATCH &amp; ALERTS</span>
          <h1>CATCH 목표가 · 알림</h1>
        </div>

        {/* 도달한 알림 영역 (F-10) */}
        <section style={{ marginBottom: "36px" }}>
          <h2 style={{ fontSize: "18px", marginBottom: "14px" }}>
            도달한 알림 ({unreadCount}개 안 읽음)
          </h2>
          {triggeredAlerts.length === 0 ? (
            <div className="alert-banner read">
              <span>아직 목표가에 도달한 알림이 없습니다. 시연용 가격 하락 또는 크롤러 갱신 시 여기에 알림이 도착합니다.</span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {triggeredAlerts.map((alert) => (
                <div key={alert.alert_id} className={`alert-banner ${alert.is_read ? "read" : ""}`}>
                  <div>
                    <b>{alert.product.title}</b>
                    <div style={{ fontSize: "12px", color: "#555", marginTop: "4px" }}>
                      목표가 {formatPrice(alert.target_price)} 도달! (현재{" "}
                      {formatPrice(alert.triggered_price ?? alert.product.current_price)})
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {!alert.is_read && (
                      <button
                        type="button"
                        className="outline"
                        style={{ height: "34px", padding: "0 12px", borderRadius: "8px", fontSize: "12px" }}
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

        {/* 내가 추적 중인 목표가 목록 (F-08) */}
        <section>
          <h2 style={{ fontSize: "18px", marginBottom: "14px" }}>
            내가 설정한 목표가 ({catches.length}개)
          </h2>
          {catches.length === 0 ? (
            <div className="empty">
              <Icon name="bell" size={40} />
              <h2>설정된 목표가가 없어요</h2>
              <p>원하는 상품에서 CATCH 버튼을 눌러 목표 가격을 설정해보세요.</p>
              <button type="button" className="primary" onClick={() => onNavigate("catch-deals")}>
                상품 보러가기
              </button>
            </div>
          ) : (
            <div className="cart-layout">
              {catches.map((item) => (
                <div className="cart-item" key={item.alert_id}>
                  <img
                    src={item.product.image_url}
                    alt={item.product.title}
                    style={{ cursor: "pointer" }}
                    onClick={() => onSelect(item.product)}
                  />
                  <div>
                    <span>{item.product.mall_name} · {item.product.category}</span>
                    <strong style={{ cursor: "pointer" }} onClick={() => onSelect(item.product)}>
                      {item.product.title}
                    </strong>
                    <small>목표가: {formatPrice(item.target_price)} 이하</small>
                  </div>
                  <div className="cart-item-action">
                    <b>현재 {formatPrice(item.product.current_price)}</b>
                    <div className="btn-row">
                      <button type="button" className="outline" onClick={() => onCatch(item.product)}>
                        수정
                      </button>
                      <button
                        type="button"
                        className="outline"
                        onClick={() => onDeleteCatch(item.product_id)}
                      >
                        삭제
                      </button>
                      <button
                        type="button"
                        className="primary"
                        onClick={() => onMove(item.product)}
                      >
                        이동하기
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    );
  }

  // 마이페이지 (최종 화면 내 활동 스타일 + 회원 프로필 카드 결합)
  return (
    <main className="container simple-page">
      <div className="simple-title">
        <span>MY ACTIVITY</span>
        <h1>마이페이지</h1>
      </div>

      <div className="profile-card">
        <div className="avatar"><Icon name="user" size={30} /></div>
        <div>
          <span>안녕하세요</span>
          <h2>{nickname}님</h2>
          <p>{email ? `${email} · ` : ""}현재 <b>CATCH</b> 서비스를 이용 중이에요</p>
        </div>
        <button type="button" onClick={() => onNavigate("catches")}>
          알림함 바로가기 <Icon name="chevron" size={15} />
        </button>
      </div>

      <div className="my-stats">
        <div><b>{catches.length}</b><span>CATCH 목표가</span></div>
        <div><b>{unreadCount}</b><span>안 읽은 알림</span></div>
        <div><b>{wishedCount}</b><span>찜한 상품</span></div>
        <div><b>0</b><span>장터 게시물</span></div>
      </div>

      <div className="my-menu">
        <button type="button" onClick={() => onNavigate("catches")}>
          <Icon name="bell" />
          <span>
            <b>내 CATCH · 알림함</b>
            <small>목표가 설정 및 도달 알림을 확인해요</small>
          </span>
          <Icon name="chevron" />
        </button>
        <button type="button" onClick={() => onNavigate("wishlist")}>
          <Icon name="heart" />
          <span>
            <b>찜한 상품</b>
            <small>저장해 둔 관심 상품을 모아봐요</small>
          </span>
          <Icon name="chevron" />
        </button>
        <button type="button" onClick={() => onNavigate("board")}>
          <Icon name="comment" />
          <span>
            <b>장터 커뮤니티</b>
            <small>구매 인증샷과 댓글을 확인해요</small>
          </span>
          <Icon name="chevron" />
        </button>
      </div>
    </main>
  );
}
