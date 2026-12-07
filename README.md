# 🩸 Sweety – Blood Glucose Tracker (React + Node/Express + PostgreSQL)

Record up to 4 blood glucose readings a day and see daily, month-to-date and last-month reports.

## Features
- Sign up / log in (bcrypt-hashed passwords, JWT auth); users only ever see their own data
- Add / view / edit / delete readings (4 slots: Morning (fasting), After breakfast, After lunch, After dinner)
- All validation rules with clear UI errors (required, 40–600 integer, one per slot/day, max 4/day, no future dates)
- Reports: highest, lowest, average (1 decimal), count + friendly empty state; daily report lists each reading with its slot
- Validation is enforced twice: in the API and by DB constraints (`CHECK`, `UNIQUE (user, date, slot)`)
- **Bonus:** line chart of readings over the month (Recharts, one line per slot),   pagination on `GET /api/readings`, `docker-compose.yml` for PostgreSQL
-React Testing Library tests for the form
-pagination on `GET /api/readings?page=1&limit=20`, `docker-compose.yml` for PostgreSQL
## Setup
Requires Node 18+ and Docker (or any PostgreSQL 14+).

```bash
# 1. Database
docker compose up -d

# 2. Server
cd server
cp .env.example .env
npm install
npm run migrate      # create tables
npm run seed         # demo user: demo@sweety.app / demo1234 (45 days of readings)
npm run dev          # API on http://localhost:4000

# 3. Client (new terminal)
cd client
npm install
npm run dev          # http://localhost:5173 (proxies /api to the server)
```

## Tests
```bash
cd server && npm test   # validation rules + report date ranges (node:test, no DB needed)
cd client && npm test   # reading form behaviour (Vitest + React Testing Library)
```

## API
| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | returns `{token, user}` |
| GET | /api/readings?date=&page=&limit= | paginated, own readings only |
| POST / PUT / DELETE | /api/readings(/:id) | validated |
| GET | /api/reports?date=YYYY-MM-DD | daily, mtd, monthly |
| GET | /api/readings/series?month=YYYY-MM | all readings in a month, for the chart |

## Notes
**Assumptions**
- "Monthly" = the whole calendar month before the selected date's month (e.g. 15 Oct → 1–30 Sep).
- "Today" for the future-date check uses the server's UTC date.
- Using `bcryptjs` (pure JS, bcrypt-compatible) to avoid native build problems on install.
- Colour hints (<70 low, >180 high) are a rough visual guide, not medical advice.
- Dates are stored as PostgreSQL `DATE` and returned as plain strings to avoid timezone shifts.

**With more time:** Recharts line chart, API integration tests with a test DB,Redis report caching, refresh tokens / rate limiting, doctor role.
