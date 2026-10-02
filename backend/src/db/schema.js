import { sql } from 'drizzle-orm';
import { boolean, check, date, foreignKey, index, numeric, pgTable, smallint, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// Edit this schema, then run npm run db:generate.
// The GiST exclusion constraint and room seeds live in custom migrations.
export const rooms = pgTable('rooms', {
  id: text('id').primaryKey(),
  displayOrder: smallint('display_order').notNull().unique(),
  isActive: boolean('is_active').notNull().default(true),
});

export const bookings = pgTable('bookings', {
  id: uuid('id').primaryKey().defaultRandom(),
  roomId: text('room_id').notNull(),
  guestName: text('guest_name').notNull(),
  checkIn: date('check_in', { mode: 'string' }).notNull(),
  checkOut: date('check_out', { mode: 'string' }).notNull(),
  isSample: boolean('is_sample').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  rent: numeric('rent', { precision: 12, scale: 2 }),
  memo: text('memo').notNull().default(''),
}, (table) => [
  foreignKey({ name: 'bookings_room_id_fkey', columns: [table.roomId], foreignColumns: [rooms.id] }),
  index('bookings_date_index').on(table.checkIn, table.checkOut),
  check('bookings_guest_name_check', sql`length(trim(${table.guestName})) between 1 and 100`),
  check('valid_booking_dates', sql`${table.checkOut} > ${table.checkIn}`),
  check('bookings_rent_check', sql`${table.rent} >= 0 and ${table.rent} <= 9999999999.99`),
  check('bookings_memo_check', sql`char_length(${table.memo}) <= 2000`),
]);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),

  username: text('username').notNull().unique(),

  passwordHash: text('password_hash').notNull(),

  isActive: boolean('is_active').notNull().default(true),

  createdAt: timestamp('created_at', {
    withTimezone: true,
  }).notNull().defaultNow(),
});