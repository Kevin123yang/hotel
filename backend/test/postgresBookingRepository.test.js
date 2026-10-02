import assert from 'node:assert/strict';
import { migrateDatabase } from '../src/db/migrate.js';
import { test } from 'node:test';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import { createPostgresBookingRepository } from '../src/repositories/postgresBookingRepository.js';
import { testApp as createApp, authCookie } from './helpers/auth.js';

// Explicit opt-in: this initializes tables and inserts bookings. Use a disposable DB.
test('Drizzle repository preserves PostgreSQL booking behavior', {
  skip: !process.env.TEST_DATABASE_URL,
}, async () => {
  const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
  await migrateDatabase(pool);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const repository = createPostgresBookingRepository({ db: drizzle({ client }) });
    assert.equal((await repository.getRooms()).length, 10);
    assert.deepEqual(await repository.getRoomById('2A'), { id: '2A' });
    assert.equal(await repository.getRoomById('missing'), null);
    const input = { roomId: '2A', guestName: '测试客人', checkIn: '2099-01-01', checkOut: '2099-01-03', rent: '123.40', memo: '备注' };
    const created = await repository.createBooking(input);
    assert.deepEqual(created, { ...input, id: created.id, isSample: false });
    assert.deepEqual(await repository.getBookingById(created.id), created);
    assert.equal((await repository.getBookings({ start: '2099-01-02', endExclusive: '2099-01-09' })).some(b => b.id === created.id), true);
    assert.equal((await repository.getBookings({ start: '2099-01-03', endExclusive: '2099-01-10' })).some(b => b.id === created.id), false);
    assert.equal(await repository.hasOverlappingBooking(input), true);
    assert.equal(await repository.hasOverlappingBooking({ ...input, excludeId: created.id }), false);
    assert.equal(await repository.hasOverlappingBooking({ ...input, checkIn: '2099-01-03', checkOut: '2099-01-04' }), false);
    await client.query('SAVEPOINT conflict');
    await assert.rejects(repository.createBooking(input), error => error.cause?.code === '23P01');
    await client.query('ROLLBACK TO SAVEPOINT conflict');
    // Simulate a concurrent insert after the service's overlap precheck.
    const app = createApp({ repository: { ...repository, async hasOverlappingBooking() { return false; } } });
    await client.query('SAVEPOINT api_conflict');
    const response = await request(app).post('/api/bookings').set('Cookie', authCookie).set('X-Requested-With', 'hotel-admin').send(input);
    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, 'BOOKING_CONFLICT');
    await client.query('ROLLBACK TO SAVEPOINT api_conflict');
    const updated = await repository.updateBooking(created.id, { ...input, rent: null, memo: '', guestName: '修改姓名' });
    assert.equal(updated.rent, null);
    assert.equal(updated.guestName, '修改姓名');
    assert.equal((await repository.getAllBookings()).some(b => b.id === created.id), true);
    assert.deepEqual(await repository.deleteBooking(created.id), updated);
    assert.equal(await repository.getBookingById(created.id), null);
    assert.equal(await repository.updateBooking(created.id, input), null);
    assert.equal(await repository.deleteBooking(created.id), null);
  } finally {
    await client.query('ROLLBACK');
    client.release();
    await pool.end();
  }
});
