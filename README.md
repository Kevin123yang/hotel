# Family Inn Availability Manager

A small full-stack room availability application built with React, Vite, Node.js, Express, and PostgreSQL. It is designed as a learning project that demonstrates how a React frontend communicates with an Express API and how the backend stores bookings in PostgreSQL.

The application interface is in Chinese. The project documentation is in English.

## Features

- Displays seven consecutive days of availability from a selected start date for ten rooms: `2A`, `2B`, `3A`, `3B`, `4A`, `4B`, `4C`, `5A`, `5B`, and `5C`
- Lets the user select a date or move to the previous or next week
- Loads only bookings overlapping the selected week from PostgreSQL; switching weeks fetches that week's records on demand, including stays spanning multiple weeks
- Shows available and occupied rooms with both text and color
- Shows the selected day's available count, occupied count, and available room numbers
- Creates a booking by selecting an available room
- Opens booking details when an occupied room is selected
- Updates or deletes an existing booking
- Stores optional daily rent and a free-text memo for each booking; displays them for the selected day
- Exports all stored bookings on demand as a real Excel `.xls` workbook (rent is the daily price)
- Refreshes availability from the API after every booking change
- Includes loading and API error states
- Uses a mobile-friendly layout with horizontally scrollable date tabs and room cards
- Prevents overlapping bookings in both the service layer and PostgreSQL

> Admin routes and APIs require login. Create administrators using the local CLI; public registration is not provided.

## Availability Rule

A room is occupied when:

```text
checkIn <= selectedDate < checkOut
```

The check-in date is occupied, while the check-out date is available for another guest. Dates are handled as `YYYY-MM-DD` calendar dates to avoid UTC and local-time shifts.

## Technology Stack

### Frontend

- React 19
- React Router
- Vite
- Plain CSS with responsive mobile styles

### Backend

- Node.js
- Express
- PostgreSQL
- Drizzle ORM with the `pg` connection pool
- Node's built-in test runner and Supertest

## Project Structure

```text
hotel/
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components and booking modals
│   │   ├── pages/            # Home, date selection, and availability pages
│   │   ├── api.js            # All frontend HTTP requests
│   │   ├── App.jsx           # React Router configuration
│   │   ├── dateUtils.js      # Frontend calendar-date helpers
│   │   ├── main.jsx          # React entry point
│   │   └── styles.css        # Desktop and mobile styles
│   ├── .env.example
│   └── vite.config.js        # Local /api proxy to Express
├── backend/
│   ├── scripts/
│   │   └── migrate.js        # Applies pending Drizzle migrations
│   ├── drizzle/              # Versioned SQL migrations and schema snapshots
│   ├── drizzle.config.js     # Drizzle Kit configuration
│   ├── src/
│   │   ├── controllers/      # Converts HTTP requests into service calls
│   │   ├── db/               # Drizzle schema/client and PostgreSQL pool
│   │   ├── repositories/     # Data-access implementations
│   │   ├── routes/           # Express API routes
│   │   ├── services/         # Availability and booking business rules
│   │   ├── utils/            # Calendar-date and HTTP error helpers
│   │   ├── app.js            # Express application composition
│   │   └── server.js         # Production server entry point
│   ├── test/                 # Backend tests
│   └── .env.example
├── render.yaml               # Render Blueprint for frontend and backend
├── package.json              # Root convenience scripts
└── README.md
```

The backend follows this dependency flow:

```text
Router -> Controller -> Service -> Repository -> Drizzle ORM -> pg -> PostgreSQL
```

- **Router:** maps an HTTP method and URL to a controller.
- **Controller:** reads request data and formats the HTTP response.
- **Service:** validates input and applies booking rules.
- **Repository:** contains Drizzle ORM queries. This layer can be replaced without rewriting the business rules.

## Prerequisites

- Node.js `20.19` through `22.x`
- npm
- PostgreSQL

Check the installed versions:

```bash
node --version
npm --version
psql --version
```

## Local Setup

### 1. Install dependencies

From the repository root:

```bash
npm run install:all
```

### 2. Create the local database

```bash
createdb hotel
```

If the database already exists, PostgreSQL will report that it exists and you can continue.

### 3. Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` so that `DATABASE_URL` matches your local PostgreSQL account:

```dotenv
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/hotel
FRONTEND_URL=http://localhost:5173
```

For a local PostgreSQL account without a password, the connection may look like this:

```dotenv
DATABASE_URL=postgresql://your_user@localhost:5432/hotel
```

Do not commit `.env`. It is already excluded by `.gitignore`.

### 4. Create the tables and rooms

Run this command from the `backend` directory so that the backend `.env` file is loaded:

```bash
npm run db:migrate
```

The migration creates the `rooms` and `bookings` tables, installs the overlap constraint, and inserts the ten room numbers. It does not create guests or bookings.

## Run the Application

Use two terminal windows.

### Terminal 1: backend

```bash
cd backend
npm run dev
```

The API runs at <http://localhost:3001>.

### Terminal 2: frontend

```bash
cd frontend
npm run dev
```

Open the URL printed by Vite, normally <http://localhost:5173>.

During local development, Vite forwards `/api` requests to the backend at port `3001`.

## Test on a Phone on the Same Wi-Fi

Keep the backend running, then start Vite so that other devices on your network can reach it:

```bash
cd frontend
npm run dev -- --host 0.0.0.0
```

On macOS, find your Wi-Fi IP address:

```bash
ipconfig getifaddr en0
```

On the phone, open `http://YOUR_COMPUTER_IP:5173`. The phone and computer must be connected to the same network, and the computer's firewall must allow the connection.

## API

### Health check

```http
GET /api/health
```

### Get seven days of availability

```http
GET /api/availability?start=2026-09-21
```

`start` must be a real calendar date in `YYYY-MM-DD` format. The response includes the rooms, seven dates, each room's status, booking details for occupied rooms, and a daily summary. An invalid or missing date returns `400`.

### Create a booking

```http
POST /api/bookings
Content-Type: application/json

{
  "roomId": "2A",
  "guestName": "Example Guest",
  "checkIn": "2026-09-21",
  "checkOut": "2026-09-24"
}
```

### Update a booking

```http
PATCH /api/bookings/:id
Content-Type: application/json

{
  "guestName": "Updated Guest",
  "checkOut": "2026-09-25"
}
```

The update endpoint also accepts `roomId` and `checkIn`. Omitted fields retain their existing values.

### Delete a booking

```http
DELETE /api/bookings/:id
```

A successful deletion returns `204 No Content`. Attempts to create or update overlapping bookings return `409 Conflict`.

## Verification

From the repository root, run:

```bash
npm test
npm run build
```

- `npm test` runs backend availability/booking-service tests and frontend XLS export round-trip tests.
- `npm run build` creates a production frontend build.

For a quick manual check:

1. Select an available room and create a booking, for example from September 21 to September 24.
2. Confirm that September 21, 22, and 23 display **Occupied**.
3. Confirm that September 24, the check-out date, displays **Available**.
4. Delete the booking and confirm that all affected dates become available again.

## Environment Variables

### Backend

| Variable | Purpose | Local example |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user@localhost:5432/hotel` |
| `FRONTEND_URL` | Allowed CORS origin; multiple values may be comma-separated | `http://localhost:5173` |
| `PORT` | Express port; provided automatically by Render | `3001` |

### Frontend

| Variable | Purpose | Local value |
| --- | --- | --- |
| `VITE_API_URL` | Public base URL of the deployed Express API | Leave empty locally |

Only variables prefixed with `VITE_` are included in the frontend build. Never put a database password or `DATABASE_URL` in a frontend variable.

## Deploy with Neon and Render

The repository includes `render.yaml`, which defines:

- one Render Web Service for the Express API;
- one Render Static Site for the React frontend;
- a React Router rewrite from `/*` to `/index.html`.

### 1. Push the project to GitHub

```bash
git init
git add .
git commit -m "Build family inn availability manager"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/hotel.git
git push -u origin main
```

Create the empty GitHub repository before running the final two commands. Do not initialize the GitHub repository with another README if this local project is the source of truth.

### 2. Create the Neon database

1. Create a Neon PostgreSQL project.
2. Copy its pooled connection string. Its hostname normally contains `-pooler`.
3. Keep the connection string private; it will be used only as the backend `DATABASE_URL`.

### 3. Create the Render services

To copy an existing local administrator with its original password, keep
`backend/.env`'s `DATABASE_URL` pointing to the local database and add the Neon
connection string as `NEON_DATABASE_URL`. After the target database has been
migrated, run `npm run user:copy-to-neon -- admin` from `backend` (replace `admin`
if needed). The command copies the password hash without exposing it and refuses
to overwrite an existing username. The deployed backend's `DATABASE_URL` must
point to that same Neon database for this account to work on the website.

1. In Render, select **New > Blueprint**.
2. Connect the GitHub repository.
3. Render will read `render.yaml` and create `family-inn-api` and `family-inn-web`.
4. Set the backend `DATABASE_URL` to the Neon pooled connection string.
5. Deploy the services.

The backend start command runs the migration before starting Express, so the remote database receives the tables and ten rooms automatically.

### 4. Connect the frontend and backend

After Render assigns both URLs:

1. Set the backend `FRONTEND_URL` to the frontend URL, for example `https://family-inn-web.onrender.com`.
2. Set the frontend `VITE_API_URL` to the backend URL, for example `https://family-inn-api.onrender.com`.
3. Redeploy both services. The frontend must be rebuilt whenever `VITE_API_URL` changes.
4. Open the frontend URL on a phone and test creating, updating, and deleting a temporary booking.

## Current Scope

This project intentionally does not include:

- public registration or customer roles;
- online payments;
- full guest profiles;
- email or calendar integration;
- production monitoring or automated backups.

Further improvements include a booking audit log and a backup policy.

## Rent, memos, and XLS export

The `rent` field is optional and represents the daily price for a booking (up to two decimal places).
An empty `rent` means unknown, while `0` means zero. Use the `memo` field for free-text notes, for example
`客人预计晚上 8 点到店`; this does not calculate a payment balance.
Create or edit these fields from a room's booking form. The availability summary
shows them for guests staying on the selected day. Export requests all stored bookings through `GET /api/bookings/export` only when
the export button is clicked, with full stay dates and daily rent. Deleted bookings
are not retained. Normal availability requests remain limited to the selected week.
Large exports split across sheets at the XLS row limit.

Existing databases need `npm run db:migrate` from `backend` before starting the
updated API. The migration adds columns without deleting records; existing rent
is NULL and memo is empty. Render's configured start command runs this migration
automatically. Deploy both backend and frontend for the complete feature.

The export module loads on demand and uses SheetJS BIFF8 output:
https://docs.sheetjs.com/docs/api/write-options/

## Drizzle ORM database access

`backend/src/db/schema.js` maps the existing `rooms` and `bookings` tables.
`backend/src/db/index.js` creates a Drizzle client using the existing `pg` pool.
`postgresBookingRepository.js` uses this client for all room and booking CRUD.
Dates remain `YYYY-MM-DD` strings and rent remains a decimal string or `null`,
so the frontend API contract is unchanged.

### Changing database tables

From `backend`:

```bash
# 1. Edit src/db/schema.js, then generate a named migration:
npm run db:generate -- --name=add_users
# 2. Review the generated SQL in drizzle/, then apply it:
npm run db:migrate
```

Commit the schema, generated SQL and `drizzle/meta` snapshots together. Generating
migrations does not connect to or change the database. `db:migrate` uses the ORM
migrator and records successful migrations in `drizzle.__drizzle_migrations`;
subsequent runs apply only new entries. Render's existing startup command works
unchanged, and the runtime migrator does not require the dev-only Drizzle Kit.

The initial `0000_baseline.sql` is adapted for both an empty database and existing
installations created by the former `001_create_tables.sql`. It preserves booking
records, adds missing rent/memo columns, and registers the baseline automatically.
This supports the known legacy schema, not arbitrary manually modified databases.
No reset or manual insertion into the migration ledger is needed. The old SQL
file is removed; its frozen test fixture is used only for upgrade regression tests.

The baseline includes custom SQL for `btree_gist`, the non-overlap exclusion
constraint, and room seeds. Future ordinary table changes come from `schema.js`.
For special DDL/data migrations use:

```bash
npm run db:generate -- --custom --name=custom_change
```

Keep applied migrations immutable. Do not use `drizzle-kit push` as a substitute
for this migration history: custom constraints and seeds are not fully represented
by the schema snapshot. `npm run db:check` validates migration metadata.

The database integration tests are opt-in: set `TEST_DATABASE_URL` to a disposable
PostgreSQL database and run `npm test`. They apply migrations and exercise CRUD,
date boundaries, amounts, exclusion constraints, upgrade preservation and repeat
migration runs. Never use a production database for tests. Without this variable,
the database tests are skipped.

## Administrator login (JWT)

Run `npm run db:migrate` and `npm run user:create-admin` from `backend`.
Set a random `JWT_SECRET` of at least 32 bytes in the untracked `backend/.env`.
To generate one locally: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
Never commit this key. Existing password hashes continue to work.

Start both servers and open `/login` on the frontend (normally localhost:5173).
Unauthenticated management pages redirect to login; login returns to the requested
page. Each page includes logout. The APIs `/api/auth/login` (POST), `/api/auth/me`
(GET), and `/api/auth/logout` (POST) use HttpOnly cookies; JWTs are not returned in
JSON or stored in localStorage. Tokens expire after two hours without automatic
refresh. Every protected request checks that the user still exists and is active.
All current users are administrators; do not add public signup without roles.

Requests changing data require `X-Requested-With: hotel-admin` and browser origins
must match `FRONTEND_URL` exactly. The frontend sends credentials automatically.
Use Vite's `/api` proxy for local development. API tests in Postman also need the
custom header for POST/PATCH/DELETE and should retain the response cookie.

For production set `NODE_ENV=production`, a private generated `JWT_SECRET`, and
`FRONTEND_URL`. Cookies then require HTTPS. Set `TRUST_PROXY=1` only when the API
is behind one trusted reverse proxy (for example the intended Render deployment).
For cross-site deployments, set `AUTH_COOKIE_SAME_SITE=none`; browsers may still
block third-party cookies, so prefer a same-site custom domain or same-origin
API proxy. Do not disable origin checks to work around deployment issues.

Logout clears the browser cookie, but a copied JWT remains valid until expiry
unless the account is deleted/disabled or the signing key changes. Signing key
rotation logs out everyone. This implementation does not include refresh tokens
or a persistent token revocation store. Login attempts are limited per IP in each
backend process; multiple backend instances need shared rate-limit storage.
