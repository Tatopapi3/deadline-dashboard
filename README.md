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

<p align="center"><img src="docs/screenshots/quick-add-form.png" alt="Quick add result: the form is pre-filled and shows what Claude understood" width="640"></p>

<p align="center"><img src="docs/screenshots/snooze-menu.png" alt="The snooze menu on a deadline card: 10 minutes, 1 hour, tomorrow morning" width="640"></p>

## The problem

Bills, renewals, school work and subscriptions end up in five different places (calendar, email, sticky notes, memory). Nothing tells you which one to deal with *first*. This puts every deadline on one page, colours it by how close it is, and reminds you before it's late. It is built for one person managing their own life, so there is no account, no team features and no server database.

## Features

- **Urgency at a glance**: each deadline is Overdue, Due Today (later today), Due Soon (within 3 days), This Week, or Upcoming, with a colour accent from a colour-blind-safe palette plus an icon and a live "3 days left" / "5h overdue" label (colour is never the only signal). A "Needs you now" card at the top counts down to the most pressing deadline. The summary counts use the same rules as the lists they open.
- **Summary cards** (Active, Due Today, This Week, Overdue) that double as quick filters.
- **Filter and sort**: Active / Done / All, category chips, urgency filter, and sorting by due date (either way), recently added, category or title.
- **Categories**: Bills, Subscriptions, School, Work, Personal and Renewal by default, plus any custom category you type.
- **Recurring deadlines**: daily, weekly, monthly or yearly. Completing one creates the next occurrence, keeping the day of the month (Jan 31 repeats on Feb 28, then Mar 31) and the wall-clock time across daylight saving. Completing a long-overdue one skips occurrences already in the past.
- **Reminders**: pick 0, 1, 3 or 7 days before; uses the browser Notification API (opt in with the "Enable" banner). When a reminder fires you also get an in-page toast.
- **Snooze**: from the toast or the bell menu on a card, postpone a reminder by 10 minutes, 1 hour or until tomorrow 09:00. Snoozes are saved, survive a reload, show as a chip on the card, and are cleared if you change the due date or reminder lead time.
- **Calendar export**: "Export .ics" downloads every open deadline as an iCalendar (RFC 5545) file you can import into Google Calendar, Apple Calendar or Outlook. Timed deadlines are 30-minute events at your local time; a deadline due at exactly 00:00 becomes an all-day event; repeats become an `RRULE`; the reminder lead time becomes an alarm.
- **Quick add (Claude)**: type `renew passport by March 3, remind me a week before`; Claude fills the form and you confirm before anything is saved. It resolves relative dates ("friday", "in 2 weeks") from your local time and only writes notes you actually stated.
- **Plan my week (Claude)**: reads your open deadlines and returns a headline plus at most four focus items, each with a reason and a concrete "when".
- Light and dark theme, responsive layout, keyboard-friendly menus and labelled controls (axe-core clean in both themes).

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

- Stored data is validated on read: corrupt JSON, a non-list value or malformed records never crash the app (bad records are skipped, old ones get defaults), and the sample deadlines are added on the first visit only.
- Deadlines are stored through a small `DeadlineService` interface (`lib/storage.ts`), implemented with `localStorage` today. It is written so a Supabase implementation could replace it later.
- The AI routes ask Claude to answer by calling a single tool with a JSON schema, then validate and clamp every field server-side (dates must be a real `YYYY-MM-DDTHH:mm` (Feb 31 is rejected, not rolled into March), categories ≤ 40 chars, recurrence and reminder values from fixed lists) before returning anything to the UI.
- The routes need no sign-in, so they are bounded: input length caps, and a per-IP fixed-window rate limit (Quick add 20/hour, Plan 12/hour). Nothing is stored server-side.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · `@anthropic-ai/sdk` · deployed on Vercel.

## Getting started

Requires Node.js 22+ (CI runs on 22).

```bash
git clone https://github.com/Tatopapi3/deadline-dashboard.git
cd deadline-dashboard
npm install
cp .env.example .env.local   # optional: set ANTHROPIC_API_KEY to enable the two AI features
npm run dev                  # http://localhost:3000
```

Without an API key the whole tracker works; the two AI routes just answer "AI isn't configured on this deployment."

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm test`.

## Tests

```bash
npm test                     # Vitest: 100+ tests, no network (the Anthropic SDK is mocked)
TZ=Asia/Kolkata npm test     # the suite is timezone-aware: try other zones (default is America/New_York for DST cases)
npm run coverage
```

What is covered: urgency boundaries and summary counts; recurrence (month and year ends, leap years, DST, skipping past occurrences); reminder scheduling and snooze rules (including the 24.8-day `setTimeout` limit); storage parsing, migration and seeding; the `.ics` generator (escaping, 75-octet UTF-8 folding, CRLF, all-day vs timed, `RRULE`, alarms, and a round trip through the `ical.js` parser); the AI helper and both API routes (validation, clamping, fallbacks, 429/502). CI (`.github/workflows/ci.yml`) runs lint and tests in three timezones, plus the production build.

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | For AI features | Server-side key for Quick add and Plan my week. Never sent to the browser. |
| `ANTHROPIC_MODEL` | No | Defaults to `claude-haiku-5-5` (small and fast, since both features return a few fields). |

## Project structure

```
app/
  page.tsx              dashboard (state, filtering, sorting, export)
  icon.svg              app and notification icon
  api/quick-add/        sentence → structured deadline draft
  api/plan/             open deadlines → prioritised plan
components/             Header, SummaryCards, FilterBar, DeadlineCard, SnoozeMenu, ReminderToasts, DeadlineForm, QuickAdd, AiPlan
hooks/                  useDeadlines (CRUD, recurrence, snooze), useNotifications (reminder timers + toasts)
lib/                    types, urgency + stats, recurrence, reminders (scheduling, snooze), storage, ics (calendar export), ai (tool-call helper), apiGuard (limits), localTime
tests/                  Vitest suites for all of the above
```

## Deploying

Import the repo into Vercel (framework preset: Next.js), add `ANTHROPIC_API_KEY` under Environment Variables, and deploy. Merges to `main` redeploy automatically.

## Known limitations and roadmap

- **Data is per browser.** Clearing site data deletes your deadlines and nothing syncs between devices. A Supabase-backed `DeadlineService` (accounts + sync) is the natural next step.
- **Reminders only fire while the page is open** (in-page timers with the Notification API and toasts, not push notifications), and only after you allow notifications. Snooze therefore also only counts while the page is open.
- **The rate limiter is in-memory**, so on serverless each warm instance keeps its own counts. It slows down abuse but isn't a global quota; a shared store (Upstash/Redis or a database table) would fix that.
- **Calendar export is a one-way snapshot.** Exported times are floating local times (they follow the calendar's timezone, which keeps repeats at the same hour across daylight saving). Monthly deadlines on the 29th or 30th and yearly ones on Feb 29 follow the RFC (months without that day are skipped) while the app itself clamps to the month end. Re-importing an updated export in some calendars creates duplicates, because completing a recurring deadline creates a new one with a new ID.
- No end-to-end browser tests in CI yet (the flows were checked manually in Chrome); component-level tests would be the next addition.
- Ideas: email/push reminders, subscribing to a live calendar feed, editing a single occurrence of a repeat.

## Built by

**Juan Fernandez**, AI Product Engineer.
Live app: [deadline-dashboard-one.vercel.app](https://deadline-dashboard-one.vercel.app) · Code: [github.com/Tatopapi3/deadline-dashboard](https://github.com/Tatopapi3/deadline-dashboard) · Portfolio: [juanfernandez-portfolio.vercel.app](https://juanfernandez-portfolio.vercel.app)
