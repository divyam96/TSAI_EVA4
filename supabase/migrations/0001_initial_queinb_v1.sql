-- Queinb V1 Initial Schema, Indexes, and Row-Level Security (RLS) Policies
-- Strictly adheres to PDP.md V1:
--   - Continuous partitioned browsing events
--   - Context-preserved bookmarks with User Insight (NO AI summaries, NO Notion export)
--   - Two-tier visibility:
--       * Bookmark Entry: 'private' | 'project_level'
--       * Project: 'personal' (default) | 'private_group' | 'public'
--   - Project RBAC: Creator is default Admin; Admins manage visibility & members;
--     Added members can create/edit/delete only their own bookmarks;
--     Public projects are read-only for signed-in non-members.

-- Enable required extensions
create extension if not exists pgcrypto;

-- ============================================================================
-- 1. Custom Enum Types
-- ============================================================================

do $$ begin
  create type public.project_visibility as enum ('personal', 'private_group', 'public');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.bookmark_visibility as enum ('private', 'project_level');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_role as enum ('admin', 'member');
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. Tables
-- ============================================================================

-- Themes (top-level topical grouping owned by creator)
create table if not exists public.themes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Projects (default visibility = 'personal')
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  slug text not null unique check (char_length(trim(slug)) >= 1),
  visibility public.project_visibility not null default 'personal',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Project Members (creator auto-added as 'admin'; supports pre-signup email invites)
create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text not null check (char_length(trim(email)) >= 3),
  display_name text,
  role public.project_role not null default 'member',
  invited_at timestamptz not null default now(),
  constraint project_members_unique_email unique (project_id, email)
);

-- Optional Tasks within a Project
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  created_at timestamptz not null default now()
);

-- Partitioned Continuous Browsing Events (engagement signals per website + interval)
create table if not exists public.browsing_events (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  domain text not null check (char_length(trim(domain)) >= 1),
  url text not null check (char_length(trim(url)) >= 1),
  title text not null default '',
  started_at timestamptz not null,
  ended_at timestamptz not null,
  dwell_ms integer not null default 0 check (dwell_ms >= 0),
  highlights text[] not null default '{}',
  page_excerpt text check (page_excerpt is null or char_length(page_excerpt) <= 4000),
  created_at timestamptz not null default now(),
  constraint browsing_events_interval_valid check (ended_at >= started_at)
);

-- Bookmark Entries (V1: User Insight + ±5 anchor; NO AI summary columns)
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  creator_email text,
  creator_name text,
  url text not null check (char_length(trim(url)) >= 1),
  title text not null check (char_length(trim(title)) between 1 and 300),
  user_insight text not null default '' check (char_length(user_insight) <= 4000),
  visibility public.bookmark_visibility not null default 'private',
  theme_id uuid not null references public.themes(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  anchor_event_id text references public.browsing_events(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- User Capture & Privacy Exclusion Settings
create table if not exists public.user_exclusion_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  capture_enabled boolean not null default true,
  custom_excluded_domains text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 3. Indexes
-- ============================================================================

create index if not exists idx_themes_owner_id on public.themes (owner_id);

create index if not exists idx_projects_theme_id on public.projects (theme_id);
create index if not exists idx_projects_created_by on public.projects (created_by);
create index if not exists idx_projects_visibility on public.projects (visibility);

create index if not exists idx_project_members_project_id on public.project_members (project_id);
create index if not exists idx_project_members_user_id on public.project_members (user_id);
create index if not exists idx_project_members_email_lower on public.project_members (project_id, lower(email));

create index if not exists idx_tasks_project_id on public.tasks (project_id);

-- Critical index for ±5 context window before/after queries
create index if not exists idx_browsing_events_user_started
  on public.browsing_events (user_id, started_at desc);

create index if not exists idx_bookmarks_project_visibility_created
  on public.bookmarks (project_id, visibility, created_at desc);
create index if not exists idx_bookmarks_creator_created
  on public.bookmarks (creator_id, created_at desc);
create index if not exists idx_bookmarks_task_id on public.bookmarks (task_id);

-- ============================================================================
-- 4. Triggers (updated_at + Creator Auto-Admin Membership)
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_themes_updated_at on public.themes;
create trigger trg_themes_updated_at
  before update on public.themes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bookmarks_updated_at on public.bookmarks;
create trigger trg_bookmarks_updated_at
  before update on public.bookmarks
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_exclusion_settings_updated_at on public.user_exclusion_settings;
create trigger trg_user_exclusion_settings_updated_at
  before update on public.user_exclusion_settings
  for each row execute function public.set_updated_at();

-- Automatically enroll Project creator as Project Admin
create or replace function public.auto_add_project_creator_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  select lower(email) into v_email from auth.users where id = new.created_by;
  if v_email is not null then
    insert into public.project_members (project_id, user_id, email, role)
    values (new.id, new.created_by, v_email, 'admin')
    on conflict (project_id, email) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_projects_auto_admin on public.projects;
create trigger trg_projects_auto_admin
  after insert on public.projects
  for each row execute function public.auto_add_project_creator_admin();

-- ============================================================================
-- 5. Security Helper Functions (SECURITY DEFINER to avoid RLS recursion)
-- ============================================================================

create or replace function public.current_user_email()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and p.created_by = auth.uid()
  )
  or exists (
    select 1
    from public.project_members pm
    where pm.project_id = p_project_id
      and (
        pm.user_id = auth.uid()
        or lower(pm.email) = public.current_user_email()
      )
  );
$$;

create or replace function public.is_project_admin(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and p.created_by = auth.uid()
  )
  or exists (
    select 1
    from public.project_members pm
    where pm.project_id = p_project_id
      and pm.role = 'admin'
      and (
        pm.user_id = auth.uid()
        or lower(pm.email) = public.current_user_email()
      )
  );
$$;

-- Enforces UEP Journey 5: even 'public' projects require an authenticated user (auth.uid() IS NOT NULL)
create or replace function public.can_view_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
  and exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and (
        p.visibility = 'public'
        or p.created_by = auth.uid()
        or (
          p.visibility = 'private_group'
          and public.is_project_member(p.id)
        )
      )
  );
$$;

-- ============================================================================
-- 6. Row-Level Security (RLS) Policies
-- ============================================================================

alter table public.themes enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;
alter table public.browsing_events enable row level security;
alter table public.bookmarks enable row level security;
alter table public.user_exclusion_settings enable row level security;

-- --- THEMES ---
create policy themes_select_accessible on public.themes
  for select
  using (
    auth.uid() is not null
    and (
      owner_id = auth.uid()
      or exists (
        select 1 from public.projects p
        where p.theme_id = themes.id
          and public.can_view_project(p.id)
      )
    )
  );

create policy themes_insert_own on public.themes
  for insert
  with check (owner_id = auth.uid());

create policy themes_update_own on public.themes
  for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy themes_delete_own on public.themes
  for delete
  using (owner_id = auth.uid());

-- --- PROJECTS ---
create policy projects_select_visible on public.projects
  for select
  using (public.can_view_project(id));

create policy projects_insert_own on public.projects
  for insert
  with check (created_by = auth.uid());

-- Only Project Admins can change project metadata or visibility
create policy projects_update_admin on public.projects
  for update
  using (public.is_project_admin(id))
  with check (public.is_project_admin(id));

create policy projects_delete_admin on public.projects
  for delete
  using (public.is_project_admin(id));

-- --- PROJECT MEMBERS ---
create policy project_members_select_visible on public.project_members
  for select
  using (public.can_view_project(project_id));

create policy project_members_insert_admin on public.project_members
  for insert
  with check (public.is_project_admin(project_id));

-- Admins can promote/demote members, but cannot demote the Project creator
create policy project_members_update_admin on public.project_members
  for update
  using (public.is_project_admin(project_id))
  with check (
    public.is_project_admin(project_id)
    and not (
      role <> 'admin'
      and exists (
        select 1 from public.projects p
        where p.id = project_members.project_id
          and p.created_by = project_members.user_id
      )
    )
  );

-- Admins can remove members, but cannot remove the Project creator
create policy project_members_delete_admin on public.project_members
  for delete
  using (
    public.is_project_admin(project_id)
    and not exists (
      select 1 from public.projects p
      where p.id = project_members.project_id
        and p.created_by = project_members.user_id
    )
  );

-- --- TASKS ---
create policy tasks_select_visible on public.tasks
  for select
  using (public.can_view_project(project_id));

-- Only added project members can add tasks (non-members on Public projects are read-only)
create policy tasks_insert_member on public.tasks
  for insert
  with check (public.is_project_member(project_id));

create policy tasks_update_member on public.tasks
  for update
  using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

create policy tasks_delete_admin on public.tasks
  for delete
  using (public.is_project_admin(project_id));

-- --- BROWSING EVENTS ---
-- Raw browsing history is strictly private to its owner.
-- Shared ±5 context windows for visible 'project_level' bookmarks are served via
-- scoped backend queries / SECURITY DEFINER RPC so raw history is never exposed.
create policy browsing_events_select_own on public.browsing_events
  for select
  using (user_id = auth.uid());

create policy browsing_events_insert_own on public.browsing_events
  for insert
  with check (user_id = auth.uid());

create policy browsing_events_update_own on public.browsing_events
  for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy browsing_events_delete_own on public.browsing_events
  for delete
  using (user_id = auth.uid());

-- --- BOOKMARKS ---
-- Two-tier visibility:
--   * 'private' bookmarks are visible ONLY to creator_id
--   * 'project_level' bookmarks are visible to anyone who can view the Project
create policy bookmarks_select_visible on public.bookmarks
  for select
  using (
    auth.uid() is not null
    and (
      creator_id = auth.uid()
      or (
        visibility = 'project_level'
        and public.can_view_project(project_id)
      )
    )
  );

-- Only added project members can contribute bookmarks (even on Public projects)
create policy bookmarks_insert_member on public.bookmarks
  for insert
  with check (
    creator_id = auth.uid()
    and public.is_project_member(project_id)
  );

-- Creator-only edit (PDP Pillar 3: members cannot modify other members' bookmarks)
create policy bookmarks_update_creator on public.bookmarks
  for update
  using (creator_id = auth.uid())
  with check (
    creator_id = auth.uid()
    and public.is_project_member(project_id)
  );

-- Creator-only delete
create policy bookmarks_delete_creator on public.bookmarks
  for delete
  using (creator_id = auth.uid());

-- --- USER EXCLUSION SETTINGS ---
create policy user_exclusion_settings_select_own on public.user_exclusion_settings
  for select
  using (user_id = auth.uid());

create policy user_exclusion_settings_insert_own on public.user_exclusion_settings
  for insert
  with check (user_id = auth.uid());

create policy user_exclusion_settings_update_own on public.user_exclusion_settings
  for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
