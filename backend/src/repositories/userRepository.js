import { eq } from 'drizzle-orm';
import { users } from '../db/schema.js';

export async function findByUsername(username) {
  // 仅在真正查询用户时加载连接，使无数据库的其他模块测试仍可运行。
  const { db } = await import('../db/index.js');
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  return user ?? null;
}

export async function findById(id) {
  const { db } = await import('../db/index.js');
  const [user] = await db.select({ id: users.id, username: users.username, isActive: users.isActive })
    .from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}
