import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../api/client';

export interface UserInfo {
  user_id: number;
  email: string;
  nickname: string;
}

interface AuthContextType {
  user: UserInfo | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, nickname: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // 앱 시작 시 저장된 로그인 정보 복원 및 서버 토큰 유효성 확인
  useEffect(() => {
    const savedToken = localStorage.getItem('catchcatch_token');
    const savedUser = localStorage.getItem('catchcatch_user');
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser) as UserInfo);

        // 백엔드 /api/auth/me로 토큰 만료 여부 확인
        apiFetch<{ user: UserInfo }>('/auth/me')
          .then((res) => {
            setUser(res.user);
            localStorage.setItem('catchcatch_user', JSON.stringify(res.user));
          })
          .catch(() => {
            localStorage.removeItem('catchcatch_token');
            localStorage.removeItem('catchcatch_user');
            setToken(null);
            setUser(null);
          });
      } catch {
        localStorage.removeItem('catchcatch_token');
        localStorage.removeItem('catchcatch_user');
      }
    }
  }, []);

  // 회원가입
  const signup = async (email: string, password: string, nickname: string): Promise<void> => {
    await apiFetch('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, nickname }),
    });
  };

  // 로그인
  const login = async (email: string, password: string): Promise<void> => {
    const data = await apiFetch<{ token: string; user: UserInfo }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    localStorage.setItem('catchcatch_token', data.token);
    localStorage.setItem('catchcatch_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  // 로그아웃
  const logout = (): void => {
    localStorage.removeItem('catchcatch_token');
    localStorage.removeItem('catchcatch_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth는 AuthProvider 내부에서만 사용할 수 있습니다.');
  }
  return context;
};