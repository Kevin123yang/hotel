import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import request from 'supertest';
import { testApp as createApp, authCookie } from './helpers/auth.js';
import { getAvailability, isRoomOccupied } from '../src/services/availabilityService.js';

test('入住日占用，退房日可用', () => {
  const booking = { roomId: '2A', checkIn: '2026-09-25', checkOut: '2026-09-27' };
  assert.equal(isRoomOccupied(booking, '2026-09-25'), true);
  assert.equal(isRoomOccupied(booking, '2026-09-26'), true);
  assert.equal(isRoomOccupied(booking, '2026-09-27'), false);
});

test('返回连续 7 天和稳定的房态结构', async () => {
  const repository = {
    async getRooms() {
      return [{ id: '2A' }, { id: '2B' }];
    },
    async getBookings(range) {
      assert.deepEqual(range, { start: '2026-09-25', endExclusive: '2026-10-02' });
      return [{
        id: 'booking-1',
        guestName: '示例客人',
        roomId: '2A',
        checkIn: '2026-09-25',
        checkOut: '2026-09-27',
      }];
    },
  };

  const result = await getAvailability({ start: '2026-09-25', repository });
  assert.equal(result.dates.length, 7);
  assert.equal(result.meta.end, '2026-10-01');
  assert.equal(result.dates[0].rooms[0].status, 'occupied');
  assert.deepEqual(result.dates[0].rooms[0].booking, {
    id: 'booking-1',
    guestName: '示例客人',
    checkIn: '2026-09-25',
    checkOut: '2026-09-27',
    rent: null,
    memo: '',
    isSample: false,
  });
  assert.equal(result.dates[1].rooms[0].status, 'occupied');
  assert.equal(result.dates[1].rooms[0].booking.checkOut, '2026-09-27');
  assert.equal(result.dates[2].rooms[0].status, 'available');
  assert.equal(result.dates[2].rooms[0].booking, null);
  assert.deepEqual(result.dates[0].summary.availableRoomIds, ['2B']);
});

test('跨周入住保留，周开始当天退房和下周入住不占用当前周', async () => {
  const bookings = [
    { id: 'spanning', roomId: '2A', checkIn: '2026-09-01', checkOut: '2026-10-01' },
    { id: 'departed', roomId: '2B', checkIn: '2026-09-20', checkOut: '2026-09-21' },
    { id: 'future', roomId: '2B', checkIn: '2026-09-28', checkOut: '2026-09-30' },
  ];
  const repository = {
    async getRooms() { return [{ id: '2A' }, { id: '2B' }]; },
    async getBookings(range) {
      assert.deepEqual(range, { start: '2026-09-21', endExclusive: '2026-09-28' });
      return bookings;
    },
  };
  const result = await getAvailability({ start: '2026-09-21', repository });
  for (const day of result.dates) {
    assert.equal(day.rooms[0].booking.id, 'spanning');
    assert.equal(day.rooms[1].status, 'available');
  }
});

test('无效或缺少日期时返回明确的 400', async () => {
  const app = createApp();
  const server = app.listen(0);
  await once(server, 'listening');
  const api = request(server);

  try {
    for (const query of ['', '?start=2026-02-30', '?start=09/25/2026']) {
      const response = await api.get(`/api/availability${query}`).set('Cookie', authCookie);
      assert.equal(response.status, 400);
      assert.equal(response.body.error.code, 'INVALID_START_DATE');
    }
  } finally {
    server.close();
    await once(server, 'close');
  }
});


test('导出读取全部历史且不调用按周房态查询', async () => {
  const bookings = [{ id: 'old', roomId: '2A', checkIn: '2020-01-01', checkOut: '2020-01-02', rent: '100.00', memo: '转账附言' }];
  const app = createApp({ repository: {
    async getAllBookings() { return bookings; },
    async getBookings() { throw new Error('不应调用按周查询'); },
  } });
  const server = app.listen(0);
  await once(server, 'listening');
  try {
    const response = await request(server).get('/api/bookings/export').set('Cookie', authCookie);
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.bookings, bookings);
    assert.equal(response.headers['cache-control'], 'no-store');
  } finally {
    server.close();
    await once(server, 'close');
  }
});
