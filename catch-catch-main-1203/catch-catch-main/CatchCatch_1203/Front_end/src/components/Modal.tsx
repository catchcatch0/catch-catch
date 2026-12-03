import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import { formatPrice } from "../types/product";
import type { Product } from "../types/product";

export default function Modal({
  type,
  initialAuthMode = "login",
  product,
  onClose,
  onAuthenticated,
  onSaveCatch,
}: {
  type: "login" | "catch";
  initialAuthMode?: "login" | "signup";
  product?: Product;
  onClose: () => void;
  onAuthenticated: () => void;
  onSaveCatch?: (product: Product, targetPrice: number) => Promise<void> | void;
}) {
  const { login, signup } = useAuth();
  const [done, setDone] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">(initialAuthMode);
  const [price, setPrice] = useState(
    product ? Math.max(1000, Math.floor((product.current_price * 0.9) / 1000) * 1000) : 0
  );

  // 로그인·회원가입 입력 상태
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setAuthMode(initialAuthMode);
    setErrorMsg("");
    setDone(false);
  }, [initialAuthMode, type]);

  useEffect(() => {
    if (product) {
      setPrice(Math.max(1000, Math.floor((product.current_price * 0.9) / 1000) * 1000));
    }
  }, [product]);

  const switchMode = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setErrorMsg("");
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      await login(email, password);
      onAuthenticated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "로그인에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (password !== passwordConfirm) {
      setErrorMsg("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      return;
    }
    setLoading(true);
    try {
      await signup(email, password, nickname);
      await login(email, password);
      onAuthenticated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "회원가입에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleCatchSubmit = async () => {
    if (!product) return;
    if (price <= 0 || price >= product.current_price) {
      setErrorMsg("목표가는 현재가보다 낮게 입력해주세요.");
      return;
    }
    setErrorMsg("");
    setLoading(true);
    try {
      // TODO(건웅): POST /api/catches API 연결 시 onSaveCatch 내부에서 서버 저장
      if (onSaveCatch) {
        await onSaveCatch(product, price);
      }
      setDone(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "목표가 설정에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="닫기">
          <Icon name="close" />
        </button>

        {type === "login" && authMode === "login" ? (
          <>
            <span className="modal-logo">CATCH<span>CATCH</span></span>
            <h2>로그인하고 목표가<br />알림을 받아보세요</h2>
            <p>찜하기, CATCH 목표가 알림, 장터 글쓰기는 로그인 후 이용할 수 있어요.</p>
            <div className="social-buttons">
              <button
                type="button"
                className="kakao"
                onClick={() => setErrorMsg("간편 로그인은 추후 오픈 예정입니다. 아래 이메일 로그인을 이용해 주세요.")}
              >
                K 카카오로 계속하기
              </button>
              <button
                type="button"
                className="naver"
                onClick={() => setErrorMsg("간편 로그인은 추후 오픈 예정입니다. 아래 이메일 로그인을 이용해 주세요.")}
              >
                N 네이버로 계속하기
              </button>
              <button
                type="button"
                className="google"
                onClick={() => setErrorMsg("간편 로그인은 추후 오픈 예정입니다. 아래 이메일 로그인을 이용해 주세요.")}
              >
                G Google로 계속하기
              </button>
            </div>
            <div className="divider"><span>또는 이메일로 로그인</span></div>
            <form className="login-form" onSubmit={handleLoginSubmit}>
              <input
                type="email"
                placeholder="이메일"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="비밀번호"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {errorMsg && <p style={{ color: "#e11d48", fontSize: "12px", margin: "2px 0 4px" }}>{errorMsg}</p>}
              <button type="submit" className="primary" disabled={loading}>
                {loading ? "로그인 중..." : "로그인"}
              </button>
            </form>
            <div className="modal-links">
              <button type="button" onClick={() => setErrorMsg("비밀번호 찾기는 추후 지원 예정입니다.")}>
                비밀번호 찾기
              </button>
              <i />
              <button type="button" onClick={() => switchMode("signup")}>회원가입</button>
            </div>
          </>
        ) : type === "login" ? (
          <>
            <span className="modal-logo">CATCH<span>CATCH</span></span>
            <h2>회원가입하고<br />최저가 알림을 시작하세요</h2>
            <p>이메일만으로 간편하게 가입하고 가격 추적을 시작할 수 있어요.</p>
            <form className="login-form signup-form" onSubmit={handleSignupSubmit}>
              <input
                type="text"
                placeholder="닉네임"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
              />
              <input
                type="email"
                placeholder="이메일"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="비밀번호 (8자 이상)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="비밀번호 확인"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                required
              />
              {errorMsg && <p style={{ color: "#e11d48", fontSize: "12px", margin: "2px 0 4px" }}>{errorMsg}</p>}
              <button type="submit" className="primary" disabled={loading}>
                {loading ? "가입 처리 중..." : "회원가입"}
              </button>
            </form>
            <div className="modal-links">
              <span>이미 계정이 있나요?</span>
              <button type="button" onClick={() => switchMode("login")}>로그인</button>
            </div>
          </>
        ) : done ? (
          <div className="success-state">
            <span><Icon name="check" size={34} /></span>
            <h2>CATCH 설정 완료!</h2>
            <p>
              <b>{product?.title}</b>
              <br />
              목표가 {formatPrice(price)} 이하가 되면 바로 알려드릴게요.
            </p>
            <button type="button" className="primary" onClick={onClose}>확인</button>
          </div>
        ) : (
          <>
            <span className="modal-kicker">CATCH TARGET PRICE</span>
            <h2>얼마 이하가 되면<br />알려드릴까요?</h2>
            <p>원하는 목표 가격을 정해두면 가격 하락 시 알림을 보내드려요.</p>
            <div className="catch-product">
              <img src={product?.image_url} alt="" />
              <div>
                <span>{product?.mall_name}</span>
                <strong>{product?.title}</strong>
                <b>현재 {product && formatPrice(product.current_price)}</b>
              </div>
            </div>
            <label className="price-input">
              <span>목표 가격</span>
              <div>
                <input
                  value={price.toLocaleString()}
                  onChange={(e) => setPrice(Number(e.target.value.replace(/[^0-9]/g, "")))}
                />
                <b>원 이하</b>
              </div>
              <small>
                현재가보다{" "}
                {product && product.current_price > 0
                  ? Math.max(0, Math.round((1 - price / product.current_price) * 100))
                  : 0}
                % 낮은 가격이에요
              </small>
            </label>
            {errorMsg && <p style={{ color: "#e11d48", fontSize: "12px", margin: "4px 0" }}>{errorMsg}</p>}
            <button
              type="button"
              className="primary modal-submit"
              disabled={loading}
              onClick={handleCatchSubmit}
            >
              {loading ? "저장 중..." : "이 조건으로 CATCH 하기"}
            </button>
          </>
        )}
      </section>
    </div>
  );
}
