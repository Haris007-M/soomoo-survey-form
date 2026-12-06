# Jackets, Hoodies & Coats Survey

One-page Next.js (App Router, TypeScript) survey with a live results dashboard.

## Run

```
npm install
npm run dev
```

Open http://localhost:3000 — use the **Survey** / **Results** tabs at the top.

## Where things are

- `lib/survey.ts` — products, colours, price ranges, questions (edit here)
- `public/products/` — product photos
- `app/page.tsx` — survey form + results page
- `app/api/responses/route.ts` — saves / reads answers
- `data/responses.json` — all answers (created on first submit)

## Note on hosting

Answers are saved to a local JSON file. That works on your PC or a VPS
(`npm run build && npm start`). Serverless hosts like Vercel do not keep files,
so for those you would need to swap the file for a database.
