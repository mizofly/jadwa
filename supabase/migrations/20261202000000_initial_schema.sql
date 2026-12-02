-- JADWA initial schema: profiles, projects, analyses + Row Level Security.
-- Identity comes from Supabase Auth (auth.users); we never store passwords.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  preferred_language text not null default 'ar' check (preferred_language in ('en', 'ar')),
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null check (category in ('food', 'retail', 'services', 'education', 'crafts', 'tech', 'other')),
  currency text not null default 'SAR' check (currency in ('SAR', 'USD', 'EGP')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);
create index projects_user_id_idx on public.projects (user_id);

-- One row per run of the engine: the assumptions, the computed snapshot
-- (metrics + findings) and the score. Storing the whole snapshot keeps every
-- analysis immutable, so comparing runs over time cannot drift — the same
-- decision as storing each scan's findings in the graduation reference project.
create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  label text check (label is null or char_length(label) between 1 and 60),
  inputs jsonb not null,
  metrics jsonb not null,
  findings jsonb not null default '[]',
  score int not null check (score between 0 and 100),
  grade text not null check (grade in ('A', 'B', 'C', 'D', 'F')),
  issues int not null default 0,
  created_at timestamptz not null default now()
);
create index analyses_project_id_idx on public.analyses (project_id, created_at desc);
create index analyses_user_id_idx on public.analyses (user_id, created_at desc);

-- Keep updated_at current on edits.
create function public.set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- Create a profile automatically when a user signs up.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security: every table is locked down; users see only their rows.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.analyses enable row level security;

create policy "profiles: own row" on public.profiles
  for select using (id = auth.uid());
create policy "profiles: update own row" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "projects: own rows" on public.projects
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Analyses: readable by owner. Inserting requires owning the project too, so a
-- user cannot attach an analysis to someone else's project id.
create policy "analyses: read own" on public.analyses
  for select using (user_id = auth.uid());
create policy "analyses: insert for own project" on public.analyses
  for insert with check (
    user_id = auth.uid()
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );
create policy "analyses: delete own" on public.analyses
  for delete using (user_id = auth.uid());
