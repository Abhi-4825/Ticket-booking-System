import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCurrentUser, loginUser } from '../api/auth';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  TOKEN_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
} from '../api/client';
import type { LoginRequest, UserProfile } from '../types/auth';

interface AuthContextValue {
  token: string | null;
  user: UserProfile | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  signIn: (credentials: LoginRequest) => Promise<UserProfile>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(() => Boolean(getStoredToken()));

  useEffect(() => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setIsInitializing(false);
      return;
    }

    let cancelled = false;
    getCurrentUser(existingToken)
      .then((profile) => {
        if (!cancelled) {
          setUser(profile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredToken();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (credentials: LoginRequest): Promise<UserProfile> => {
    const tokenResponse = await loginUser(credentials);
    setStoredToken(tokenResponse.access_token);
    setToken(tokenResponse.access_token);

    try {
      const profile = await getCurrentUser(tokenResponse.access_token);
      setUser(profile);
      return profile;
    } catch (error) {
      clearStoredToken();
      setToken(null);
      setUser(null);
      throw error;
    }
  }, []);

  const signOut = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      clearStoredToken();
      setToken(null);
      setUser(null);
    }

    function handleStorageChange(event: StorageEvent) {
      if (event.key === TOKEN_STORAGE_KEY && !event.newValue) {
        setToken(null);
        setUser(null);
      }
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      isInitializing,
      signIn,
      signOut,
    }),
    [token, user, isInitializing, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
