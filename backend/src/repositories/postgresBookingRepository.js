import { and, eq, gt, lt, ne, sql } from 'drizzle-orm';
import { bookings, rooms } from '../db/schema.js';

// Keep the public API shape unchanged: calendar dates and numeric rent are strings.
const bookingFields = {
  id: bookings.id,
  roomId: bookings.roomId,
  guestName: bookings.guestName,
  checkIn: bookings.checkIn,
  checkOut: bookings.checkOut,
  rent: bookings.rent,
  memo: bookings.memo,
  isSample: bookings.isSample,
};

export function createPostgresBookingRepository({ db }) {
  return {
    source: 'postgresql',
    isSampleData: false,

    async getRooms() {
      return db.select({ id: rooms.id }).from(rooms)
        .where(eq(rooms.isActive, true)).orderBy(rooms.displayOrder);
    },

    async getRoomById(roomId) {
      const rows = await db.select({ id: rooms.id }).from(rooms)
        .where(and(eq(rooms.id, roomId), eq(rooms.isActive, true))).limit(1);
      return rows[0] ?? null;
    },

    async getBookings({ start, endExclusive }) {
      // Include stays beginning before the requested week; checkout is exclusive.
      return db.select(bookingFields).from(bookings)
        .where(and(lt(bookings.checkIn, endExclusive), gt(bookings.checkOut, start)))
        .orderBy(bookings.checkIn, bookings.roomId);
    },

    async getAllBookings() {
      return db.select(bookingFields).from(bookings)
        .orderBy(bookings.checkIn, bookings.roomId, bookings.id);
    },

    async getBookingById(id) {
      const rows = await db.select(bookingFields).from(bookings)
        .where(eq(bookings.id, id)).limit(1);
      return rows[0] ?? null;
    },

    async hasOverlappingBooking({ roomId, checkIn, checkOut, excludeId = null }) {
      const rows = await db.select({ id: bookings.id }).from(bookings)
        .where(and(
          eq(bookings.roomId, roomId),
          lt(bookings.checkIn, checkOut),
          gt(bookings.checkOut, checkIn),
          excludeId === null ? undefined : ne(bookings.id, excludeId),
        )).limit(1);
      return rows.length > 0;
    },

    async createBooking({ roomId, guestName, checkIn, checkOut, rent, memo }) {
      const rows = await db.insert(bookings)
        .values({ roomId, guestName, checkIn, checkOut, rent, memo })
        .returning(bookingFields);
      return rows[0];
    },

    async updateBooking(id, { roomId, guestName, checkIn, checkOut, rent, memo }) {
      const rows = await db.update(bookings)
        .set({ roomId, guestName, checkIn, checkOut, rent, memo,
          isSample: false, updatedAt: sql`now()` })
        .where(eq(bookings.id, id)).returning(bookingFields);
      return rows[0] ?? null;
    },

    async deleteBooking(id) {
      const rows = await db.delete(bookings).where(eq(bookings.id, id))
        .returning(bookingFields);
      return rows[0] ?? null;
    },
  };
}
