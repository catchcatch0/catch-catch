// 담당: 동현 | PRD 8.7 장터 (F-14, F-15, 여유)
import { FormEvent, useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../api/client";
import Icon from "../components/Icon";
import { formatRelativeTime } from "../types/product";
import type { MarketPost } from "../types/product";

export default function Board({
  onSelectPost,
  onRequireLogin,
}: {
  onSelectPost: (postId: number) => void;
  onRequireLogin: () => void;
}) {
  const { user } = useAuth();
  const [posts, setPosts] = useState<MarketPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [composerOpen, setComposerOpen] = useState(false);
  const [openCommentsId, setOpenCommentsId] = useState<number | null>(null);
  const [commentText, setCommentText] = useState("");

  // 글 작성 폼 상태
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ posts: MarketPost[] }>("/posts");
      setPosts(data.posts || []);
    } catch (err) {
      console.error("장터 게시글 로드 실패:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleOpenComposer = () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    setComposerOpen((prev) => !prev);
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!title.trim() || !content.trim() || submitting) return;

    setSubmitting(true);
    try {
      await apiFetch("/posts", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          image_url: imageUrl.trim() || null,
        }),
      });
      setTitle("");
      setContent("");
      setImageUrl("");
      setComposerOpen(false);
      await fetchPosts();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "게시글 등록에 실패했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (postId: number) => {
    if (!window.confirm("정말 이 게시글을 삭제하시겠습니까?")) return;
    try {
      await apiFetch(`/posts/${postId}`, { method: "DELETE" });
      setPosts((prev) => prev.filter((p) => p.post_id !== postId));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "게시글 삭제에 실패했습니다.");
    }
  };

  const handleToggleLike = async (postId: number) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    try {
      const res = await apiFetch<{ is_liked: boolean; likes_count: number }>(
        `/posts/${postId}/like`,
        { method: "POST" }
      );
      setPosts((prev) =>
        prev.map((post) =>
          post.post_id === postId
            ? { ...post, is_liked: res.is_liked, likes_count: res.likes_count }
            : post
        )
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "좋아요 처리에 실패했습니다.");
    }
  };

  const handleAddComment = async (postId: number) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    const body = commentText.trim();
    if (!body) return;

    try {
      const res = await apiFetch<{
        comment: {
          comment_id: number;
          author_nickname: string;
          content: string;
          created_at: string;
        };
      }>(`/posts/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: body }),
      });

      setPosts((prev) =>
        prev.map((post) =>
          post.post_id === postId
            ? { ...post, comments: [...post.comments, res.comment] }
            : post
        )
      );
      setCommentText("");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "댓글 등록에 실패했습니다.");
    }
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
          <button type="submit" className="primary" disabled={submitting}>
            {submitting ? "등록 중..." : "피드에 올리기"}
          </button>
        </form>
      )}

      <section className="container market-feed">
        {loading ? (
          <div className="empty">
            <p>장터 피드를 불러오는 중입니다...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="empty">
            <Icon name="comment" size={38} />
            <h2>아직 등록된 게시글이 없어요</h2>
            <p>첫 번째 구매 인증샷을 올려보세요!</p>
          </div>
        ) : (
          posts.map((post) => (
            <article className="market-post" key={post.post_id}>
              <header>
                <span className="market-avatar">{post.author_nickname.slice(0, 1)}</span>
                <div>
                  <b>{post.author_nickname}</b>
                  <small>{formatRelativeTime(post.created_at)} · 구매 인증</small>
                </div>
                <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
                  {user && user.user_id === post.user_id && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.post_id)}
                      style={{ color: "#e11d48" }}
                    >
                      삭제
                    </button>
                  )}
                  <button type="button" onClick={() => onSelectPost(post.post_id)}>
                    상세보기
                  </button>
                </div>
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
          ))
        )}
      </section>
    </main>
  );
}