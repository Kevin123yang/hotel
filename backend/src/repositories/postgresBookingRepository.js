const BOOKING_FIELDS = `
  id::text AS id,
  room_id AS "roomId",
  guest_name AS "guestName",
  check_in::text AS "checkIn",
  check_out::text AS "checkOut",
  rent::text AS rent,
  memo,
  is_sample AS "isSample"
`;

export function createPostgresBookingRepository({ pool }) {
  return {
    source: 'postgresql',
    isSampleData: false,

    async getRooms() {
      const result = await pool.query(`
        SELECT id
        FROM rooms
        WHERE is_active = TRUE
        ORDER BY display_order
      `);

      return result.rows;
    },

    async getRoomById(roomId) {
      const result = await pool.query(
        'SELECT id FROM rooms WHERE id = $1 AND is_active = TRUE',
        [roomId],
      );
      return result.rows[0] ?? null;
    },

    async getBookings({ start, endExclusive }) {
      // 只读取与当前周相交的入住记录，包含从上一周延续的入住。
      const result = await pool.query(`
        SELECT ${BOOKING_FIELDS}
        FROM bookings
        WHERE check_in < $2::date AND check_out > $1::date
        ORDER BY check_in, room_id
      `, [start, endExclusive]);

      return result.rows;
    },

    async getAllBookings() {
      const result = await pool.query(`SELECT ${BOOKING_FIELDS} FROM bookings ORDER BY check_in, room_id, id`);
      return result.rows;
    },

    async getBookingById(id) {
      const result = await pool.query(
        `SELECT ${BOOKING_FIELDS} FROM bookings WHERE id = $1`,
        [id],
      );
      return result.rows[0] ?? null;
    },

    async hasOverlappingBooking({ roomId, checkIn, checkOut, excludeId = null }) {
      const result = await pool.query(
        `
          SELECT EXISTS (
            SELECT 1
            FROM bookings
            WHERE room_id = $1
              AND check_in < $3::date
              AND check_out > $2::date
              AND ($4::uuid IS NULL OR id <> $4::uuid)
          ) AS conflict
        `,
        [roomId, checkIn, checkOut, excludeId],
      );
      return result.rows[0].conflict;
    },

    async createBooking({ roomId, guestName, checkIn, checkOut, rent, memo }) {
      const result = await pool.query(
        `
          INSERT INTO bookings (room_id, guest_name, check_in, check_out, rent, memo)
          VALUES ($1, $2, $3::date, $4::date, $5, $6)
          RETURNING ${BOOKING_FIELDS}
        `,
        [roomId, guestName, checkIn, checkOut, rent, memo],
      );
      return result.rows[0];
    },

    async updateBooking(id, { roomId, guestName, checkIn, checkOut, rent, memo }) {
      const result = await pool.query(
        `
          UPDATE bookings
          SET room_id = $2,
              guest_name = $3,
              check_in = $4::date,
              check_out = $5::date,
              rent = $6,
              memo = $7,
              is_sample = FALSE,
              updated_at = NOW()
          WHERE id = $1
          RETURNING ${BOOKING_FIELDS}
        `,
        [id, roomId, guestName, checkIn, checkOut, rent, memo],
      );
      return result.rows[0] ?? null;
    },

    async deleteBooking(id) {
      const result = await pool.query(
        `DELETE FROM bookings WHERE id = $1 RETURNING ${BOOKING_FIELDS}`,
        [id],
      );
      return result.rows[0] ?? null;
    },
  };
}
