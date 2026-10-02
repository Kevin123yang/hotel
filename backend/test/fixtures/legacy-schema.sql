-- Frozen pre-Drizzle schema, for upgrade regression tests only.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  display_order SMALLINT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id TEXT NOT NULL REFERENCES rooms(id),
  guest_name TEXT NOT NULL CHECK (length(trim(guest_name)) BETWEEN 1 AND 100),
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_booking_dates CHECK (check_out > check_in),
  CONSTRAINT no_overlapping_room_bookings EXCLUDE USING gist (
    room_id WITH =,
    daterange(check_in, check_out, '[)') WITH &&
  )
);

CREATE INDEX IF NOT EXISTS bookings_date_index
  ON bookings (check_in, check_out);

INSERT INTO rooms (id, display_order)
VALUES
  ('2A', 1), ('2B', 2),
  ('3A', 3), ('3B', 4),
  ('4A', 5), ('4B', 6), ('4C', 7),
  ('5A', 8), ('5B', 9), ('5C', 10)
ON CONFLICT (id) DO UPDATE
SET display_order = EXCLUDED.display_order;

-- Compatible with existing databases; unknown rent remains NULL.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS rent NUMERIC(12,2)
  CHECK (rent >= 0 AND rent <= 9999999999.99);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS memo TEXT NOT NULL DEFAULT ''
  CHECK (char_length(memo) <= 2000);
