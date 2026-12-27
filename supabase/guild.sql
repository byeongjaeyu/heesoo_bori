-- ===================== 길드 (12/27 사용자 「길드시스템만들어줘」) =====================
-- 표만 여기에. 함수는 supabase/fn/hb_guild_*.sql 틀 → `npm run sql` → supabase/gen/functions.sql (숫자는 src/core/rules.js RULES.guild).
-- 표는 모두 정책 없이 RLS 만 켬 → 함수로만 읽고 씀. 게임 쪽은 src/net/guild.js.

create table if not exists public.hb_guilds (
  id bigint generated always as identity primary key,
  name text not null, emb smallint not null default 0, col smallint not null default 0,
  intro text not null default '', notice text not null default '', open boolean not null default true,
  xp bigint not null default 0,          -- 길드 경험치 (레벨 = hb_guild_lv)
  wk date not null,                      -- 이번 주 월요일 (한국)
  wk_gone bigint not null default 0,     -- 이번 주에 나간 사람이 잡은 몫
  created_by uuid, created_at timestamptz not null default now());
create unique index if not exists hb_guilds_name on public.hb_guilds (lower(name));

create table if not exists public.hb_guild_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  guild_id bigint not null references public.hb_guilds(id) on delete cascade,
  role text not null default 'mem' check (role in ('lead', 'mem')),
  joined_at timestamptz not null default now(), xp bigint not null default 0,
  wk_base bigint not null default 0,     -- 이번 주를 시작할 때(들어올 때) 세이브의 처치 수
  seen bigint not null default 0);       -- 마지막으로 읽은 이야기
create index if not exists hb_guild_members_g on public.hb_guild_members (guild_id);

-- 하루 한도는 사람마다 (길드를 옮겨도 다시 생기지 않게)
create table if not exists public.hb_guild_day (user_id uuid primary key references auth.users(id) on delete cascade, att date, give_day date, give bigint not null default 0);
create table if not exists public.hb_guild_asks (guild_id bigint not null references public.hb_guilds(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, at timestamptz not null default now(), primary key (guild_id, user_id));
create index if not exists hb_guild_asks_u on public.hb_guild_asks (user_id);
-- 친구 초대 (12/28): 길드원 by_id 가 친구 user_id 를 부름. no_at = 거절한 때 (며칠 뒤에 다시 부를 수 있음). 살아 있는 초대인지는 hb_guild_called
create table if not exists public.hb_guild_invs (guild_id bigint not null references public.hb_guilds(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, by_id uuid not null references auth.users(id) on delete cascade, at timestamptz not null default now(), no_at timestamptz, primary key (guild_id, user_id));
create index if not exists hb_guild_invs_u on public.hb_guild_invs (user_id); create index if not exists hb_guild_invs_b on public.hb_guild_invs (by_id);
-- kind: chat 글 · made·join·out·kick·lead 사람 · lv 레벨(body) · give 기부(body 골드)
create table if not exists public.hb_guild_msgs (id bigint generated always as identity primary key, guild_id bigint not null references public.hb_guilds(id) on delete cascade, user_id uuid, kind text not null, nick text, body text, at timestamptz not null default now());
create index if not exists hb_guild_msgs_g on public.hb_guild_msgs (guild_id, id desc);
create table if not exists public.hb_guild_claims (user_id uuid not null references auth.users(id) on delete cascade, wk date not null, step smallint not null, guild_id bigint, at timestamptz not null default now(), primary key (user_id, wk, step));

alter table public.hb_guilds enable row level security; alter table public.hb_guild_members enable row level security; alter table public.hb_guild_day enable row level security;
alter table public.hb_guild_asks enable row level security; alter table public.hb_guild_msgs enable row level security; alter table public.hb_guild_claims enable row level security; alter table public.hb_guild_invs enable row level security;
revoke all on public.hb_guilds, public.hb_guild_members, public.hb_guild_day, public.hb_guild_asks, public.hb_guild_msgs, public.hb_guild_claims, public.hb_guild_invs from public, anon, authenticated;

-- 랭킹·정보 창·광장 이름표용 (서버 hb_guild_tag 만 씀): {i 번호, n 이름, e 문장, c 색}
alter table public.hb_fighters add column if not exists guild jsonb;

-- ↑ 표를 만든 다음 supabase/gen/functions.sql 의 hb_guild_* 함수들을 넣고, 아래 권한·월요일 정산.
do $$ declare f text; begin
  foreach f in array array['hb_guild_clean(text, integer)', 'hb_guild_wk()', 'hb_guild_lv(bigint)', 'hb_guild_kills(uuid)', 'hb_guild_mine(uuid)', 'hb_guild_tag(uuid)', 'hb_guild_sys(bigint, text, uuid, text)', 'hb_guild_gain(bigint, uuid, bigint)', 'hb_guild_roll(bigint)',
    'hb_guild_pay(uuid, bigint, date, bigint)', 'hb_guild_roll_all()', 'hb_guild_add(bigint, uuid, text)', 'hb_guild_out(uuid, text)', 'hb_guild_called(bigint, uuid)'] loop execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; end loop;
  foreach f in array array['hb_guild_info(boolean)', 'hb_guild_list()', 'hb_guild_make(text, integer, integer, text, boolean)', 'hb_guild_join(bigint)', 'hb_guild_act(text, uuid, bigint)', 'hb_guild_edit(integer, integer, text, text, boolean)', 'hb_guild_att()', 'hb_guild_give(bigint)', 'hb_guild_box()', 'hb_guild_say(text)', 'hb_guild_talk(bigint)', 'hb_guild_pals()', 'hb_guild_inv(uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated'; end loop;
end $$;
-- 월요일 0시(한국): 못 받은 상자를 선물함으로 보내고 새 주 시작
select cron.schedule('hb_guild_roll', '0 15 * * 0', 'select public.hb_guild_roll_all()');

-- ---------- 운영자용 ----------
-- 길드 보기:   select g.id, g.name, hb_guild_lv(g.xp) lv, g.xp, (select count(*) from hb_guild_members m where m.guild_id = g.id) n from hb_guilds g order by g.xp desc;
-- 이름 바꾸기: update hb_guilds set name = '새 이름' where id = 1; select hb_guild_tag(user_id) from hb_guild_members where guild_id = 1;
-- 길드 없애기: delete from hb_guilds where id = 1; update hb_fighters set guild = null where (guild ->> 'i')::bigint = 1;
-- 이야기 보기: select at, nick, kind, body from hb_guild_msgs where guild_id = 1 order by id desc limit 50;
