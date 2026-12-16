# Deadline Dashboard

**Everything that's due, in one place, ranked by how urgent it really is.** A personal deadline tracker with urgency colours, categories, recurring deadlines, browser reminders and two small Claude features: type a deadline the way you'd say it, and get a short plan for your week.

[![Live demo](https://img.shields.io/badge/live-deadline--dashboard--one.vercel.app-7c3aed?style=flat-square)](https://deadline-dashboard-one.vercel.app)
![Next.js](https://img.shields.io/badge/Next.js_16-000?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_4-0ea5e9?style=flat-square&logo=tailwindcss&logoColor=white)

**Live demo: https://deadline-dashboard-one.vercel.app** (no sign-up; your data stays in your browser)

| Light | Dark | Mobile |
| --- | --- | --- |
| ![Dashboard, light theme](docs/screenshots/dashboard-light.png) | ![Dashboard, dark theme](docs/screenshots/dashboard-dark.png) | ![Dashboard on a phone](docs/screenshots/dashboard-mobile.png) |

<sub>Screenshots use sample deadlines.</sub>

## The problem

Bills, renewals, school work and subscriptions end up in five different places (calendar, email, sticky notes, memory). Nothing tells you which one to deal with *first*. This puts every deadline on one page, colours it by how close it is, and reminds you before it's late. It is built for one person managing their own life, so there is no account, no team features and no server database.

## Features

- **Urgency at a glance**: each deadline is Overdue, Due Today (within 24 hours), Due Soon (within 3 days), This Week, or Upcoming, with a colour accent and a live "3 days left" / "5h overdue" label. A headline sums it up ("2 overdue. 7 open, 5 this week.").
- **Summary cards** (Active, Due Today, This Week, Overdue) that double as quick filters.
- **Filter and sort**: Active / Done / All, category chips, urgency filter, and sorting by due date (either way), recently added, category or title.
- **Categories**: Bills, Subscriptions, School, Work, Personal and Renewal by default, plus any custom category you type.
- **Recurring deadlines**: daily, weekly, monthly or yearly. Completing one creates the next occurrence.
- **Reminders**: pick 0, 1, 3 or 7 days before; uses the browser Notification API (opt in with the "Enable" banner).
- **Quick add (Claude)**: type `renew passport by March 3, remind me a week before`; Claude fills the form and you confirm before anything is saved. It resolves relative dates ("friday", "in 2 weeks") from your local time and only writes notes you actually stated.
- **Plan my week (Claude)**: reads your open deadlines and returns a headline plus at most four focus items, each with a reason and a concrete "when".
- Light and dark theme, responsive layout.

## How it works

```
Browser ── React UI ── localStorage ("pdd-deadlines-v1")   ← all deadline data lives here
   │
   └── only when you click an AI button
        ├── POST /api/quick-add   one sentence + your category names + local time
        └── POST /api/plan        titles, categories, dates, short notes of open deadlines (max 40)
                 │
                 └── Next.js route → Anthropic Messages API (one tool call, structured result)
```

- Deadlines are stored through a small `DeadlineService` interface (`lib/storage.ts`), implemented with `localStorage` today. It is written so a Supabase implementation could replace it later.
- The AI routes ask Claude to answer by calling a single tool with a JSON schema, then validate and clamp every field server-side (dates must match `YYYY-MM-DDTHH:mm`, categories ≤ 40 chars, recurrence and reminder values from fixed lists) before returning anything to the UI.
- The routes need no sign-in, so they are bounded: input length caps, and a per-IP fixed-window rate limit (Quick add 20/hour, Plan 12/hour). Nothing is stored server-side.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · `@anthropic-ai/sdk` · deployed on Vercel.

## Getting started

Requires Node.js 20+.

```bash
git clone https://github.com/Tatopapi3/deadline-dashboard.git
cd deadline-dashboard
npm install
cp .env.example .env.local   # optional: set ANTHROPIC_API_KEY to enable the two AI features
npm run dev                  # http://localhost:3000
```

Without an API key the whole tracker works; the two AI routes just answer "AI isn't configured on this deployment."

Other scripts: `npm run build`, `npm run start`.

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | For AI features | Server-side key for Quick add and Plan my week. Never sent to the browser. |
| `ANTHROPIC_MODEL` | No | Defaults to `claude-haiku-5-5` (small and fast, since both features return a few fields). |

## Project structure

```
app/
  page.tsx              dashboard (state, filtering, sorting)
  api/quick-add/        sentence → structured deadline draft
  api/plan/             open deadlines → prioritised plan
components/             Header, SummaryCards, FilterBar, DeadlineCard, DeadlineForm, QuickAdd, AiPlan
hooks/                  useDeadlines (CRUD + recurrence), useNotifications (reminder timers)
lib/                    types, urgency rules, recurrence, storage, ai (tool-call helper), apiGuard (limits)
```

## Deploying

Import the repo into Vercel (framework preset: Next.js), add `ANTHROPIC_API_KEY` under Environment Variables, and deploy. Merges to `main` redeploy automatically.

## Known limitations and roadmap

- **Data is per browser.** Clearing site data deletes your deadlines and nothing syncs between devices. A Supabase-backed `DeadlineService` (accounts + sync) is the natural next step.
- **Reminders only fire while the page is open** (they are in-page timers using the Notification API, not push notifications).
- **The rate limiter is in-memory**, so on serverless each warm instance keeps its own counts. It slows down abuse but isn't a global quota; a shared store (Upstash/Redis or a database table) would fix that.
- No automated tests yet.
- Ideas: calendar (.ics) export, email/push reminders, snooze.

## Built by

**Juan Fernandez**, AI Product Engineer.
Live app: [deadline-dashboard-one.vercel.app](https://deadline-dashboard-one.vercel.app) · Code: [github.com/Tatopapi3/deadline-dashboard](https://github.com/Tatopapi3/deadline-dashboard) · Portfolio: [juanfernandez-portfolio.vercel.app](https://juanfernandez-portfolio.vercel.app)
