-- PvP 대결 (12/22 다시 만들기) — 표·권한. 함수는 supabase/fn/hb_pvp_*.sql → npm run sql (지금 상태는 운영 DB 가 기준)
create table if not exists public.hb_matches (
  id uuid primary key default gen_random_uuid(),
  attacker uuid not null references public.hb_fighters(user_id) on delete cascade,
  defender uuid not null references public.hb_fighters(user_id) on delete cascade,
  day date not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  won boolean,
  delta integer,
  log jsonb,
  unique (attacker, defender, day)
);
create index if not exists hb_matches_defender_idx on public.hb_matches(defender);
alter table public.hb_matches enable row level security;
revoke all on public.hb_matches from anon, authenticated;
alter table public.hb_battles add column if not exists ddelta integer;
revoke execute on function public.hb_pvp_pts(integer, integer, integer, integer, boolean) from public, anon, authenticated;
revoke execute on function public.hb_pvp_settle(uuid, boolean, jsonb) from public, anon, authenticated;
revoke execute on function public.hb_pvp_list() from public, anon;
revoke execute on function public.hb_pvp_start(uuid) from public, anon;
revoke execute on function public.hb_pvp_finish(uuid, boolean, jsonb) from public, anon;
grant execute on function public.hb_pvp_list(), public.hb_pvp_start(uuid), public.hb_pvp_finish(uuid, boolean, jsonb) to authenticated;

-- 새 게임이 배포된 뒤: 예전 게임(열어 둔 화면)의 결과 보고는 새로고침 안내만
create or replace function public.hb_report_battle(p_defender uuid, p_won boolean) returns json language plpgsql security definer set search_path to '' as $function$
begin
  raise exception '새 버전이 나왔어요. 새로고침해 주세요';
end $function$;
