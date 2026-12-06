import { createContext, useContext, useState, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { api } from './api.ts';
import type { UserResponse } from './models.ts';
import { clearSession, findSessionUser, saveSession } from './session.ts';

interface Auth {
  user: UserResponse | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(findSessionUser);

  async function login(username: string, password: string): Promise<void> {
    const response = await api.login({ username, password });
    saveSession(response.token, response.user);
    setUser(response.user);
  }

  function logout(): void {
    clearSession();
    setUser(null);
  }

  return <AuthContext value={{ user, login, logout }}>{children}</AuthContext>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return auth;
}

/** Route wrapper: sends signed-out users to the login page and back here afterwards. */
export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
