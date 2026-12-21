-- 베타 게시판 (11/30): 버그·개선 의견. 표는 RLS 만 켜고 정책 없음 → 아래 함수로만 읽고 씀 (user_id 가 밖으로 안 나감).
-- 운영자 답변:  update public.hb_posts set reply = '고쳤어요!', status = 'fixed', replied_at = now() where id = 12;
--   status: new 접수 · seen 확인 중 · fixed 고침 · wont 보류 / 숨기기: update public.hb_posts set hidden = true where id = 12;
create table if not exists public.hb_posts (
  id bigserial primary key,
  user_id uuid not null,
  nick text,
  kind text not null check (kind in ('bug', 'idea', 'etc')),
  body text not null check (char_length(body) between 2 and 500),
  meta jsonb,
  status text not null default 'new' check (status in ('new', 'seen', 'fixed', 'wont')),
  reply text,
  replied_at timestamptz,
  likes int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists hb_posts_kind_id on public.hb_posts (kind, id desc);
create index if not exists hb_posts_user on public.hb_posts (user_id, created_at desc);
create table if not exists public.hb_post_likes (
  post_id bigint not null references public.hb_posts(id) on delete cascade,
  user_id uuid not null,
  primary key (post_id, user_id)
);
alter table public.hb_posts enable row level security;
alter table public.hb_post_likes enable row level security;
revoke all on public.hb_posts, public.hb_post_likes from anon, authenticated;

create or replace function public.hb_post_write(p_kind text, p_body text, p_meta jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); b text := btrim(coalesce(p_body, '')); nid bigint;
begin
  if u is null then raise exception 'hb:auth'; end if;
  if p_kind not in ('bug', 'idea', 'etc') then return jsonb_build_object('ok', false, 'reason', 'kind'); end if;
  if char_length(b) < 2 or char_length(b) > 500 then return jsonb_build_object('ok', false, 'reason', 'len'); end if;
  -- 12/21 디시 공개 전: 로그인 없이 시작한 희수도 생겨서, 글쓰기는 랭킹 닉네임을 정한(숨김 아닌) 희수만 (일회용 익명 계정 도배 막기)
  if not exists (select 1 from hb_fighters f where f.user_id = u and not coalesce(f.hidden, false)) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if (select count(*) from hb_posts where user_id = u and created_at > now() - interval '10 minutes') >= 3
     or (select count(*) from hb_posts where user_id = u and created_at > now() - interval '1 day') >= 20 then
    return jsonb_build_object('ok', false, 'reason', 'rate'); end if;
  insert into hb_posts (user_id, nick, kind, body, meta)
  values (u, (select f.nickname from hb_fighters f where f.user_id = u and not coalesce(f.hidden, false)), p_kind, b,
          case when p_meta is null or octet_length(p_meta::text) > 2000 then null else p_meta end)
  returning id into nid;
  return jsonb_build_object('ok', true, 'id', nid);
end $$;

create or replace function public.hb_post_list(p_kind text, p_mine boolean, p_before bigint)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(x order by x.id desc), '[]'::jsonb) from (
    select p.id, p.kind, coalesce(p.nick, '') nick, p.body, p.status, p.reply, p.replied_at, p.likes, p.created_at at,
           p.user_id = auth.uid() mine, exists (select 1 from hb_post_likes l where l.post_id = p.id and l.user_id = auth.uid()) liked
    from hb_posts p
    where (not p.hidden or p.user_id = auth.uid())
      and (coalesce(p_kind, '') = '' or p.kind = p_kind)
      and (not coalesce(p_mine, false) or p.user_id = auth.uid())
      and (p_before is null or p.id < p_before)
    order by p.id desc limit 30) x
$$;

create or replace function public.hb_post_like(p_id bigint)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); on_ boolean; n int;
begin
  if u is null then raise exception 'hb:auth'; end if;
  if not exists (select 1 from hb_posts where id = p_id and not hidden) then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if exists (select 1 from hb_post_likes where post_id = p_id and user_id = u) then delete from hb_post_likes where post_id = p_id and user_id = u; on_ := false;
  else insert into hb_post_likes (post_id, user_id) values (p_id, u); on_ := true; end if;
  update hb_posts set likes = (select count(*) from hb_post_likes where post_id = p_id) where id = p_id returning likes into n;
  return jsonb_build_object('ok', true, 'likes', n, 'liked', on_);
end $$;

create or replace function public.hb_post_delete(p_id bigint)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'hb:auth'; end if;
  delete from hb_posts where id = p_id and user_id = auth.uid();
  return jsonb_build_object('ok', found);
end $$;

-- 내 글에 새 답변 수 (로비 알림 점)
create or replace function public.hb_post_news(p_since timestamptz)
returns int language sql stable security definer set search_path to 'public' as $$
  select count(*)::int from hb_posts where user_id = auth.uid() and replied_at is not null and replied_at > coalesce(p_since, 'epoch'::timestamptz)
$$;

revoke all on function public.hb_post_write(text, text, jsonb), public.hb_post_list(text, boolean, bigint), public.hb_post_like(bigint), public.hb_post_delete(bigint), public.hb_post_news(timestamptz) from public, anon;
grant execute on function public.hb_post_write(text, text, jsonb), public.hb_post_list(text, boolean, bigint), public.hb_post_like(bigint), public.hb_post_delete(bigint), public.hb_post_news(timestamptz) to authenticated;
