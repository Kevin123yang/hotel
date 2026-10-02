import 'dotenv/config';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { hashPassword } from '../src/utils/password.js';

// 密码输入时丢弃 readline 的回显；不打印密码，也不接受命令行密码参数。
function ask(label, hidden = false) {
  return new Promise((resolve, reject) => {
    const output = new Writable({
      write(chunk, encoding, callback) {
        if (!hidden) process.stdout.write(chunk, encoding);
        callback();
      },
    });
    const rl = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
    let answered = false;
    rl.on('SIGINT', () => rl.close());
    rl.on('close', () => {
      output.end();
      if (!answered) reject(new Error('已取消，未创建账号。'));
    });
    // 普通提示由 readline 管理，避免编辑输入时重绘覆盖提示。
    // 密码模式的输出已静音，因此只有提示需要直接写到终端。
    if (hidden) process.stdout.write(label);
    rl.question(hidden ? '' : label, (answer) => {
      answered = true;
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer);
    });
  });
}

let pool;
try {
  if (!process.stdin.isTTY || !process.stdout.isTTY || process.argv.length > 2) {
    throw new Error('请在交互式终端执行 npm run user:create-admin，不要传入密码参数或使用管道。');
  }
  if (!process.env.DATABASE_URL) throw new Error('缺少 DATABASE_URL，请先配置 backend/.env。');

  const username = (await ask('请输入管理员账号：')).trim();
  if (!/^[A-Za-z0-9_.-]{3,64}$/.test(username)) {
    throw new Error('账号应为 3–64 位英文字母、数字、下划线、点或短横线。');
  }
  const password = await ask('请输入密码（至少 10 个字符，最多 72 个 UTF-8 字节，输入不显示）：', true);
  if ([...password].length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('密码必须至少 10 个字符，且不能超过 72 个 UTF-8 字节。');
  }
  const confirmation = await ask('请再次输入密码：', true);
  if (password !== confirmation) throw new Error('两次密码不一致，未创建账号。');

  const passwordHash = await hashPassword(password);
  // 完成输入和校验后才连接数据库，不自动迁移，也不覆盖已有账号。
  const database = await import('../src/db/index.js');
  ({ pool } = await import('../src/db/pool.js'));
  const { users } = await import('../src/db/schema.js');
  const created = await database.db.insert(users)
    .values({ username, passwordHash, isActive: true })
    .onConflictDoNothing({ target: users.username })
    .returning({ id: users.id });
  if (!created.length) throw new Error('该账号已存在，未修改原账号或密码。');
  console.log('管理员账号创建成功，可以使用该账号登录。');
} catch (error) {
  // Drizzle 错误可能包含 SQL 参数（包括哈希），因此不输出原始数据库错误。
  if (pool) {
    const code = error.cause?.code ?? error.code;
    console.error(code === '42P01'
      ? '用户表不存在，请先执行 npm run db:migrate。'
      : error.message === '该账号已存在，未修改原账号或密码。'
        ? error.message
        : '创建失败，请检查数据库连接、表结构和权限。');
  } else {
    console.error(error.code ? '创建失败，请检查环境配置。' : error.message);
  }
  process.exitCode = 1;
} finally {
  if (pool) await pool.end();
}
