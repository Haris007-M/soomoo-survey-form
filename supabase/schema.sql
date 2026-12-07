-- Run this in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to run again: it only creates what is missing and refreshes the view.

create table if not exists public.survey_responses (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text,
  city        text,
  age         text not null,
  -- Men-only survey: always 'Male'. Kept so older rows and tables still fit.
  gender      text not null default 'Male',
  size        text not null,
  -- Liked products:
  -- [{ "productId": "p1", "colors": ["Black", "Navy"], "price": "Rs 3,000 - 5,000" }, ...]
  choices     jsonb not null default '[]'::jsonb,
  shop_where  text not null,
  frequency   text not null,
  priority    text not null,
  feedback    text
);

-- For tables created with the first version of this file.
alter table public.survey_responses alter column gender set default 'Male';

create index if not exists survey_responses_created_at_idx
  on public.survey_responses (created_at);

-- Lock the table down. The Next.js server uses the service_role key, which
-- bypasses RLS, so no public policies are needed. Nobody can read or write
-- this table with the public anon key.
alter table public.survey_responses enable row level security;

-- Optional: one row per liked product + colour, handy for analysing in the
-- Supabase Table Editor or exporting to Excel. A product liked in 3 colours
-- gives 3 rows. Also reads older rows saved with a single "color".
drop view if exists public.survey_choices;
create view public.survey_choices
with (security_invoker = true) as
select
  r.id            as response_id,
  r.created_at,
  r.age,
  r.size,
  r.city,
  c->>'productId' as product_id,
  col.color,
  c->>'price'     as price
from public.survey_responses r
cross join lateral jsonb_array_elements(r.choices) as c
cross join lateral jsonb_array_elements_text(
  case
    when jsonb_typeof(c->'colors') = 'array' then c->'colors'
    when c ? 'color' then jsonb_build_array(c->'color')
    else '[]'::jsonb
  end
) as col(color);
