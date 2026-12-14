import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

export interface AuthUser {
  id: string;
  _id?: string;
  fullName: string;
  email: string;
  role: 'STUDENT' | 'ADMIN';
  avatarUrl?: string;
  preferredLanguage?: 'uz' | 'ru' | 'en';
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (fullName: string, email: string, password: string) => Promise<AuthUser>;
  loginWithTokens: (accessToken: string, refreshToken: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = async (): Promise<AuthUser | null> => {
    const token = localStorage.getItem('skillmap-access-token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/users/me');
      const u: AuthUser = { ...res.data, id: res.data._id || res.data.id };
      setUser(u);
      return u;
    } catch {
      localStorage.removeItem('skillmap-access-token');
      localStorage.removeItem('skillmap-refresh-token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('skillmap-access-token', res.data.accessToken);
    localStorage.setItem('skillmap-refresh-token', res.data.refreshToken);
    const u: AuthUser = { ...res.data.user, id: res.data.user.id || res.data.user._id };
    setUser(u);
    return u;
  };

  const register = async (fullName: string, email: string, password: string) => {
    const res = await api.post('/auth/register', { fullName, email, password });
    localStorage.setItem('skillmap-access-token', res.data.accessToken);
    localStorage.setItem('skillmap-refresh-token', res.data.refreshToken);
    const u: AuthUser = { ...res.data.user, id: res.data.user.id || res.data.user._id };
    setUser(u);
    return u;
  };

  const loginWithTokens = async (accessToken: string, refreshToken: string) => {
    localStorage.setItem('skillmap-access-token', accessToken);
    localStorage.setItem('skillmap-refresh-token', refreshToken);
    const u = await fetchMe();
    if (!u) throw new Error('Failed to load user');
    return u;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('skillmap-access-token');
    localStorage.removeItem('skillmap-refresh-token');
    setUser(null);
  };

  const refreshUser = async () => {
    await fetchMe();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithTokens, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
