import { useState } from 'react';
import { Link } from 'react-router';
import { fetchAllBookings } from '../api.js';

function HomePage() {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  async function handleExport() {
    setExporting(true);
    setExportError('');

    try {
      const [{ exportBookings }, bookings] = await Promise.all([
        import('../exportBookings.js'),
        fetchAllBookings(),
      ]);
      exportBookings(bookings);
    } catch {
      setExportError('导出失败，请重试。');
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">家庭旅馆 · 本机管理系统</p>
          <h1>房态查询</h1>
          <p className="subtitle">
            请选择接下来要进行的操作
          </p>

          <nav className="home-actions">
            <Link className="primary-link" to="/select-date">
              选择要查看的一周
            </Link>

            <Link
              className="secondary-link"
              to="/availability"
            >
              查看今天房态
            </Link>

            <Link
              className="secondary-link"
              to="/availability/details"
            >
              订房
            </Link>

            <button
              className="secondary-link"
              type="button"
              disabled={exporting}
              onClick={handleExport}
            >
              {exporting ? '正在导出…' : '导出全部预订 XLS'}
            </button>
          </nav>
          {exportError && <p className="form-error" role="alert">{exportError}</p>}
        </div>
      </header>
    </main>
  );
}

export default HomePage;
