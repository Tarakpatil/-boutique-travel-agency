import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '@/shared/api/http';
import { clearSession, setAccessToken, subscribeToLogout, subscribeToToken } from '@/shared/api/session';
import type { TokenResponse, UserResponse } from '@/shared/api/types';

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  gstin: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  stateCode: string;
  postalCode: string;
}

type AuthStatus = 'loading' | 'authenticated' | 'guest';

interface AuthContextValue {
  user: UserResponse | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<UserResponse>;
  register: (payload: RegisterPayload) => Promise<UserResponse>;
  logout: () => Promise<void>;
  refresh: () => Promise<UserResponse | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function applyToken(token: TokenResponse): UserResponse {
  setAccessToken(token.accessToken);
  return { ...token.user, name: token.user.fullName };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  useEffect(() => {
    const unsubscribeToken = subscribeToToken((token) => {
      if (!token) setUser(null);
    });
    const unsubscribeLogout = subscribeToLogout(() => setStatus('guest'));
    const onExpired = () => {
      setUser(null);
      setStatus('guest');
    };
    window.addEventListener('wt:session-expired', onExpired);
    return () => {
      unsubscribeToken();
      unsubscribeLogout();
      window.removeEventListener('wt:session-expired', onExpired);
    };
  }, []);

  const refresh = useCallback(async (): Promise<UserResponse | null> => {
    try {
      const token = await api.post<TokenResponse>('/auth/refresh');
      const restored = applyToken(token.data);
      setUser(restored);
      setStatus('authenticated');
      return restored;
    } catch {
      setUser(null);
      setStatus('guest');
      return null;
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.post<TokenResponse>('/auth/login', { email, password });
    const authenticated = applyToken(response.data);
    setUser(authenticated);
    setStatus('authenticated');
    return authenticated;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await api.post<TokenResponse>('/auth/register', payload);
    const registered = applyToken(response.data);
    setUser(registered);
    setStatus('authenticated');
    return registered;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Local logout must succeed even when the network call fails.
    } finally {
      setUser(null);
      setStatus('guest');
      clearSession();
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, register, logout, refresh }),
    [user, status, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
