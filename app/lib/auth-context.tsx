'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import type { User } from './db';
import * as authService from './auth-service';

interface AuthState {
  user: Omit<User, 'passwordHash'> | null;
  loading: boolean;
  isOnline: boolean;
}

interface AuthContextValue extends AuthState {
  login: (username: string, password: string) => Promise<authService.AuthResult>;
  register: (username: string, password: string) => Promise<authService.AuthResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  });

  // Restore session on mount
  useEffect(() => {
    authService.getActiveSession().then((result) => {
      setState((prev) => ({
        ...prev,
        user: result?.user ?? null,
        loading: false,
      }));
    });
  }, []);

  // Track online/offline status
  useEffect(() => {
    const handleOnline = () => setState((prev) => ({ ...prev, isOnline: true }));
    const handleOffline = () => setState((prev) => ({ ...prev, isOnline: false }));

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const result = await authService.login(username, password);
    if (result.success && result.user) {
      setState((prev) => ({ ...prev, user: result.user! }));
    }
    return result;
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    const result = await authService.register(username, password);
    if (result.success && result.user) {
      // Auto-login after registration
      await authService.login(username, password);
      setState((prev) => ({ ...prev, user: result.user! }));
    }
    return result;
  }, []);

  const logout = useCallback(async () => {
    if (state.user) {
      await authService.logout(state.user.id);
    }
    setState((prev) => ({ ...prev, user: null }));
  }, [state.user]);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
