import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthProvider.jsx';

export default function RequireAuth() {
  const { user, loading, error, refresh, logout } = useAuth();
  const location = useLocation();
  const lastPath = useRef(location.pathname);
  useEffect(() => {
    if (lastPath.current !== location.pathname) {
      lastPath.current = location.pathname;
      refresh();
    }
  }, [location.pathname, refresh]);
  const [busy, setBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  if (loading) return <main className="app-shell">正在检查登录状态…</main>;
  if (error) return <main className="app-shell" role="alert"><p>{error}</p><button onClick={refresh}>重试</button></main>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  async function handleLogout() {
    setBusy(true);
    setLogoutError('');
    try { await logout(); }
    catch { setLogoutError('退出失败，请重试。'); }
    finally { setBusy(false); }
  }
  return <>
    <div className="auth-bar">
      <span>管理员：{user.username}</span>
      <button className="secondary-button" disabled={busy} onClick={handleLogout}>{busy ? '正在退出…' : '退出登录'}</button>
      {logoutError && <span role="alert">{logoutError}</span>}
    </div>
    <Outlet />
  </>;
}
