import { addCalendarDays } from '../utils/calendarDate.js';

export const WINDOW_DAYS = 7;

export function isRoomOccupied(booking, date) {
  // ISO 格式日历日期可以安全地按字符串比较；退房当天不计占用。
  return booking.checkIn <= date && date < booking.checkOut;
}

// Service 只负责业务规则，不处理 HTTP 请求和响应。
export function createAvailabilityService({ repository }) {
  return {
    async getAvailability(start) {
      return getAvailability({ start, repository });
    },
  };
}

export async function getAvailability({ start, repository }) {
  const [rooms, bookings] = await Promise.all([
    repository.getRooms(),
    repository.getBookings({ start, endExclusive: addCalendarDays(start, WINDOW_DAYS) }),
  ]);

  if (!Array.isArray(rooms) || !Array.isArray(bookings)) {
    throw new Error('房间或预订数据源返回了无效数据');
  }

  const dates = Array.from({ length: WINDOW_DAYS }, (_, index) => {
    const date = addCalendarDays(start, index);
    const roomStatuses = rooms.map(({ id }) => {
      const activeBooking = bookings.find(
        (booking) => booking.roomId === id && isRoomOccupied(booking, date),
      );

      return {
        roomId: id,
        status: activeBooking ? 'occupied' : 'available',
        // 只把房态页弹窗需要的字段返回给前端。
        booking: activeBooking
          ? {
              id: activeBooking.id,
              guestName: activeBooking.guestName,
              checkIn: activeBooking.checkIn,
              checkOut: activeBooking.checkOut,
              rent: activeBooking.rent ?? null,
              memo: activeBooking.memo ?? '',
              isSample: activeBooking.isSample ?? false,
            }
          : null,
      };
    });
    const availableRoomIds = roomStatuses
      .filter(({ status }) => status === 'available')
      .map(({ roomId }) => roomId);

    return {
      date,
      rooms: roomStatuses,
      summary: {
        available: availableRoomIds.length,
        occupied: roomStatuses.length - availableRoomIds.length,
        availableRoomIds,
      },
    };
  });

  return {
    meta: {
      source: repository.source ?? 'unknown',
      isSampleData: repository.isSampleData ?? false,
      start,
      end: addCalendarDays(start, WINDOW_DAYS - 1),
      days: WINDOW_DAYS,
    },
    rooms,
    dates,
  };
}
