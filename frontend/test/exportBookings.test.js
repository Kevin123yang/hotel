import assert from 'node:assert/strict';
import { test } from 'node:test';
import { read, write, utils } from 'xlsx';
import { createBookingsWorkbook } from '../src/exportBookings.js';

test('XLS roundtrip preserves historical bookings, Chinese, daily rent and literal text', () => {
  const booking = { roomId: '2A', guestName: '=1+1', checkIn: '2020-09-01', checkOut: '2020-10-01', rent: '800.50', memo: '转账附言\n九月租金' };
  const buffer = write(createBookingsWorkbook([booking, { ...booking, roomId: '2B', rent: null, memo: '' }]), { type: 'buffer', bookType: 'biff8' });
  assert.equal(buffer.subarray(0, 8).toString('hex'), 'd0cf11e0a1b11ae1');
  const sheet = read(buffer, { type: 'buffer' }).Sheets['全部预订1'];
  const rows = utils.sheet_to_json(sheet, { header: 1, defval: null });
  assert.equal(rows.length, 3);
  assert.equal(rows[1][1], '=1+1');
  assert.equal(sheet.B2.f, undefined);
  assert.equal(rows[1][2], '2020-09-01');
  assert.equal(rows[1][4], 800.5);
  assert.equal(rows[1][5], booking.memo);
  assert.equal(rows[2][4], null);
});

test('empty history still exports column headers', () => {
  const workbook = createBookingsWorkbook([]);
  assert.equal(utils.sheet_to_json(workbook.Sheets['全部预订1'], { header: 1 }).length, 1);
});

test('large history splits sheets at the XLS row limit', () => {
  const workbook = createBookingsWorkbook(Array.from({ length: 65536 }, (_, id) => ({ roomId: String(id), rent: null })));
  assert.equal(workbook.SheetNames.length, 2);
  assert.equal(workbook.Sheets['全部预订2'].A2.v, '65535');
});
