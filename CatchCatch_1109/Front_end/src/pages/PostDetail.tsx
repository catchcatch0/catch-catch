// 담당: 동현 | PRD 8.7 장터 (F-14)
// 구현할 API:
//   GET    /api/posts/:id            게시글 상세
//   GET    /api/posts/:id/comments   댓글 목록
//   POST   /api/posts/:id/comments   댓글 작성 (로그인 필요)
//   DELETE /api/comments/:id         댓글 삭제 (작성자만)
// API 호출은 src/api/client.ts 의 apiFetch 를 사용한다.
import Icon from "../components/Icon";

export default function PostDetail({ postId, onBack }: { postId: number | null; onBack: () => void }) {
  return (
    <main className="container simple-page">
      <div className="breadcrumb">장터 <Icon name="chevron" size={13} /> 게시글 {postId ?? ""}</div>
      <div className="empty">
        <Icon name="comment" size={40} />
        <h2>게시글 상세 연동 영역</h2>
        <p>백엔드 `GET /api/posts/{postId ?? ":id"}` 및 댓글 API 연동 시 상세 내용이 표시됩니다.</p>
        <button type="button" className="primary" onClick={onBack}>장터 목록으로</button>
      </div>
    </main>
  );
}
