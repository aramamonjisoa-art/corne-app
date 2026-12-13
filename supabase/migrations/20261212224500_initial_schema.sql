-- Corne V1 data model.
--
-- A work (the book as an idea) has editions (a given printing, ebook or audio).
-- Each time you read an edition, a reading is created: re-reads are separate
-- readings. A reading holds its status, rating and review, and is made of
-- reading sessions (progress updates). Lists (TBR, wishlist, interested) are
-- kept apart from statuses. Every row belongs to one user and row level
-- security keeps it private to that user.

-- Enums -----------------------------------------------------------------------

create type public.reading_status as enum (
  'to_start',
  'reading',
  'paused',
  'abandoned',
  'finished'
);

create type public.edition_format as enum ('paper', 'ebook', 'audio');

create type public.book_source as enum ('google_books', 'open_library', 'manual', 'goodreads_import');

-- Shared trigger to keep updated_at current -----------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Series ----------------------------------------------------------------------

create table public.series (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Works -----------------------------------------------------------------------

create table public.works (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  authors text[] not null default '{}',
  description text,
  genres text[] not null default '{}',
  series_id uuid references public.series (id) on delete set null,
  -- Allows 1, 2, 2.5 (novellas between volumes)...
  series_position numeric(6, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Editions --------------------------------------------------------------------

create table public.editions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  work_id uuid not null references public.works (id) on delete cascade,
  format public.edition_format not null default 'paper',
  isbn_13 text check (isbn_13 ~ '^[0-9]{13}$'),
  isbn_10 text check (isbn_10 ~ '^[0-9]{9}[0-9X]$'),
  publisher text,
  published_date text,
  language text,
  page_count integer check (page_count > 0),
  -- Length of an audiobook, in minutes.
  duration_minutes integer check (duration_minutes > 0),
  cover_url text,
  source public.book_source not null default 'manual',
  source_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Readings (one per read; a re-read is a new reading) -------------------------

create table public.readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  edition_id uuid not null references public.editions (id) on delete cascade,
  status public.reading_status not null default 'to_start',
  started_on date,
  finished_on date,
  abandon_reason text,
  -- Rating from 0 to 5 stars in quarter-star steps, stored as 0 to 20.
  rating smallint check (rating between 0 and 20),
  -- Sub-criteria ratings (plot, style, characters...), shown from V2.
  rating_details jsonb not null default '{}',
  review text,
  -- Part of the review hidden behind "tap to reveal".
  review_spoiler text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (finished_on is null or started_on is null or finished_on >= started_on)
);

-- Reading sessions (progress updates) -----------------------------------------

create table public.reading_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reading_id uuid not null references public.readings (id) on delete cascade,
  occurred_at timestamptz not null default now(),
  -- Progress reached at the end of the session: a page or a percentage.
  page_reached integer check (page_reached >= 0),
  percent_reached numeric(5, 2) check (percent_reached between 0 and 100),
  pages_read integer check (pages_read >= 0),
  duration_minutes integer check (duration_minutes >= 0),
  created_at timestamptz not null default now(),
  check (page_reached is not null or percent_reached is not null)
);

-- Lists (separate from statuses) ----------------------------------------------

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  -- 'interested', 'tbr' and 'wishlist' for the built-in lists; null for custom lists (V2).
  system_key text check (system_key in ('interested', 'tbr', 'wishlist')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, system_key)
);

create table public.list_items (
  list_id uuid not null references public.lists (id) on delete cascade,
  work_id uuid not null references public.works (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (list_id, work_id)
);

-- Yearly goals ----------------------------------------------------------------

create table public.reading_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  year smallint not null check (year between 2000 and 2100),
  target_books integer not null check (target_books > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, year)
);

-- updated_at triggers ---------------------------------------------------------

create trigger series_updated_at before update on public.series
  for each row execute function public.set_updated_at();
create trigger works_updated_at before update on public.works
  for each row execute function public.set_updated_at();
create trigger editions_updated_at before update on public.editions
  for each row execute function public.set_updated_at();
create trigger readings_updated_at before update on public.readings
  for each row execute function public.set_updated_at();
create trigger lists_updated_at before update on public.lists
  for each row execute function public.set_updated_at();
create trigger reading_goals_updated_at before update on public.reading_goals
  for each row execute function public.set_updated_at();

-- Indexes ---------------------------------------------------------------------

create index series_user_id_idx on public.series (user_id);
create index works_user_id_idx on public.works (user_id);
create index works_series_id_idx on public.works (series_id);
create index editions_user_id_idx on public.editions (user_id);
create index editions_work_id_idx on public.editions (work_id);
create index editions_isbn_13_idx on public.editions (user_id, isbn_13);
create index readings_user_id_status_idx on public.readings (user_id, status);
create index readings_edition_id_idx on public.readings (edition_id);
create index reading_sessions_user_id_occurred_at_idx on public.reading_sessions (user_id, occurred_at);
create index reading_sessions_reading_id_idx on public.reading_sessions (reading_id);
create index lists_user_id_idx on public.lists (user_id);
create index list_items_user_id_idx on public.list_items (user_id);
create index list_items_work_id_idx on public.list_items (work_id);

-- Row level security: each user sees and changes only their own rows ----------

alter table public.series enable row level security;
alter table public.works enable row level security;
alter table public.editions enable row level security;
alter table public.readings enable row level security;
alter table public.reading_sessions enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.reading_goals enable row level security;

create policy "Own series" on public.series for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own works" on public.works for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own editions" on public.editions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own readings" on public.readings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own reading sessions" on public.reading_sessions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own lists" on public.lists for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own list items" on public.list_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own reading goals" on public.reading_goals for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Built-in lists for every new account ----------------------------------------

create or replace function public.create_default_lists()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.lists (user_id, name, system_key, position) values
    (new.id, 'Intéressé', 'interested', 0),
    (new.id, 'PAL', 'tbr', 1),
    (new.id, 'Wishlist', 'wishlist', 2);
  return new;
end;
$$;

revoke execute on function public.create_default_lists() from public, anon, authenticated;

create trigger on_auth_user_created_default_lists
  after insert on auth.users
  for each row execute function public.create_default_lists();
