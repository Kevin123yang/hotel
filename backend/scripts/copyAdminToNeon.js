import 'dotenv/config';
import pg from 'pg';

const username = process.argv[2] || 'admin';
let source;
let target;

try {
  if (process.argv.length > 3 || !/^[A-Za-z0-9_.-]{3,64}$/.test(username)) {
    throw new Error('用法：npm run user:copy-to-neon -- admin');
  }
  if (!process.env.DATABASE_URL || !process.env.NEON_DATABASE_URL) {
    throw new Error('请在 backend/.env 中配置本地 DATABASE_URL 和目标 NEON_DATABASE_URL。');
  }
  const sourceUrl = new URL(process.env.DATABASE_URL);
  const targetUrl = new URL(process.env.NEON_DATABASE_URL);
  if (!['postgres:', 'postgresql:'].includes(targetUrl.protocol) ||
      !targetUrl.hostname.endsWith('.neon.tech')) {
    throw new Error('NEON_DATABASE_URL 必须指向 Neon PostgreSQL 数据库。');
  }
  if (sourceUrl.hostname === targetUrl.hostname && sourceUrl.pathname === targetUrl.pathname) {
    throw new Error('源数据库和目标数据库不能相同。');
  }
  source = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
  target = new pg.Pool({ connectionString: process.env.NEON_DATABASE_URL, connectionTimeoutMillis: 10000 });
  const { rows: [user] } = await source.query(
    'SELECT username, password_hash, is_active FROM users WHERE username = $1', [username],
  );
  if (!user) throw new Error('本地数据库中找不到该账号。');
  if (!user.is_active) throw new Error('本地账号已停用，请先确认账号状态。');
  if (!/^scrypt\$131072\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(user.password_hash)) {
    throw new Error('本地账号的密码格式与当前登录接口不兼容。');
  }
  const result = await target.query(
    `INSERT INTO users (username, password_hash, is_active)
     VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING RETURNING id`,
    [user.username, user.password_hash, user.is_active],
  );
  if (!result.rowCount) throw new Error('Neon 已存在同名账号，未覆盖账号或密码。');
  console.log(`账号 ${username} 已复制到 Neon，可以使用原密码登录连接此数据库的后端。`);
} catch (error) {
  // 数据库错误可能带有 SQL 参数，不输出连接字符串或密码哈希。
  console.error(error.code === '42P01'
    ? '用户表不存在，请先对 Neon 执行数据库迁移。'
    : error.code ? '复制失败，请检查数据库连接、表结构和权限。' : error.message);
  process.exitCode = 1;
} finally {
  await Promise.all([source?.end(), target?.end()]);
}
