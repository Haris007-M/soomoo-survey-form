-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Creates the table that stores every survey submission.

create table if not exists public.survey_responses (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text,
  city        text,
  age         text not null,
  gender      text not null,
  size        text not null,
  -- Liked products: [{ "productId": "p1", "color": "Black", "price": "Rs 3,000 - 5,000" }, ...]
  choices     jsonb not null default '[]'::jsonb,
  shop_where  text not null,
  frequency   text not null,
  priority    text not null,
  feedback    text
);

create index if not exists survey_responses_created_at_idx
  on public.survey_responses (created_at);

-- Lock the table down. The Next.js server uses the service_role key, which
-- bypasses RLS, so no public policies are needed. Nobody can read or write
-- this table with the public anon key.
alter table public.survey_responses enable row level security;

-- Optional: one row per liked product, handy for analysing in the Supabase
-- Table Editor or exporting to Excel.
create or replace view public.survey_choices
with (security_invoker = true) as
select
  r.id          as response_id,
  r.created_at,
  r.age,
  r.gender,
  r.size,
  r.city,
  c->>'productId' as product_id,
  c->>'color'     as color,
  c->>'price'     as price
from public.survey_responses r
cross join lateral jsonb_array_elements(r.choices) as c;
