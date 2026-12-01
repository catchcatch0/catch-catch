export default function Footer({ onNavigate }: { onNavigate: (view: string) => void }) {
  return (
    <footer>
      <div className="container footer-grid">
        <div className="footer-brand">
          <span>CATCH<span>CATCH</span></span>
          <p>
            자연어 AI 검색과 가격 추적을 한 번에.
            <br />
            낮은 가격순으로 비교하고, 원하는 가격을 잡으세요.
          </p>
        </div>
        <div>
          <strong>서비스</strong>
          <button type="button" onClick={() => onNavigate("catch-deals")}>CATCH 특가</button>
          <button type="button" onClick={() => onNavigate("searchimport")}>상품 검색·등록</button>
          <button type="button" onClick={() => onNavigate("catches")}>CATCH 알림</button>
          <button type="button" onClick={() => onNavigate("board")}>장터</button>
        </div>
        <div>
          <strong>고객지원</strong>
          <button type="button" onClick={() => onNavigate("home")}>공지사항</button>
          <button type="button" onClick={() => onNavigate("home")}>자주 묻는 질문</button>
          <button type="button" onClick={() => onNavigate("home")}>문의하기</button>
        </div>
        <div className="support">
          <strong>고객센터</strong>
          <b>1588-2847</b>
          <span>평일 09:00–18:00</span>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© 2026 CATCHCATCH. All rights reserved.</span>
        <div>
          <button type="button">이용약관</button>
          <button type="button">개인정보처리방침</button>
        </div>
      </div>
    </footer>
  );
}
