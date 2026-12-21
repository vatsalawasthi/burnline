-- Burnline Postgres schema (Supabase)
-- Run this once in the Supabase SQL Editor before deploying.

create table if not exists public.reports (
  slug text primary key,
  created_at timestamptz not null default now(),
  -- Public snapshot contains NO email and NO company name.
  workload_lines jsonb not null,
  result_summary jsonb not null,
  meterline_discount_pct numeric not null default 20,
  enabled_levers jsonb not null
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,
  intent text not null check (intent in ('save_report', 'book_call', 'price_alert')),
  report_slug text references public.reports(slug) on delete set null,
  projected_monthly_savings numeric not null default 0,
  current_monthly_spend numeric not null default 0,
  ip_hash text
);

create index if not exists leads_email_idx on public.leads (email);
create index if not exists leads_created_at_idx on public.leads (created_at desc);

create table if not exists public.daily_llm_usage (
  usage_date date primary key,
  spent_usd numeric(10, 6) not null default 0,
  request_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.rate_limit_events (
  id bigserial primary key,
  bucket text not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists rate_limit_lookup_idx
  on public.rate_limit_events (bucket, ip_hash, created_at desc);

-- Lock down direct browser access; all reads/writes go through Next.js server routes
-- using SUPABASE_SERVICE_ROLE_KEY.
alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.daily_llm_usage enable row level security;
alter table public.rate_limit_events enable row level security;

-- Ensure the server-side service_role key has full access regardless of default project grants.
grant usage on schema public to service_role;
grant all on table public.reports, public.leads, public.daily_llm_usage, public.rate_limit_events to service_role;
grant usage, select on all sequences in schema public to service_role;
