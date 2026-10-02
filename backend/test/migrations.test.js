import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import pg from 'pg';
import { migrateDatabase } from '../src/db/migrate.js';

for (const legacy of [false, true]) {
  test(`Drizzle migrations: ${legacy ? 'legacy upgrade preserves data' : 'empty database initialization'}`, {
    skip: !process.env.TEST_DATABASE_URL,
  }, async () => {
    const admin = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
    // Only create/drop a uniquely named database owned by this test.
    const name = `hotel_migration_test_${randomUUID().replaceAll('-', '')}`;
    let pool;
    let created = false;
    try {
      await admin.query(`CREATE DATABASE "${name}"`);
      created = true;
      const url = new URL(process.env.TEST_DATABASE_URL);
      url.pathname = `/${name}`;
      pool = new pg.Pool({ connectionString: url.toString() });
      let before;
      if (legacy) {
        await pool.query(await readFile(new URL('./fixtures/legacy-schema.sql', import.meta.url), 'utf8'));
        const result = await pool.query(`INSERT INTO bookings
          (room_id, guest_name, check_in, check_out, rent, memo)
          VALUES ('2A', '保留客人', '2099-01-01', '2099-01-03', 120.50, '保留备注') RETURNING *`);
        before = result.rows[0];
      }
      await migrateDatabase(pool);
      const ledger = await pool.query('SELECT * FROM drizzle.__drizzle_migrations ORDER BY id');
      assert.equal(ledger.rows.length, 1);
      assert.equal((await pool.query('SELECT * FROM rooms')).rows.length, 10);
      if (legacy) {
        assert.deepEqual((await pool.query('SELECT * FROM bookings WHERE id=$1', [before.id])).rows[0], before);
      } else {
        await pool.query(`INSERT INTO bookings (room_id, guest_name, check_in, check_out)
          VALUES ('2A', '测试', '2099-01-01', '2099-01-03')`);
      }
      await assert.rejects(pool.query(`INSERT INTO bookings (room_id, guest_name, check_in, check_out)
        VALUES ('2A', '冲突', '2099-01-02', '2099-01-04')`), { code: '23P01' });
      await pool.query(`INSERT INTO bookings (room_id, guest_name, check_in, check_out)
        VALUES ('2A', '接续', '2099-01-03', '2099-01-04')`);
      // Concurrent reruns must not reapply baseline or duplicate migration records.
      await Promise.all([migrateDatabase(pool), migrateDatabase(pool)]);
      assert.deepEqual((await pool.query('SELECT * FROM drizzle.__drizzle_migrations ORDER BY id')).rows, ledger.rows);
      assert.equal((await pool.query('SELECT count(*)::int AS n FROM bookings')).rows[0].n, 2);
    } finally {
      if (pool) await pool.end();
      if (created) await admin.query(`DROP DATABASE "${name}"`);
      await admin.end();
    }
  });
}
