-- =============================================================================
-- Migration: 001_initial_schema.sql
-- Project:   AI Travel Growth Toolkit
-- Description: Creates all core tables, enums, indexes and Row Level Security
--              policies. Designed for Supabase (PostgreSQL 15+).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. EXTENSIONS
-- ---------------------------------------------------------------------------
create extension if not exists "uuid-ossp";   -- uuid_generate_v4()
create extension if not exists "pgcrypto";    -- gen_random_uuid()


-- ---------------------------------------------------------------------------
-- 1. ENUM TYPES
-- ---------------------------------------------------------------------------
-- Subscription tier
do $$ begin
  create type subscription_tier as enum ('free', 'pro', 'agency');
exception
  when duplicate_object then null;
end $$;

-- Subscription status (mirrors Stripe statuses)
do $$ begin
  create type subscription_status as enum (
    'active',
    'trialing',
    'past_due',
    'canceled',
    'incomplete',
    'incomplete_expired',
    'unpaid'
  );
exception
  when duplicate_object then null;
end $$;

-- Document processing status
do $$ begin
  create type document_status as enum ('pending', 'processing', 'completed', 'failed');
exception
  when duplicate_object then null;
end $$;


-- ---------------------------------------------------------------------------
-- 2. TABLES
-- ---------------------------------------------------------------------------

-- 2a. USERS
--     Extends Supabase auth.users via FK on id.
--     One row is created for every registered user (via a trigger or the app).
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id                uuid        primary key references auth.users (id) on delete cascade,
  email             text        not null unique,
  agency_name       text        not null default '',
  stripe_customer_id text       unique,
  created_at        timestamptz not null default now()
);

comment on table  public.users is 'Public profile data for each authenticated user / agency.';
comment on column public.users.id is 'Matches auth.users.id — set by Supabase Auth.';
comment on column public.users.stripe_customer_id is 'Stripe customer id, populated on first checkout.';


-- 2b. SUBSCRIPTIONS
--     One row per user — tracks their billing tier and credit usage.
-- ---------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id                  uuid               primary key default gen_random_uuid(),
  user_id             uuid               not null unique references public.users (id) on delete cascade,
  tier                subscription_tier  not null default 'free',
  status              subscription_status not null default 'active',
  credits_used        integer            not null default 0 check (credits_used >= 0),
  credits_limit       integer            not null default 10  check (credits_limit >= 0),
  stripe_subscription_id text            unique,
  current_period_end  timestamptz,
  created_at          timestamptz        not null default now(),
  updated_at          timestamptz        not null default now()
);

comment on table  public.subscriptions is 'Billing tier and credit quota per user.';
comment on column public.subscriptions.credits_used is 'Number of AI extraction credits consumed in the current period.';
comment on column public.subscriptions.credits_limit is 'Maximum extraction credits allowed for the current tier.';


-- 2c. DOCUMENTS
--     Tracks each passport / document upload through the AI extraction pipeline.
-- ---------------------------------------------------------------------------
create table if not exists public.documents (
  id                uuid            primary key default gen_random_uuid(),
  user_id           uuid            not null references public.users (id) on delete cascade,
  status            document_status not null default 'pending',
  extracted_data    jsonb,
  original_file_url text,
  created_at        timestamptz     not null default now(),
  updated_at        timestamptz     not null default now()
);

comment on table  public.documents is 'One row per uploaded document; holds AI-extracted passport data.';
comment on column public.documents.extracted_data is 'Structured JSON matching the OpenAI passport_extraction schema.';
comment on column public.documents.original_file_url is 'Temporary Supabase Storage URL — deleted by the worker after processing.';


-- 2d. MARKETING_LOGS
--     Stores every AI-generated marketing content request.
-- ---------------------------------------------------------------------------
create table if not exists public.marketing_logs (
  id                uuid        primary key default gen_random_uuid(),
  user_id           uuid        not null references public.users (id) on delete cascade,
  prompt_type       text        not null,
  generated_content text        not null,
  created_at        timestamptz not null default now()
);

comment on table  public.marketing_logs is 'Audit log for AI-generated marketing content per user.';


-- ---------------------------------------------------------------------------
-- 3. INDEXES
-- ---------------------------------------------------------------------------
create index if not exists idx_subscriptions_user_id    on public.subscriptions (user_id);
create index if not exists idx_documents_user_id        on public.documents     (user_id);
create index if not exists idx_documents_status         on public.documents     (status);
create index if not exists idx_marketing_logs_user_id   on public.marketing_logs (user_id);
create index if not exists idx_documents_created_at     on public.documents     (created_at desc);
create index if not exists idx_marketing_logs_created_at on public.marketing_logs (created_at desc);


-- ---------------------------------------------------------------------------
-- 4. UPDATED_AT TRIGGER
--     Automatically keeps updated_at current on any row update.
-- ---------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger set_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.handle_updated_at();

create or replace trigger set_documents_updated_at
  before update on public.documents
  for each row execute function public.handle_updated_at();


-- ---------------------------------------------------------------------------
-- 5. NEW USER TRIGGER
--     When Supabase Auth creates a new user, automatically insert a matching
--     row in public.users and a default 'free' subscription row.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Create the public profile
  insert into public.users (id, email, agency_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'agency_name', '')
  )
  on conflict (id) do nothing;

  -- Seed a free-tier subscription
  insert into public.subscriptions (user_id, tier, credits_limit)
  values (new.id, 'free', 10)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Attach to Supabase's internal auth.users table
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();


-- ---------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS)
--     All tables are locked down. Users may only read and write their own data.
--     The service-role key (used by NestJS backend) bypasses RLS entirely.
-- ---------------------------------------------------------------------------

-- 6a. USERS table
alter table public.users enable row level security;

create policy "users: select own row"
  on public.users for select
  using ( auth.uid() = id );

create policy "users: insert own row"
  on public.users for insert
  with check ( auth.uid() = id );

create policy "users: update own row"
  on public.users for update
  using  ( auth.uid() = id )
  with check ( auth.uid() = id );

-- Prevent self-deletion through the API — handled only by Supabase Auth
-- (no DELETE policy intentionally)


-- 6b. SUBSCRIPTIONS table
alter table public.subscriptions enable row level security;

create policy "subscriptions: select own row"
  on public.subscriptions for select
  using ( auth.uid() = user_id );

-- Users cannot INSERT/UPDATE subscriptions directly — only the NestJS/Stripe
-- webhook (service-role) writes to this table.


-- 6c. DOCUMENTS table
alter table public.documents enable row level security;

create policy "documents: select own rows"
  on public.documents for select
  using ( auth.uid() = user_id );

create policy "documents: insert own rows"
  on public.documents for insert
  with check ( auth.uid() = user_id );

create policy "documents: update own rows"
  on public.documents for update
  using  ( auth.uid() = user_id )
  with check ( auth.uid() = user_id );

create policy "documents: delete own rows"
  on public.documents for delete
  using ( auth.uid() = user_id );


-- 6d. MARKETING_LOGS table
alter table public.marketing_logs enable row level security;

create policy "marketing_logs: select own rows"
  on public.marketing_logs for select
  using ( auth.uid() = user_id );

create policy "marketing_logs: insert own rows"
  on public.marketing_logs for insert
  with check ( auth.uid() = user_id );

-- Logs are read-only once created — no UPDATE/DELETE policies.


-- ---------------------------------------------------------------------------
-- 7. GRANT PERMISSIONS
--     anon  role  → no direct table access (everything is blocked by RLS)
--     authenticated role → uses the RLS policies above
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.users          to authenticated;
grant select                          on public.subscriptions  to authenticated;
grant select, insert, update, delete  on public.documents      to authenticated;
grant select, insert                  on public.marketing_logs to authenticated;

-- service_role bypasses RLS automatically; no extra grants needed.
