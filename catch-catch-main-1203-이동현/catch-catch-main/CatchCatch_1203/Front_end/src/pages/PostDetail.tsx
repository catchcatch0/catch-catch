// 담당: 동현 | PRD 8.7 장터 (F-14)
import { FormEvent, useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../api/client";
import Icon from "../components/Icon";
import { formatRelativeTime } from "../types/product";

interface DetailComment {
  comment_id: number;
  post_id: number;
  user_id: number;
  author_nickname: string;
  content: string;
  created_at: string;
}

interface DetailPost {
  post_id: number;
  user_id: number;
  author_nickname: string;
  title: string;
  content: string;
  image_url: string | null;
  likes_count: number;
  is_liked?: boolean;
  comments: DetailComment[];
  created_at: string;
}

export default function PostDetail({
  postId,
  onBack,
}: {
  postId: number | null;
  onBack: () => void;
}) {
  const { user } = useAuth();
  const [post, setPost] = useState<DetailPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  // 수정 모드
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");

  // 댓글 작성
  const [commentInput, setCommentInput] = useState("");

  const fetchDetail = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    try {
      const data = await apiFetch<{ post: DetailPost }>(`/posts/${postId}`);
      setPost(data.post);
      setEditTitle(data.post.title);
      setEditContent(data.post.content);
      setEditImageUrl(data.post.image_url || "");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "게시글을 불러오지 못했습니다.");
      onBack();
    } finally {
      setLoading(false);
    }
  }, [postId, onBack]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  useEffect(() => {
    const closeMenu = () => setMenuOpen(false);
    if (menuOpen) {
      window.addEventListener("click", closeMenu);
    }
    return () => window.removeEventListener("click", closeMenu);
  }, [menuOpen]);

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!post || !editTitle.trim() || !editContent.trim()) return;
    try {
      await apiFetch(`/posts/${post.post_id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: editTitle.trim(),
          content: editContent.trim(),
          image_url: editImageUrl.trim() || null,
        }),
      });
      setIsEditing(false);
      await fetchDetail();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "게시글 수정에 실패했습니다.");
    }
  };

  const handleDeletePost = async () => {
    setMenuOpen(false);
    if (!post || !window.confirm("이 게시글을 삭제하시겠습니까?")) return;
    try {
      await apiFetch(`/posts/${post.post_id}`, { method: "DELETE" });
      alert("게시글이 삭제되었습니다.");
      onBack();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "게시글 삭제에 실패했습니다.");
    }
  };

  const handleToggleLike = async () => {
    if (!post) return;
    if (!user) {
      alert("로그인 후 좋아요를 누를 수 있습니다.");
      return;
    }
    try {
      const res = await apiFetch<{ is_liked: boolean; likes_count: number }>(
        `/posts/${post.post_id}/like`,
        { method: "POST" }
      );
      setPost((prev) =>
        prev ? { ...prev, is_liked: res.is_liked, likes_count: res.likes_count } : prev
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "좋아요 처리에 실패했습니다.");
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!post) return;
    if (!user) {
      alert("로그인 후 댓글을 작성할 수 있습니다.");
      return;
    }
    if (!commentInput.trim()) return;

    try {
      await apiFetch(`/posts/${post.post_id}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: commentInput.trim() }),
      });
      setCommentInput("");
      await fetchDetail();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "댓글 등록에 실패했습니다.");
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!window.confirm("댓글을 삭제하시겠습니까?")) return;
    try {
      await apiFetch(`/comments/${commentId}`, { method: "DELETE" });
      setPost((prev) =>
        prev
          ? { ...prev, comments: prev.comments.filter((c) => c.comment_id !== commentId) }
          : prev
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "댓글 삭제에 실패했습니다.");
    }
  };

  if (loading || !post) {
    return (
      <main className="container simple-page">
        <div className="empty">
          <p>게시글을 불러오는 중입니다...</p>
        </div>
      </main>
    );
  }

  const isAuthor = user && user.user_id === post.user_id;

  return (
    <main className="market-page">
      <div className="container market-feed">
        <div className="breadcrumb" style={{ marginBottom: 16 }}>
          <button
            type="button"
            onClick={onBack}
            style={{ background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
          >
            ← 장터 목록으로
          </button>
        </div>

        <article className="market-post">
          <header>
            <span className="market-avatar">{post.author_nickname.slice(0, 1)}</span>
            <div>
              <b>{post.author_nickname}</b>
              <small>{formatRelativeTime(post.created_at)} · 구매 인증</small>
            </div>

            {isAuthor && !isEditing && (
              <div
                style={{ position: "relative", marginLeft: "auto" }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  aria-label="게시글 메뉴"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: 18,
                    fontWeight: 700,
                    letterSpacing: 2,
                    color: "#64748b",
                    padding: "4px 8px",
                    borderRadius: 8,
                    cursor: "pointer",
                  }}
                >
                  •••
                </button>

                {menuOpen && (
                  <div
                    style={{
                      position: "absolute",
                      top: "100%",
                      right: 0,
                      marginTop: 4,
                      minWidth: 100,
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: 10,
                      boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
                      overflow: "hidden",
                      zIndex: 30,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setIsEditing(true);
                      }}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        textAlign: "left",
                        background: "none",
                        border: "none",
                        borderBottom: "1px solid #f1f5f9",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#0f172a",
                        cursor: "pointer",
                      }}
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      onClick={handleDeletePost}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        textAlign: "left",
                        background: "none",
                        border: "none",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#e11d48",
                        cursor: "pointer",
                      }}
                    >
                      삭제
                    </button>
                  </div>
                )}
              </div>
            )}
          </header>

          {isEditing ? (
            <form className="market-composer" onSubmit={handleUpdate} style={{ margin: "16px 0" }}>
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                maxLength={100}
                required
              />
              <input
                value={editImageUrl}
                onChange={(e) => setEditImageUrl(e.target.value)}
                placeholder="이미지 URL (선택)"
              />
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                required
              />
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <button type="button" onClick={() => setIsEditing(false)}>
                  취소
                </button>
                <button type="submit" className="primary">
                  수정 완료
                </button>
              </div>
            </form>
          ) : (
            <>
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
                  onClick={handleToggleLike}
                >
                  <Icon name="heart" /> {post.likes_count}
                </button>
                <button type="button">
                  <Icon name="comment" /> {post.comments.length}
                </button>
              </div>

              <p className="market-caption" style={{ whiteSpace: "pre-wrap" }}>
                <b style={{ fontSize: 18 }}>{post.title}</b>
                <br />
                <br />
                {post.content}
              </p>
            </>
          )}

          <div className="market-comments">
            {post.comments.map((item) => (
              <p
                key={item.comment_id}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <span>
                  <b>{item.author_nickname}</b> {item.content}
                </span>
                {user && user.user_id === item.user_id && (
                  <button
                    type="button"
                    onClick={() => handleDeleteComment(item.comment_id)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#e11d48",
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    삭제
                  </button>
                )}
              </p>
            ))}

            <form onSubmit={handleAddComment}>
              <input
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder={user ? "댓글을 남겨보세요" : "로그인 후 댓글을 작성할 수 있습니다"}
              />
              <button type="submit">게시</button>
            </form>
          </div>
        </article>
      </div>
    </main>
  );
}