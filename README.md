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

> This version has no authentication. Anyone who can access a deployed site can view guest names and create, update, or delete bookings. Add authentication and authorization before using it as a public production system.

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
- `pg` connection pool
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
│   │   └── migrate.js        # Applies the SQL schema
│   ├── sql/
│   │   └── 001_create_tables.sql
│   ├── src/
│   │   ├── controllers/      # Converts HTTP requests into service calls
│   │   ├── db/               # PostgreSQL connection pool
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
Router -> Controller -> Service -> Repository -> PostgreSQL
```

- **Router:** maps an HTTP method and URL to a controller.
- **Controller:** reads request data and formats the HTTP response.
- **Service:** validates input and applies booking rules.
- **Repository:** contains PostgreSQL queries. This layer can be replaced without rewriting the business rules.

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

- authentication or user roles;
- online payments;
- full guest profiles;
- email or calendar integration;
- production monitoring or automated backups.

The next production-oriented improvement should be authentication and role-based authorization, followed by a booking audit log and a backup policy.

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
