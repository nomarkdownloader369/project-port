create type public.app_role as enum ('admin','moderator','user');
create type public.video_status as enum ('pending','under_review','approved','rejected');
create type public.video_quality as enum ('1080p','2K','4K');
create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, username text not null, created_at timestamptz not null default now());
grant select on public.profiles to anon, authenticated;
grant update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Profiles are public" on public.profiles for select using (true);
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role public.app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users see own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);
create function public.has_role(_user_id uuid, _role public.app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
create table public.videos (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, embed_url text not null, title text not null, description text not null default '', category text not null, tags text[] not null default '{}', quality public.video_quality not null default '1080p', thumbnail_url text, status public.video_status not null default 'pending', rejection_reason text, views integer not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
grant select on public.videos to anon;
grant select, insert, update, delete on public.videos to authenticated;
grant all on public.videos to service_role;
alter table public.videos enable row level security;
create policy "Approved videos are public" on public.videos for select using(status = 'approved');
create policy "Owners see own videos" on public.videos for select to authenticated using(auth.uid() = user_id);
create policy "Moderators see all videos" on public.videos for select to authenticated using(public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator'));
create policy "Users submit own videos" on public.videos for insert to authenticated with check(auth.uid() = user_id);
create policy "Moderators update videos" on public.videos for update to authenticated using(public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) with check(public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator'));
create policy "Owners or admins delete videos" on public.videos for delete to authenticated using(auth.uid() = user_id or public.has_role(auth.uid(),'admin'));
create function public.videos_before_insert() returns trigger language plpgsql set search_path = public as $$ begin new.status := 'pending'; new.views := 0; new.rejection_reason := null; if new.embed_url !~* '^https://' then raise exception 'Embed URL must start with https://'; end if; if new.thumbnail_url is not null and new.thumbnail_url <> '' and new.thumbnail_url !~* '^https://' then raise exception 'Thumbnail URL must start with https://'; end if; if length(new.title) < 3 or length(new.title) > 150 then raise exception 'Title must be 3-150 characters'; end if; return new; end $$;
create trigger videos_before_insert before insert on public.videos for each row execute function public.videos_before_insert();
create function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$ begin new.updated_at := now(); return new; end $$;
create trigger videos_touch before update on public.videos for each row execute function public.touch_updated_at();
create index videos_status_created_idx on public.videos(status, created_at desc);
create index videos_user_idx on public.videos(user_id);
create function public.increment_views(_video_id uuid) returns void language sql security definer set search_path = public as $$ update public.videos set views = views + 1 where id = _video_id and status = 'approved'; $$;
revoke execute on function public.increment_views(uuid) from public;
grant execute on function public.increment_views(uuid) to anon, authenticated;
create table public.reports (id uuid primary key default gen_random_uuid(), video_id uuid not null references public.videos(id) on delete cascade, user_id uuid not null, reason text not null, resolved boolean not null default false, created_at timestamptz not null default now());
grant select, insert, update on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;
create policy "Users report videos" on public.reports for insert to authenticated with check(auth.uid() = user_id and resolved = false);
create policy "Moderators read reports" on public.reports for select to authenticated using(public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator'));
create policy "Moderators resolve reports" on public.reports for update to authenticated using(public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator'));
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$ begin insert into public.profiles(id,username) values(new.id,coalesce(nullif(new.raw_user_meta_data->>'username',''),split_part(new.email,'@',1),'user')); insert into public.user_roles(user_id,role) values(new.id,'user'); return new; end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create table public.video_analyses (
  video_id uuid primary key references public.videos(id) on delete cascade,
  summary text not null default '',
  recommendation text not null default 'review',
  risk_level text not null default 'medium',
  signals jsonb not null default '[]'::jsonb,
  model text not null default '',
  analyzed_by uuid not null,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.video_analyses to authenticated;
grant all on public.video_analyses to service_role;
alter table public.video_analyses enable row level security;
create policy "Moderators read analyses" on public.video_analyses for select to authenticated using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator'));
create policy "Moderators write analyses" on public.video_analyses for insert to authenticated with check ((public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) and analyzed_by = auth.uid());
create policy "Moderators update analyses" on public.video_analyses for update to authenticated using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) with check ((public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) and analyzed_by = auth.uid());