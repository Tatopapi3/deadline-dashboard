# Deadline Dashboard

A personal deadline tracker: urgency colours, categories, recurring deadlines, browser reminders. Data stays in your browser (localStorage).

## AI features

- **Quick add**: type "renew passport by March 3, remind me a week before" and Claude fills in the form. You confirm before anything is saved.
- **Plan my week**: Claude reads your open deadlines (titles, categories, notes, dates) and suggests what to do first.

Both send only what you click on, one request at a time, and nothing is stored server-side.

```bash
cp .env.example .env.local   # then set ANTHROPIC_API_KEY
npm install
npm run dev
```

Optional: `ANTHROPIC_MODEL` (default `claude-haiku-5-5`). Both routes are rate limited per IP.
