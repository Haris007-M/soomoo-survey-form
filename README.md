# Jackets, Hoodies & Coats Survey

Next.js (App Router, TypeScript) survey. Answers are stored in **Supabase**.

- `/` — the survey
- `/admin` — results dashboard

## Setup

1. **Create the table.** In your Supabase project open **SQL Editor → New query**,
   paste the contents of `supabase/schema.sql` and click **Run**.
2. **Add your keys.** Copy `.env.example` to `.env.local` and fill in
   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
   (Supabase → **Project Settings → API**).
3. **Install and run.**

```
npm install
npm run dev
```

Open http://localhost:3000. Restart `npm run dev` after changing `.env.local`.

## Where things are

- `lib/survey.ts` — products, colours, price ranges, questions (edit here)
- `public/products/` — product photos
- `app/page.tsx` — survey form
- `app/admin/page.tsx` — results dashboard
- `app/api/responses/route.ts` — saves / reads answers (Supabase)
- `lib/supabase.ts` — server-side Supabase client
- `supabase/schema.sql` — table + `survey_choices` view

## Viewing the data in Supabase

- **Table Editor → survey_responses**: one row per person.
- **Table Editor → survey_choices** (view): one row per liked product, with the
  person's age, gender, size and city. Easy to filter or export as CSV.

## Security notes

- The `service_role` key is only used on the server (API route). Never put it in
  frontend code or commit `.env.local`.
- Row Level Security is on with no public policies, so the public `anon` key
  cannot read or write the table.
- `/admin` and `GET /api/responses` have no password: anyone who knows the
  address can see the results.

## Hosting

Works on Vercel or any Node host. Add `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` as environment variables in the host's settings.
