# Deylo Mini App

React + TypeScript + Vite frontend for the Deylo Telegram Mini App.

## Local testing without a server

No backend is required for local testing. If `VITE_DEYLO_API_URL` is empty or absent, the app automatically uses the built-in in-memory demo API.

```bash
npm install
npm run dev
```

If you previously copied an old `.env.example` into `.env.local`, remove the `VITE_DEYLO_API_URL=http://127.0.0.1:8000` line or leave the value empty. Otherwise the app will try to contact that server.

The demo API supports registration and local task/homework completion. Its data resets when the page is fully reloaded.

## Demo scenarios

Use the calendar to inspect these dates:

- **28 Dec 2026** — ordinary school day.
- **29 Dec 2026** — physics test.
- **30 Dec 2026** — two lesson replacements.
- **31 Dec 2026** — free-form day.
- **1 Jan 2027** — holiday.
- **4–10 Jan 2027** — winter break.
- **12 Jan 2027** — one cancelled lesson.
- **13 Jan 2027** — empty schedule.

The Profile tab also contains demo grades and sync states: success, running, error, unavailable and idle.

## Real API

To switch to the real FastAPI backend, set `VITE_DEYLO_API_URL` to its public HTTPS origin (without a trailing slash). The existing typed API client, Telegram initData authentication, bearer session, retries and API routes remain in place. The frontend does not connect to SQLite directly.

For Telegram authentication, open the Mini App from Telegram. The frontend sends raw `Telegram.WebApp.initData` to `POST /api/v1/auth/telegram`. The backend validates it and returns a short-lived in-memory bearer session.

## Validation

```bash
npm test
npm run lint
npm run build
```
