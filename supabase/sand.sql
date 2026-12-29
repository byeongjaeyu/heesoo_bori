-- ===================== 오빠 기강잡기 (12/29, 게임 src/net/sand.js · 규칙 src/core/sand.js · 함수 supabase/fn/hb_sand_*.sql) =====================
-- 표 네 개. 정책 없이 RLS 만 켜 두고 함수로만 읽고 씀. 숫자는 RULES.sand.
create table if not exists public.hb_sand_me (
  user_id uuid primary key references auth.users(id) on delete cascade,
  day date, tries int not null default 0, -- 오늘 도전한 횟수 (한국 날짜, 제한 없음)
  top bigint not null default 0,          -- 오늘 가장 높은 점수 = 순위에 들어간 점수
  open_at timestamptz,                    -- 들어간 시각 (보고하면 비움)
  best bigint not null default 0, gr int not null default -1, -- 한 판 최고 피해 · 급수(0 = 19급 … 27 = 9단)
  cap int not null default 0              -- 길드 안 1위를 한 횟수
);
create table if not exists public.hb_sand_hits (
  wk date not null, guild_id bigint not null default 0, user_id uuid not null references auth.users(id) on delete cascade, -- guild_id 0 = 길드 없이
  score bigint not null default 0, n int not null default 0, -- 날마다 가장 높은 점수를 더한 값 · 때린 날 수
  last_at timestamptz not null default now(),
  primary key (wk, guild_id, user_id)
);
create index if not exists hb_sand_hits_user on public.hb_sand_hits (user_id);
create table if not exists public.hb_sand_weeks (wk date primary key, board jsonb not null, at timestamptz not null default now()); -- 끝난 주의 순위표
create table if not exists public.hb_sand_won ( -- 버프: wk = 버프가 붙는 주
  wk date not null, user_id uuid not null references auth.users(id) on delete cascade, guild_id bigint not null, rk int not null, primary key (wk, user_id)
);
create index if not exists hb_sand_won_user on public.hb_sand_won (user_id);
alter table public.hb_sand_me enable row level security; alter table public.hb_sand_hits enable row level security; alter table public.hb_sand_weeks enable row level security; alter table public.hb_sand_won enable row level security;
revoke all on public.hb_sand_me, public.hb_sand_hits, public.hb_sand_weeks, public.hb_sand_won from anon, authenticated;

-- 함수를 만든 뒤(supabase/gen/functions.sql):
--   revoke all on function public.hb_sand_board(date), public.hb_sand_roll() from public, anon, authenticated;
--   revoke all on function public.hb_sand_info(), public.hb_sand_start(), public.hb_sand_report(bigint) from public, anon;
--   grant execute on function public.hb_sand_info(), public.hb_sand_start(), public.hb_sand_report(bigint) to authenticated;
-- 월요일 0시 2분(한국)에 지난주 정산 (누가 창을 열어도 정산됨):
--   select cron.schedule('hb_sand_roll', '2 15 * * 0', 'select public.hb_sand_roll()');
-- 기기 옮기기(hb_use_transfer_code, supabase/jelly.sql)도 같이 바뀜.

-- ---------- 운영자용 ----------
-- 이번 주 순위:   select public.hb_sand_board(public.hb_guild_wk());
-- 누가 때렸나:    select f.nickname, h.guild_id, h.score, h.n, h.last_at from hb_sand_hits h join hb_fighters f using (user_id) where h.wk = public.hb_guild_wk() order by h.score desc;
-- 급수:           select f.nickname, s.gr, s.best, s.cap from hb_sand_me s join hb_fighters f using (user_id) order by s.best desc;
-- 상한에 걸린 판: select * from hb_flags where kind = 'sand_cap' order by at desc;
