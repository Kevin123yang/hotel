import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getCurrentUser, loginAdmin, logoutAdmin } from '../api.js';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const revision = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++revision.current;
    setLoading(true);
    setError('');
    try {
      const result = await getCurrentUser();
      if (current === revision.current) { setUser(result.user); setExpiresAt(result.expiresAt); }
    } catch (error) {
      if (current === revision.current) {
        setUser(null);
        if (error.status !== 401) setError('无法连接登录服务，请重试。');
      }
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const expire = () => { setUser(null); };
    const check = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('auth:expired', expire);
    window.addEventListener('focus', check);
    refresh();
    return () => {
      ++revision.current;
      window.removeEventListener('auth:expired', expire);
      window.removeEventListener('focus', check);
    };
  }, [refresh]);
  useEffect(() => {
    if (!user || !expiresAt) return;
    const timer = setTimeout(() => {
      ++revision.current;
      setUser(null);
      setLoading(false);
    }, Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [user, expiresAt]);
  async function login(username, password) {
    const result = await loginAdmin(username, password);
    ++revision.current;
    setError('');
    setLoading(false);
    setUser(result.user);
    setExpiresAt(result.expiresAt);
  }
  async function logout() {
    await logoutAdmin();
    ++revision.current;
    setLoading(false);
    setError('');
    setUser(null);
  }
  return <AuthContext.Provider value={{ user, loading, error, refresh, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
