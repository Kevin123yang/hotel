import { utils, writeFile } from 'xlsx';

export function createBookingsWorkbook(bookings) {
  const workbook = utils.book_new();
  // BIFF8 supports 65,536 rows per sheet, including the header.
  const pageSize = 65535;
  for (let offset = 0; offset < Math.max(bookings.length, 1); offset += pageSize) {
    const rows = [
      ['房间', '客人', '入住日期', '退房日期', 'rent', 'memo'],
      ...bookings.slice(offset, offset + pageSize).map((booking) => [
        booking.roomId, booking.guestName, booking.checkIn, booking.checkOut,
        booking.rent == null ? null : Number(booking.rent), booking.memo ?? '',
      ]),
    ];
    const sheet = utils.aoa_to_sheet(rows);
    sheet['!cols'] = [12, 20, 16, 16, 20, 60].map((wch) => ({ wch }));
    for (let row = 1; row < rows.length; row += 1) {
      const cell = sheet[utils.encode_cell({ r: row, c: 4 })];
      if (cell) cell.z = '0.00';
    }
    utils.book_append_sheet(workbook, sheet, `全部预订${offset / pageSize + 1}`);
  }
  return workbook;
}

export function exportBookings(bookings) {
  writeFile(createBookingsWorkbook(bookings), '全部历史预订.xls', { bookType: 'biff8' });
}
