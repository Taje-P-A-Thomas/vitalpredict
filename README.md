# VitalPredict

![CI](https://github.com/Taje-P-A-Thomas/vitalpredict/actions/workflows/ci.yml/badge.svg)

A wellness digital twin with trends, a 30-day forecast and what-if levers, paired with a Business Model Canvas and unit economics.

**Live demo:** https://taje-vitalpredict.vercel.app  
**Portfolio pillar:** Ventures & Strategy  
**More of my work:** [all projects](https://github.com/Taje-P-A-Thomas?tab=repositories)

![Screenshot](docs/screenshot.jpg)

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
| **Architecture** | Browser → Next.js 15 App Router on Vercel (React Server Components and Server Actions) → digital twin forecasting and unit economics model → shared core: cookie sessions with scrypt-hashed passwords → Neon Postgres (own table prefix) |

## Accessibility and quality

- Every field has a name a screen reader reads out, including the fields inside tables.
- A "Skip to content" link, a clear keyboard focus ring, and dialogs that keep focus inside until you close them.
- Text colours meet contrast guidelines, and buttons are at least 40 px tall on phones.
- Loading, error and "page not found" screens, so nothing ever shows a blank page.
- A share image and preview text for links posted in chats and social apps.
- Security headers (HSTS, no-sniff, frame and referrer rules) on every response.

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

Sign-in uses the database, so no other key is needed. The app's tables have their own prefix, so it can share a database with my other apps.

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
