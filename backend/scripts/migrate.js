import { pool } from '../src/db/pool.js';
import { migrateDatabase } from '../src/db/migrate.js';

try {
  await migrateDatabase(pool);
  console.log('Drizzle 数据库迁移完成。');
} finally {
  await pool.end();
}
