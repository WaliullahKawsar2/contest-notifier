alter table public.contest_filters
  add column if not exists lc boolean not null default false,
  add column if not exists cc boolean not null default false,
  add column if not exists hr boolean not null default false;
