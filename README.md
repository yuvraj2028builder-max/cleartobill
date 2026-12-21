# ClearToBill

Find invoice blockers before sending and track the next step. Built with Next.js, React, Tailwind CSS, and Drizzle ORM on PostgreSQL.

## Features

- Overview of invoices that need attention, are ready to send, or have follow-ups due
- Invoice readiness checks against buyer instructions
- Follow-up scheduling and reminder drafts
- Search, filters, and sorting across all invoices
- Workspace state saved to PostgreSQL and linked to the browser by a cookie

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

The app runs in **preview mode** out of the box: sample invoices load and the UI works, but changes are not saved.

### Enable saving (PostgreSQL)

1. Create a Postgres database (local, Neon, Supabase, Vercel Postgres, etc.).
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`.
3. Restart `npm run dev`.

The `bill_spaces` table is created automatically on the first request.

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import `yuvraj2028builder-max/cleartobill`.
3. (Optional) Under **Environment Variables**, add `DATABASE_URL` with a hosted Postgres connection string to enable saving.
4. Click **Deploy**.

Without `DATABASE_URL`, the build still succeeds and the site runs in preview mode with sample invoices. To persist workspaces on Vercel, use a pooled connection string (for example Neon's pooled URL).

## Check

- `GET /api/health` reports `{ "ok": true, "database": "not configured", "mode": "preview" }` when no database is set, or `{ "ok": true, "database": "connected" }` when Postgres is reachable.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |
