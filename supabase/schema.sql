-- Run this in Supabase SQL Editor.
-- Create profiles linked to Supabase Auth. New registrations are not exposed in the app.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  role text not null default 'user' check (role in ('admin','user')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read their own profile"
on public.profiles for select
to authenticated using (auth.uid() = id);

-- Admin role must be assigned manually to the first account by the project owner.
-- Do not allow clients to insert/update roles.
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  playlist_url text,
  created_at timestamptz not null default now()
);
alter table public.playlists enable row level security;
create policy "Users can manage own playlists"
on public.playlists for all to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create first admin profile after creating the first Auth user:
-- insert into public.profiles(id, username, role)
-- values ('AUTH_USER_UUID', 'admin', 'admin');
