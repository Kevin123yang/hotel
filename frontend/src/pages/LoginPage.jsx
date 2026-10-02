import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider.jsx';

function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  const [busy, setBusy] = useState(false);
  const { user, loading, error, refresh, login } = useAuth();
  const location = useLocation();
  const from = location.state?.from;
  const destination = typeof from === 'string' && from.startsWith('/') &&
    !from.startsWith('//') && from !== '/login' ? from : '/';

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    setMessage('');
    setBusy(true);
    try { await login(values.get('username'), values.get('password')); }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  if (loading) return <main className="app-shell">正在检查登录状态…</main>;
  if (user) return <Navigate to={destination} replace />;

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="login-title">
        <p className="eyebrow">家庭旅馆 · 管理后台</p>
        <h1 id="login-title">管理员登录</h1>
        <p className="subtitle">登录后管理房态与预订。</p>

        {error && <div role="alert"><p>{error}</p><button type="button" onClick={refresh}>重试连接</button></div>}
        <form className="booking-form login-form" onSubmit={handleSubmit}>
          <label htmlFor="username">
            <span>账号</span>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="请输入管理员账号"
              required
            />
          </label>

          <label htmlFor="password">
            <span>密码</span>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="请输入密码"
              required
            />
          </label>
          <button
            className="text-button login-password-toggle"
            type="button"
            aria-controls="password"
            aria-pressed={showPassword}
            onClick={() => setShowPassword((current) => !current)}
          >
            {showPassword ? '隐藏密码' : '显示密码'}
          </button>

          {message && <p className="form-error" role="alert">{message}</p>}

          <button className="primary-button login-submit" type="submit" disabled={busy}>
            {busy ? '正在登录…' : '登录'}
          </button>
        </form>
        <p className="login-help">仅供旅馆管理人员使用。如需帮助，请联系系统管理员。</p>
      </section>
    </main>
  );
}

export default LoginPage;
