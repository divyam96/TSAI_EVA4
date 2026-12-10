-- Queinb V1 — Workspace Followed Public Projects
-- Allows signed-in users to add read-only Public Projects to their Dashboard workspace rail
-- while preserving PDP Pillar 3 (read-only unless explicitly added as a project member).

create table if not exists public.workspace_followed_projects (
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

create index if not exists idx_workspace_followed_projects_user
  on public.workspace_followed_projects (user_id, created_at desc);

alter table public.workspace_followed_projects enable row level security;

drop policy if exists "Users can view their followed public projects" on public.workspace_followed_projects;
create policy "Users can view their followed public projects"
  on public.workspace_followed_projects for select
  using (auth.uid() = user_id);

drop policy if exists "Users can follow public projects" on public.workspace_followed_projects;
create policy "Users can follow public projects"
  on public.workspace_followed_projects for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.visibility = 'public'
    )
  );

drop policy if exists "Users can unfollow public projects" on public.workspace_followed_projects;
create policy "Users can unfollow public projects"
  on public.workspace_followed_projects for delete
  using (auth.uid() = user_id);
