import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { eq } from 'drizzle-orm';
import { users } from '../src/db/schema.js';

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY || process.argv.length > 2) {
    console.error('请在交互式终端执行 npm run user:delete-admin，不要传入参数或使用管道。');
    process.exitCode = 1;
    return;
  }
  if (!process.env.DATABASE_URL) {
    console.error('缺少 DATABASE_URL，请先配置 backend/.env。');
    process.exitCode = 1;
    return;
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
  const controller = new AbortController();
  rl.on('SIGINT', () => rl.close());
  rl.on('close', () => controller.abort());
  let pool;

  try {
    const username = (await rl.question('请输入要删除的管理员账号：', {
      signal: controller.signal,
    })).trim();
    if (!username) {
      console.log('账号不能为空，未删除任何账号。');
      return;
    }

    ({ pool } = await import('../src/db/pool.js'));
    const { db } = await import('../src/db/index.js');
    // 只读取确认身份需要的字段，不读取或输出密码哈希。
    const [user] = await db.select({ id: users.id, username: users.username })
      .from(users).where(eq(users.username, username)).limit(1);
    if (!user) {
      console.log('该账号不存在，未删除任何账号。');
      return;
    }

    console.log(`即将永久删除账号「${user.username}」。如需保留账号，请按 Ctrl+C 取消。`);
    const confirmation = await rl.question('请再次输入完整账号以确认删除：', {
      signal: controller.signal,
    });
    if (confirmation !== user.username) {
      console.log('确认不一致，已取消删除。');
      return;
    }

    // 使用查到的唯一 ID，避免误删其他账号或后来创建的同名账号。
    const deleted = await db.delete(users).where(eq(users.id, user.id))
      .returning({ id: users.id });
    console.log(deleted.length ? '管理员账号已删除。' : '该账号已不存在，未删除其他账号。');
  } catch (error) {
    if (controller.signal.aborted) {
      console.log('\n已取消删除。');
    } else {
      const code = error.cause?.code ?? error.code;
      // 不输出包含数据库参数或连接信息的原始错误。
      console.error(code === '42P01'
        ? '用户表不存在，请先执行 npm run db:migrate。'
        : '删除失败，请检查数据库连接、表结构和权限。');
      process.exitCode = 1;
    }
  } finally {
    rl.close();
    if (pool) await pool.end();
  }
}

await main();
