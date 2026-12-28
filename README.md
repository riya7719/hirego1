# KaamJawal MVP

Next.js 16 + Supabase, installable as a phone app (PWA).

## Run locally
```
npm install
npm run dev        # http://localhost:3000
```
Copy `.env.example` to `.env.local` and fill in your Supabase values. `.env.local` is gitignored: never commit it.

## Database
`schema.sql` is already applied to the Supabase project. Re-run it in the Supabase SQL editor if you reset the DB.
Email confirmation is OFF (login = mobile number + password, or Google).
Google login: Supabase → Authentication → Providers → Google holds the client ID and secret (never in this repo). A new site address must be added to Supabase → Authentication → URL Configuration.

## Deploy (Vercel, free)
1. Push this `app` folder to GitHub.
2. vercel.com → New Project → import repo → add the two env vars above → Deploy.
3. Open the URL on an Android phone → "Install app" button (or Chrome menu → Install app). iPhone: Share → Add to Home Screen.

## Pages
- `/` landing · `/login` register/login · `/onboard` pick role + details · `/profile` edit
- Worker: `/jobs` (filters: area, work type, my skills, women-safe) · `/my` applications, call/WhatsApp after shortlist
- Employer: `/employer` dashboard + applicants (shortlist/reject, call/WhatsApp) · `/post` post job

## Check
`node --env-file=.env.local scripts/flow-test.mjs` — signs up 4 test users, runs post → apply → shortlist and the security rules, then deletes them.
