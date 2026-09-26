import { parseCalendarDate } from '../utils/calendarDate.js';
import { HttpError } from '../utils/httpError.js';

const BOOKING_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateId(id) {
  if (!BOOKING_ID_PATTERN.test(id)) {
    throw new HttpError(400, 'INVALID_BOOKING_ID', '预订编号格式无效。');
  }
}

function normalizeAndValidateBooking(input) {
  const booking = {
    roomId: typeof input.roomId === 'string' ? input.roomId.trim().toUpperCase() : '',
    guestName: typeof input.guestName === 'string' ? input.guestName.trim() : '',
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    rent: null,
    memo: input.memo === undefined ? '' : input.memo,

  };

  if (!booking.roomId || !booking.guestName || !booking.checkIn || !booking.checkOut) {
    throw new HttpError(400, 'MISSING_BOOKING_FIELDS', '房号、客人姓名、入住日和退房日都必须填写。');
  }
  if (booking.guestName.length > 100) {
    throw new HttpError(400, 'INVALID_GUEST_NAME', '客人姓名不能超过 100 个字符。');
  }
  if (!parseCalendarDate(booking.checkIn) || !parseCalendarDate(booking.checkOut)) {
    throw new HttpError(400, 'INVALID_BOOKING_DATE', '入住日和退房日必须是有效的 YYYY-MM-DD 日期。');
  }
  if (booking.checkIn >= booking.checkOut) {
    throw new HttpError(400, 'INVALID_BOOKING_RANGE', '退房日期必须晚于入住日期。');
  }

  if (input.rent !== undefined && input.rent !== null && input.rent !== '') {
    const rent = String(input.rent);
    if (!['string', 'number'].includes(typeof input.rent) ||
        !/^\d{1,10}(\.\d{1,2})?$/.test(rent) || Number(rent) > 9999999999.99) {
      throw new HttpError(400, 'INVALID_RENT', 'rent 必须为非负金额，最多两位小数且不超过 9999999999.99。');
    }
    booking.rent = Number(rent).toFixed(2);
  }
  if (typeof booking.memo !== 'string' || [...booking.memo].length > 2000) {
    throw new HttpError(400, 'INVALID_MEMO', 'memo 必须为文字，不能超过 2000 个字符。');
  }

  return booking;
}

async function ensureRoomAndNoConflict(repository, booking, excludeId = null) {
  const room = await repository.getRoomById(booking.roomId);
  if (!room) {
    throw new HttpError(404, 'ROOM_NOT_FOUND', `找不到房间 ${booking.roomId}。`);
  }

  const conflict = await repository.hasOverlappingBooking({
    roomId: booking.roomId,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    excludeId,
  });
  if (conflict) {
    throw new HttpError(409, 'BOOKING_CONFLICT', '该房间在所选日期内已有预订。');
  }
}

export function createBookingService({ repository }) {
  return {
    async exportAll() { return repository.getAllBookings(); },

    async create(input) {
      const booking = normalizeAndValidateBooking(input);
      await ensureRoomAndNoConflict(repository, booking);
      return repository.createBooking(booking);
    },

    async update(id, changes) {
      validateId(id);
      const existing = await repository.getBookingById(id);
      if (!existing) {
        throw new HttpError(404, 'BOOKING_NOT_FOUND', '找不到这条预订。');
      }

      const booking = normalizeAndValidateBooking({ ...existing, ...changes });
      await ensureRoomAndNoConflict(repository, booking, id);
      return repository.updateBooking(id, booking);
    },

    async remove(id) {
      validateId(id);
      const deleted = await repository.deleteBooking(id);
      if (!deleted) {
        throw new HttpError(404, 'BOOKING_NOT_FOUND', '找不到这条预订。');
      }
    },
  };
}
