import { Link } from 'react-router';

function HomePage() {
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
              选择起始日期
            </Link>

            <Link
              className="secondary-link"
              to="/availability"
            >
              查看今天起 7 日房态
            </Link>
          </nav>
        </div>
      </header>
    </main>
  );
}

export default HomePage;
