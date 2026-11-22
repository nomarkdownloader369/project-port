do $$ begin
if to_regtype('public.app_role') is null then create type public.app_role as enum ('admin','moderator','user'); end if;
if to_regtype('public.video_status') is null then create type public.video_status as enum ('pending','under_review','approved','rejected'); end if;
if to_regtype('public.video_quality') is null then create type public.video_quality as enum ('1080p','2K','4K'); end if;
end $$;