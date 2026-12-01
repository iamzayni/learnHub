import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  changePassword as changePasswordRequest,
  getMe,
  login as loginRequest,
  register as registerRequest,
  updateProfile as updateProfileRequest,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('learnhub_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('learnhub_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('learnhub_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('learnhub_token');
    localStorage.removeItem('learnhub_user');
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('learnhub_token', nextToken);
    localStorage.setItem('learnhub_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    let active = true;
    async function verifySession() {
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await getMe();
        if (active && res.data?.user) {
          localStorage.setItem('learnhub_user', JSON.stringify(res.data.user));
          setUser(res.data.user);
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    }
    verifySession();

    const handleUnauthorized = () => clearSession();
    window.addEventListener('learnhub:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('learnhub:unauthorized', handleUnauthorized);
    };
  }, [token, clearSession]);

  const login = async (credentials) => {
    const res = await loginRequest(credentials);
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const register = async (payload) => {
    const res = await registerRequest(payload);
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const logout = () => {
    clearSession();
  };

  const updateProfile = async (payload) => {
    const res = await updateProfileRequest(payload);
    if (res.data?.user) {
      localStorage.setItem('learnhub_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
    }
    return res.data;
  };

  const changePassword = async (payload) => {
    const res = await changePasswordRequest(payload);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
