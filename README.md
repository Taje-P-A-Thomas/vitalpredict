# VitalPredict

![CI](https://github.com/Taje-P-A-Thomas/vitalpredict/actions/workflows/ci.yml/badge.svg)

A wellness digital twin with trends, a 30-day forecast and what-if levers, paired with a Business Model Canvas and unit economics.

Designed and Developed by Tajé Pierre André Thomas.

**Live demo:** https://taje-vitalpredict.vercel.app  
**Portfolio pillar:** Ventures & Strategy  
**More of my work:** [all projects](https://github.com/Taje-P-A-Thomas?tab=repositories)

## Screenshots

![Twins: fictional people with readiness scores and HRV trends](docs/screenshots/twins.jpg)
_Twins: fictional people with readiness scores and HRV trends._

![One twin: 28-day averages, trend with a 30-day forecast band and what-if sliders](docs/screenshots/twin-forecast.jpg)
_One twin: 28-day averages, trend with a 30-day forecast band and what-if sliders._

![Owner view (read-only in the demo): accounts, data health and records by table](docs/screenshots/owner-view.jpg)
_Owner view (read-only in the demo): accounts, data health and records by table._

## The problem

A health-prediction startup has to prove two things at once: that the product is useful and that the business can make money.

## What it does

Build fictional twins from daily wellness readings, see trends, a readiness score and a 30-day forecast band, test what-if habit changes, then map the venture on a Business Model Canvas and stress-test its unit economics.

- Twins with daily readings: resting heart rate, HRV, sleep, steps, weight, stress
- Trend lines, a readiness score and a 30-day forecast band
- What-if levers for sleep and activity
- Editable Business Model Canvas, saved as you type
- Unit economics: LTV, CAC payback, 36-month subscriber and cash projection

## Who it's for

Founders, investors and students modelling a health-tech venture. Wellness modelling only, not medical advice.

## How it works

Each fictional twin holds daily readings: resting heart rate, HRV, sleep, steps, weight and stress. A forecasting model draws the trends, a readiness score and a 30-day forecast band, and what-if levers show how changes to sleep and activity would shift them. Beside it, an editable Business Model Canvas saves as you type, and a unit economics model works out LTV, CAC payback and a 36-month subscriber and cash projection.

## Built with

| | |
|---|---|
| **Languages** | JavaScript (JSX), SQL, CSS |
| **Tools** | Next.js 15 (App Router), React 19, Server Actions, Route Handlers, Neon Postgres (pg), shared @pillar/core package (sign-in, database, SVG charts), Vercel, forecasting model, SVG charts |
| **Architecture** | Browser → Next.js 15 App Router on Vercel (React Server Components and Server Actions) → digital twin forecasting and unit economics model → shared core: hashed cookie session tokens, scrypt-hashed passwords, activity log and owner view → Neon Postgres (own table prefix) |

## Accessibility and quality

- Every field has a name a screen reader reads out, including the fields inside tables.
- A "Skip to content" link, a clear keyboard focus ring, and dialogs that keep focus inside until you close them.
- Text colours meet contrast guidelines, and buttons are at least 40 px tall on phones.
- Loading, error and "page not found" screens, so nothing ever shows a blank page.
- A share image and preview text for links posted in chats and social apps.
- Security headers (HSTS, no-sniff, frame and referrer rules) on every response.

## Accounts, owner view and your data

- **Accounts.** Email and password sign-up (scrypt with a salt per password), or one tap on the shared demo account. The session cookie holds a random 32-byte token and the database keeps only its SHA-256 hash; sessions last 30 days. Wrong passwords are limited per email (5) and per address (20) in 15 minutes, counted in Postgres.
- **Your records only.** Every API route needs a signed-in account and looks records up together with the account's id, so nobody can read or change someone else's rows (a test checks every route for this).
- **Your account** (`/account`): change your name, download everything you saved (one JSON file, or a CSV per table), see your recent activity, sign out other devices, or delete the account and all its data.
- **Owner view** (`/admin`): accounts with their role, records and last visit, recent activity across the app, rows per table and data-health checks (database response time, demo freshness, old sessions, sign-in lockouts). Owners can change roles. The demo account sees a read-only version with every other person's name and email hidden.
- **Activity log.** Every sign-in, sign-out and change through the API is written to `vp_activity` (what and when, never passwords, tokens or form contents). The newest 500 entries per account are kept, for 90 days.
- **When the database is away,** the sign-in page and every save say so plainly instead of failing silently, and requests time out after 25 seconds with a clear message.

### Colour

One primary button colour (the brand, solid, with white text at 4.5:1 contrast or better), green only for done or confirmed, amber for pending or needs a look, red only for errors and delete buttons, and calm white or grey for everything else. A test checks every brand colour against these rules. Brand colour moved from crimson `#be123c` to raspberry pink `#be185d` (and `#9f1239` → `#9d174d`), so the main buttons no longer look like error messages on a health app.

### Data model

Shared tables: `vp_users` (email, name, password hash, `role` = member or owner, last seen), `vp_sessions` (token hash, expiry), `vp_login_attempts` and `vp_activity`. This app's own tables, each tied to an account:

| Table | Holds |
|---|---|
| `vp_twins` | Digital twins |
| `vp_readings` | Daily readings |
| `vp_canvas` | Venture canvas |
| `vp_models` | Economic models |

### API

| Method | Path | Who |
|---|---|---|
| GET, PUT | `/api/canvas` | signed in, own records only |
| GET | `/api/health` | public |
| GET, POST | `/api/models` | signed in, own records only |
| PATCH, DELETE | `/api/models/:id` | signed in, own records only |
| GET | `/api/models/:id/project` | signed in, own records only |
| DELETE | `/api/readings/:id` | signed in, own records only |
| GET, POST | `/api/twins` | signed in, own records only |
| PATCH, DELETE | `/api/twins/:id` | signed in, own records only |
| GET | `/api/twins/:id/export` | signed in, own records only |
| POST | `/api/twins/:id/readings` | signed in, own records only |
| GET | `/api/account/export?format=json` or `?format=csv&table=<name>` | signed in, own records only |

## Outcome

A concept: every company, person and figure is fictional, and it models wellness, not medical advice. It shows how I'd test a health-tech venture's product and numbers before building it for real.

## Checks

`npm run lint`, `npm run format:check`, `npm run typecheck` (JSDoc type check) and `npm test` (unit tests of the calculations and of sign-in) run anywhere.
`npm run build && npm run test:smoke` starts the app against a Postgres `DATABASE_URL` and opens every page.
GitHub Actions runs all of these on every push.

## Run it on your own computer

You need Node.js 20 or newer and a Postgres database (a free Neon one works).

```bash
npm install
cp .env.example .env.local    # then put your connection string in it
npx next dev -p 3106
```

Open http://localhost:3106 and press **Explore the demo account**. The app creates its own tables on first use and builds the demo account the first time someone opens it.

## Deploy on Vercel + Neon

1. In Neon, create a project, press **Connect**, turn on **Connection pooling** and copy the connection string (the host has `-pooler` in it).
2. In Vercel, import this repository as a new project. Leave **Root Directory** empty; Next.js is detected automatically.
3. Add one environment variable, `DATABASE_URL`, with the Neon string, and deploy.

Sign-in uses the database, so no other key is needed. Optionally, set `ADMIN_EMAILS` (comma-separated account emails) to choose who gets the owner view. Optionally, set `ADMIN_EMAILS` (comma-separated account emails) to choose who gets the owner view. The app's tables have their own prefix, so it can share a database with my other apps.

## Code layout

```
app/              pages, server actions and API routes (Next.js App Router)
components/       this app's React components
lib/              this app's logic and database helpers
packages/core/    shared core: sign-in, database helper, charts, formatting and styles
```

`packages/core` is the same small library all ten of my data and venture apps use, copied in so this repo stands alone.

## Licence

All rights reserved. Copyright (c) 2026 Tajé Pierre André Thomas. The code is published so people can read it; copying, modifying, distributing or using it needs his written permission. See [LICENSE](LICENSE).
