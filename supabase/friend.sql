-- ===================== 친구 (12/27 사용자 「친구시스템도만들어줘」) =====================
-- 표만 여기에. 함수는 supabase/fn/hb_friend_*.sql 틀 → `npm run sql` → supabase/gen/functions.sql (숫자는 src/core/rules.js RULES.friend).
-- 표는 모두 정책 없이 RLS 만 켬 → 함수로만 읽고 씀. 게임 쪽은 src/net/friend.js.

-- 친구 한 쌍 = 두 줄 (나 → 친구, 친구 → 나). 끊으면 off = true (지우지 않음: 다시 맺어도 우정은 그대로, 하루 한 번 하트도 그대로)
create table if not exists public.hb_friends (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  pts int not null default 0,            -- 내가 보낸 하트 (우정 = 두 줄의 합)
  heart_day date,                        -- 마지막으로 하트를 보낸 날 (한국)
  seen bigint not null default 0,        -- 이 친구의 쪽지를 어디까지 읽었는지
  off boolean not null default false,
  primary key (user_id, friend_id), check (user_id <> friend_id));
create index if not exists hb_friends_f on public.hb_friends (friend_id);
-- 신청: no_at = 거절한 때 (며칠 뒤에 다시 보낼 수 있음)
create table if not exists public.hb_friend_asks (user_id uuid not null references auth.users(id) on delete cascade, to_id uuid not null references auth.users(id) on delete cascade, at timestamptz not null default now(), no_at timestamptz, primary key (user_id, to_id));
create index if not exists hb_friend_asks_t on public.hb_friend_asks (to_id);
-- 쪽지: kind chat 글 · add 친구가 됨 · lv 우정 레벨(body)
create table if not exists public.hb_friend_msgs (id bigint generated always as identity primary key, from_id uuid not null references auth.users(id) on delete cascade, to_id uuid not null references auth.users(id) on delete cascade, kind text not null, body text, at timestamptz not null default now());
create index if not exists hb_friend_msgs_p on public.hb_friend_msgs (least(from_id, to_id), greatest(from_id, to_id), id desc);
create index if not exists hb_friend_msgs_f on public.hb_friend_msgs (from_id, at desc);
create index if not exists hb_friend_msgs_t on public.hb_friend_msgs (to_id);
-- 지금 있는 마을 (광장에 있는 동안 1분마다)
create table if not exists public.hb_friend_here (user_id uuid primary key references auth.users(id) on delete cascade, place text, at timestamptz not null default now());

alter table public.hb_friends enable row level security; alter table public.hb_friend_asks enable row level security; alter table public.hb_friend_msgs enable row level security; alter table public.hb_friend_here enable row level security;
revoke all on public.hb_friends, public.hb_friend_asks, public.hb_friend_msgs, public.hb_friend_here from public, anon, authenticated;

-- ↑ 표를 만든 다음 supabase/gen/functions.sql 의 hb_friend_* 함수들과 hb_borrow_friend, 기기 옮기기(jelly.sql hb_use_transfer_code)를 넣고, 아래 권한.
do $$ declare f text; begin
  foreach f in array array['hb_friend_lv(bigint)', 'hb_friend_is(uuid, uuid)', 'hb_friend_pts(uuid, uuid)', 'hb_friend_n(uuid)', 'hb_friend_msg(uuid, uuid, text, text)', 'hb_friend_add(uuid, uuid)', 'hb_friend_gain(uuid, uuid, integer)'] loop execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; end loop;
  foreach f in array array['hb_friend_info(boolean)', 'hb_friend_ask(uuid, text)', 'hb_friend_act(text, uuid)', 'hb_friend_heart(uuid)', 'hb_friend_say(uuid, text)', 'hb_friend_talk(uuid, bigint)', 'hb_friend_here(text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated'; end loop;
end $$;

-- ---------- 운영자용 ----------
-- 친구 사이 보기: select a.nickname, b.nickname, hb_friend_pts(f.user_id, f.friend_id) 하트, f.at from hb_friends f join hb_fighters a on a.user_id = f.user_id join hb_fighters b on b.user_id = f.friend_id where not f.off and f.user_id < f.friend_id order by 3 desc;
-- 신고된 쪽지:   select * from hb_plaza_reports order by at desc limit 30; (광장 신고와 같은 표)
