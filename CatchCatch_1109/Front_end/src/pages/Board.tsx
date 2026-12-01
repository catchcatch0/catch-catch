// 담당: 동현 | PRD 8.7 장터 (F-14, F-15, 여유)
// 구현할 API:
//   GET    /api/posts                게시글 목록
//   POST   /api/posts                글쓰기 (로그인 필요: title, content, image_url?)
//   DELETE /api/posts/:id            게시글 삭제 (작성자만)
//   POST   /api/posts/:id/like       좋아요 토글 (로그인 필요)
//   GET    /api/posts/:id/comments   댓글 목록
//   POST   /api/posts/:id/comments   댓글 작성 (로그인 필요)
// API 호출은 src/api/client.ts 의 apiFetch 를 사용한다.
import { FormEvent, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import { formatRelativeTime } from "../types/product";
import type { MarketPost } from "../types/product";

// 백엔드 DB 연동 전 피드 UI 확인용 샘플 게시글
const starterPosts: MarketPost[] = [
  {
    post_id: 1,
    user_id: 0,
    author_nickname: "소확행러",
    title: "할인 알림 받고 에어포스 1 득템했어요",
    content: "CATCH 목표가 걸어두고 기다렸다가 가격 내려가자마자 구매했습니다. 어디에나 잘 어울려서 만족해요!",
    image_url: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=85",
    likes_count: 24,
    comments: [
      { comment_id: 1, author_nickname: "가격요정", content: "축하드려요! 깔끔하네요.", created_at: new Date().toISOString() },
    ],
    created_at: new Date(Date.now() - 25 * 60000).toISOString(),
  },
  {
    post_id: 2,
    user_id: 0,
    author_nickname: "자취생김씨",
    title: "자취방 무선 가습기 2만원대에 잘 샀어요",
    content: "자연어 검색으로 3만원 이하 찾아서 비교해보고 샀는데 조용해서 좋네요.",
    image_url: "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=900&q=85",
    likes_count: 15,
    comments: [],
    created_at: new Date(Date.now() - 90 * 60000).toISOString(),
  },
];

export default function Board({
  onSelectPost,
  onRequireLogin,
}: {
  onSelectPost: (postId: number) => void;
  onRequireLogin: () => void;
}) {
  const { user } = useAuth();
  const [posts, setPosts] = useState<MarketPost[]>(starterPosts);
  const [composerOpen, setComposerOpen] = useState(false);
  const [openCommentsId, setOpenCommentsId] = useState<number | null>(null);
  const [commentText, setCommentText] = useState("");

  // 글 작성 폼 상태 (schema.sql posts 테이블: title, content, image_url)
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const handleOpenComposer = () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    setComposerOpen((prev) => !prev);
  };

  const handleCreatePost = (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!title.trim() || !content.trim()) return;

    // TODO(동현): POST /api/posts { title, content, image_url } 로 교체
    const newPost: MarketPost = {
      post_id: Date.now(),
      user_id: user.user_id,
      author_nickname: user.nickname,
      title: title.trim(),
      content: content.trim(),
      image_url: imageUrl.trim() || null,
      likes_count: 0,
      comments: [],
      created_at: new Date().toISOString(),
    };
    setPosts((prev) => [newPost, ...prev]);
    setTitle("");
    setContent("");
    setImageUrl("");
    setComposerOpen(false);
  };

  const handleToggleLike = (postId: number) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    // TODO(동현): POST /api/posts/:id/like 호출로 교체
    setPosts((prev) =>
      prev.map((post) =>
        post.post_id === postId
          ? {
              ...post,
              is_liked: !post.is_liked,
              likes_count: post.likes_count + (post.is_liked ? -1 : 1),
            }
          : post
      )
    );
  };

  const handleAddComment = (postId: number) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    const body = commentText.trim();
    if (!body) return;
    // TODO(동현): POST /api/posts/:id/comments { content: body } 호출로 교체
    setPosts((prev) =>
      prev.map((post) =>
        post.post_id === postId
          ? {
              ...post,
              comments: [
                ...post.comments,
                {
                  comment_id: Date.now(),
                  author_nickname: user.nickname,
                  content: body,
                  created_at: new Date().toISOString(),
                },
              ],
            }
          : post
      )
    );
    setCommentText("");
  };

  return (
    <main className="market-page">
      <div className="container market-head">
        <div>
          <span className="eyebrow">CATCH COMMUNITY</span>
          <h1>장터</h1>
          <p>잘 산 제품을 인증하고, 다른 캐처들의 후기와 정보를 구경해보세요.</p>
        </div>
        <button type="button" className="primary" onClick={handleOpenComposer}>
          <Icon name="plus" /> 인증샷 올리기
        </button>
      </div>

      {composerOpen && (
        <form className="container market-composer" onSubmit={handleCreatePost}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="제목을 입력하세요 (최대 100자)"
            maxLength={100}
            required
          />
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="이미지 URL을 붙여넣으세요 (선택)"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="어떤 점이 좋았나요? 구매 후기를 남겨주세요."
            required
          />
          <button type="submit" className="primary">피드에 올리기</button>
        </form>
      )}

      <section className="container market-feed">
        {posts.map((post) => (
          <article className="market-post" key={post.post_id}>
            <header>
              <span className="market-avatar">{post.author_nickname.slice(0, 1)}</span>
              <div>
                <b>{post.author_nickname}</b>
                <small>{formatRelativeTime(post.created_at)} · 구매 인증</small>
              </div>
              <button type="button" onClick={() => onSelectPost(post.post_id)}>
                상세보기
              </button>
            </header>

            {post.image_url && (
              <div className="market-photo">
                <img src={post.image_url} alt={post.title} />
                <span>구매 인증</span>
              </div>
            )}

            <div className="market-actions">
              <button
                type="button"
                className={post.is_liked ? "active" : ""}
                onClick={() => handleToggleLike(post.post_id)}
              >
                <Icon name="heart" /> {post.likes_count}
              </button>
              <button
                type="button"
                onClick={() =>
                  setOpenCommentsId(openCommentsId === post.post_id ? null : post.post_id)
                }
              >
                <Icon name="comment" /> {post.comments.length}
              </button>
            </div>

            <p className="market-caption">
              <b>{post.title}</b>
              <br />
              {post.content}
            </p>

            {openCommentsId === post.post_id && (
              <div className="market-comments">
                {post.comments.map((item) => (
                  <p key={item.comment_id}>
                    <b>{item.author_nickname}</b>
                    {item.content}
                  </p>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddComment(post.post_id);
                  }}
                >
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="댓글을 남겨보세요"
                  />
                  <button type="submit">게시</button>
                </form>
              </div>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
