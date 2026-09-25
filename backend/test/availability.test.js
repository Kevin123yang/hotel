import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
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
    async getBookings() {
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
    isSample: false,
  });
  assert.equal(result.dates[1].rooms[0].status, 'occupied');
  assert.equal(result.dates[1].rooms[0].booking.checkOut, '2026-09-27');
  assert.equal(result.dates[2].rooms[0].status, 'available');
  assert.equal(result.dates[2].rooms[0].booking, null);
  assert.deepEqual(result.dates[0].summary.availableRoomIds, ['2B']);
});

test('无效或缺少日期时返回明确的 400', async () => {
  const app = createApp();
  const server = app.listen(0);
  await once(server, 'listening');
  const api = request(server);

  try {
    for (const query of ['', '?start=2026-02-30', '?start=09/25/2026']) {
      const response = await api.get(`/api/availability${query}`);
      assert.equal(response.status, 400);
      assert.equal(response.body.error.code, 'INVALID_START_DATE');
    }
  } finally {
    server.close();
    await once(server, 'close');
  }
});
