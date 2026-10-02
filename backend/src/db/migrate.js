import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

export const migrationsFolder = fileURLToPath(new URL('../../drizzle/', import.meta.url));

export async function migrateDatabase(pool) {
  const client = await pool.connect();
  try {
    // Serialize deployment migrations on one connection, including ledger setup.
    await client.query('SELECT pg_advisory_lock(714206031)');
    await migrate(drizzle({ client }), { migrationsFolder });
  } finally {
    try {
      await client.query('SELECT pg_advisory_unlock(714206031)');
    } finally {
      client.release();
    }
  }
}
