# Deylo Mini App

React + TypeScript + Vite frontend for the Deylo Telegram Mini App.

## API connection

The frontend talks only to the Deylo FastAPI backend. It does not connect to SQLite directly and does not contain a production demo-data fallback.

Set `VITE_DEYLO_API_URL` to the backend origin (without a trailing slash):

```bash
cp .env.example .env.local
# Set VITE_DEYLO_API_URL to the API origin
npm install
npm run dev
```

For Telegram Mini App authentication, open the app from Telegram. The frontend sends the raw `Telegram.WebApp.initData` to `POST /api/v1/auth/telegram`. The backend validates its signature and age, then returns a short-lived-in-memory bearer session. The token is not written to localStorage or sessionStorage.

The frontend uses the API routes documented in the backend repository's `docs/miniapp-api.md`: authentication, schools/classes, registration, schedule, homework, personal tasks, grades and sync status. GET requests have a 12-second timeout and up to three attempts for network errors, HTTP 408/429 and 5xx responses. Mutating requests are not automatically retried to avoid duplicate writes.

## Local demo data

Use an isolated development database in the backend. Follow `docs/miniapp-api.md` in `ArsM789/ATM-summary-bot` to seed a demo student, school, class, timetable, homework and grades. Do not point the demo seeder at production data.

## Validation

```bash
npm test
npm run lint
npm run build
```

A deployed HTTPS API origin is required for end-to-end testing from GitHub Pages and Telegram. Localhost is supported only during local development.
