import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBookingService } from '../src/services/bookingService.js';

function createFakeRepository({ conflict = false } = {}) {
  let booking = null;
  return {
    async getRoomById(roomId) {
      return roomId === '2A' ? { id: roomId } : null;
    },
    async hasOverlappingBooking() {
      return conflict;
    },
    async createBooking(input) {
      booking = { id: '00000000-0000-4000-8000-000000000099', ...input };
      return booking;
    },
    async getBookingById() {
      return booking;
    },
    async updateBooking(id, input) {
      booking = { id, ...input };
      return booking;
    },
    async deleteBooking() {
      const deleted = booking;
      booking = null;
      return deleted;
    },
  };
}

test('可新增、更新和删除合法预订', async () => {
  const repository = createFakeRepository();
  const service = createBookingService({ repository });
  const created = await service.create({
    roomId: '2a',
    guestName: ' 测试客人 ',
    checkIn: '2026-10-01',
    checkOut: '2026-10-03',
  });

  assert.equal(created.roomId, '2A');
  assert.equal(created.guestName, '测试客人');

  const updated = await service.update(created.id, { checkOut: '2026-10-04' });
  assert.equal(updated.checkOut, '2026-10-04');

  await service.remove(created.id);
  await assert.rejects(() => service.remove(created.id), { code: 'BOOKING_NOT_FOUND' });
});

test('拒绝无效日期和重叠预订', async () => {
  const invalidService = createBookingService({ repository: createFakeRepository() });
  await assert.rejects(
    () => invalidService.create({ roomId: '2A', guestName: '测试', checkIn: '2026-10-03', checkOut: '2026-10-03' }),
    { code: 'INVALID_BOOKING_RANGE' },
  );

  const conflictService = createBookingService({ repository: createFakeRepository({ conflict: true }) });
  await assert.rejects(
    () => conflictService.create({ roomId: '2A', guestName: '测试', checkIn: '2026-10-01', checkOut: '2026-10-02' }),
    { code: 'BOOKING_CONFLICT' },
  );
});


test('租金和备忘录可保存、保留、修改及清空', async () => {
  const service = createBookingService({ repository: createFakeRepository() });
  const created = await service.create({ roomId: '2A', guestName: '测试', checkIn: '2026-10-01', checkOut: '2026-10-03', rent: '800.50', memo: '已交 500\n剩余 300.50' });
  assert.equal(created.rent, '800.50');
  assert.equal(created.memo, '已交 500\n剩余 300.50');
  const updated = await service.update(created.id, { guestName: '新姓名' });
  assert.equal(updated.rent, created.rent);
  assert.equal(updated.memo, created.memo);
  const cleared = await service.update(created.id, { rent: '', memo: '' });
  assert.equal(cleared.rent, null);
  assert.equal(cleared.memo, '');
  const zero = await service.update(created.id, { rent: 0 });
  assert.equal(zero.rent, '0.00');
});

test('拒绝无效金额和超长备忘录', async () => {
  const service = createBookingService({ repository: createFakeRepository() });
  const input = { roomId: '2A', guestName: '测试', checkIn: '2026-10-01', checkOut: '2026-10-03' };
  for (const rent of [-1, '1.001', 'NaN', true, {}, '10000000000', '1e2']) {
    await assert.rejects(() => service.create({ ...input, rent }), { code: 'INVALID_RENT' });
  }
  for (const memo of [null, 12, '字'.repeat(2001)]) {
    await assert.rejects(() => service.create({ ...input, memo }), { code: 'INVALID_MEMO' });
  }
});
