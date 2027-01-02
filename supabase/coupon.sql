-- ===================== 쿠폰 (12/23) — 게임 src/features/coupon.js · 보상 규칙 src/core/coupon.js =====================
-- 표는 정책 없이 RLS 만 (함수로만 읽고 씀). 만드는 법·보는 법은 맨 아래.
create table if not exists public.hb_coupons (
  code text primary key,                       -- 다듬은 코드 (띄어쓰기·줄표 없이 대문자)
  name text not null,                          -- 받을 때 보이는 이름
  rewards jsonb not null,                      -- [{"k":"gold","n":1000000}, …]
  src text not null default '',                -- 어디에 뿌렸는지 (youtube·dc …) — 통계용
  max_uses int, uses int not null default 0,   -- 선착순 (비우면 무제한)
  min_lv int not null default 1, new_days int, -- 몇 레벨부터 · 가입한 지 며칠 안 된 사람만 (비우면 모두)
  starts_at timestamptz not null default now(), ends_at timestamptz,
  active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.hb_coupon_uses (
  id bigint generated always as identity primary key,
  code text not null references public.hb_coupons(code) on update cascade on delete cascade,
  user_id uuid references auth.users(id) on delete set null, sid text,   -- sid = 세이브 고유 번호 (기기를 옮겨도 한 번만)
  lv int, at timestamptz not null default now(), given_at timestamptz not null default now(), tries int not null default 1, done boolean not null default false,
  unique (code, user_id), unique (code, sid)
);
create index if not exists hb_coupon_uses_user on public.hb_coupon_uses (user_id);
create table if not exists public.hb_coupon_miss (id bigint generated always as identity primary key, user_id uuid not null references auth.users(id) on delete cascade, at timestamptz not null default now());
create index if not exists hb_coupon_miss_user on public.hb_coupon_miss (user_id, at);
alter table public.hb_coupons enable row level security; alter table public.hb_coupon_uses enable row level security; alter table public.hb_coupon_miss enable row level security;
revoke all on public.hb_coupons, public.hb_coupon_uses, public.hb_coupon_miss from anon, authenticated;

create or replace function public.hb_coupon_norm(p text) returns text language sql immutable set search_path = public as $$
  select left(upper(regexp_replace(normalize(coalesce(p, ''), NFC), '[[:space:]_-]', '', 'g')), 24) $$;
-- 보상 종류 (core/coupon.js CPN_KINDS 와 같게 — tests/unit/coupon.test.mjs 가 비교)
create or replace function public.hb_coupon_kinds() returns text[] language sql immutable set search_path = public as $$
  select array['gold', 'stones', 'auto', 'lv', 'sp', 'food', 'item', 'gear', 'items', 'hair', 'title', 'look', 'stamp', 'dg', 'walk', 'pack', 'jelly', 'bxp', 'bgold', 'bat'] $$;

-- 세이브 검사(hb_save_push)가 쓰는 합계: p_from 뒤에 받은 쿠폰의 골드·강화석·자동사냥(초)·장비 개수·각성
create or replace function public.hb_coupon_sum(p_user uuid, p_from timestamptz) returns table(kind text, amount numeric) language sql stable security definer set search_path = public as $$
  with r as (select x.value v, greatest(1, coalesce((x.value ->> 'n')::numeric, 1)) n, coalesce((x.value ->> 'enh')::numeric, 0) e
    from hb_coupon_uses u join hb_coupons c on c.code = u.code cross join lateral jsonb_array_elements(c.rewards) x
    where u.user_id = p_user and u.given_at > p_from)
  select v ->> 'k', n from r where v ->> 'k' in ('gold', 'stones', 'bxp', 'bgold', 'bat')
  union all select 'auto', n * 3600 from r where v ->> 'k' = 'auto'
  union all select 'cpn_aw', n from r where v ->> 'k' = 'lv'
  union all select 'cpn_item', n from r where v ->> 'k' in ('item', 'gear')
  union all select 'items', 9 from r where v ->> 'k' = 'items'
  -- 강화된 장비: 세이브 검사가 강화 비용을 빼니까 그만큼 (+25 까지 골드 50만 아래, +30 까지 강화석 1만)
  union all select 'gold', n * 2000000 from r where e > 0 union all select 'stones', n * 10000 from r where e > 25
  union all select 'stones', 500 * n from r where v ->> 'k' = 'pack' union all select 'gold', 300000 * n from r where v ->> 'k' = 'pack' union all select 'auto', 10800 * n from r where v ->> 'k' = 'pack' $$;

-- 쿠폰 넣기. p_kinds = 이 판의 게임이 아는 보상 종류
create or replace function public.hb_coupon_use(p_code text, p_kinds text[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); c hb_coupons; s record; o hb_coupon_uses; k text := hb_coupon_norm(p_code); lv int;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if (select count(*) from hb_coupon_miss where user_id = u and at > now() - interval '10 minutes') >= 10 then return jsonb_build_object('ok', false, 'reason', 'slow'); end if;
  select * into c from hb_coupons where code = k for update;
  if not found or not c.active then
    insert into hb_coupon_miss (user_id) values (u); return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  select h.data, h.data ->> 'sid' sid into s from hb_saves h where h.user_id = u;
  if not found or s.data is null then return jsonb_build_object('ok', false, 'reason', 'save'); end if;
  select * into o from hb_coupon_uses x where x.code = k and (x.user_id = u or x.sid = s.sid) order by (x.user_id = u) desc nulls last limit 1;
  if found then
    -- 내가 넣었는데 보상이 세이브에 아직 안 들어갔으면(끊김) 다시 줌
    if o.user_id = u and not o.done and not coalesce(s.data -> 'cpn' ? k, false) and o.tries < 5 then
      update hb_coupon_uses set tries = tries + 1, given_at = now() where id = o.id;
      return jsonb_build_object('ok', true, 'code', c.code, 'name', c.name, 'rewards', c.rewards);
    end if;
    return jsonb_build_object('ok', false, 'reason', 'used');
  end if;
  if c.starts_at > now() then return jsonb_build_object('ok', false, 'reason', 'soon'); end if;
  if c.ends_at is not null and c.ends_at < now() then return jsonb_build_object('ok', false, 'reason', 'end'); end if;
  if c.max_uses is not null and c.uses >= c.max_uses then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
  lv := coalesce(hb_save_num(s.data, 'lv'), 1)::int;
  if lv < c.min_lv then return jsonb_build_object('ok', false, 'reason', 'lv', 'lv', c.min_lv); end if;
  if c.new_days is not null and exists (select 1 from auth.users a where a.id = u and a.created_at < now() - make_interval(days => c.new_days)) then return jsonb_build_object('ok', false, 'reason', 'old'); end if;
  if exists (select 1 from jsonb_array_elements(c.rewards) r where not (r.value ->> 'k') = any(p_kinds)) then return jsonb_build_object('ok', false, 'reason', 'update'); end if;
  insert into hb_coupon_uses (code, user_id, sid, lv) values (k, u, s.sid, lv);
  update hb_coupons set uses = uses + 1 where code = k;
  -- 젤리는 세이브가 아니라 지갑으로 (supabase/jelly.sql) — 처음 넣을 때 한 번만
  perform hb_wallet_add(u, 0, (select coalesce(sum((r.value ->> 'n')::int), 0)::int from jsonb_array_elements(c.rewards) r where r.value ->> 'k' = 'jelly'), 'coupon', k);
  return jsonb_build_object('ok', true, 'code', c.code, 'name', c.name, 'rewards', c.rewards);
end $$;

-- 받다가 끊긴 쿠폰 (세이브에 pd.cpn[코드] 가 없는 것)
create or replace function public.hb_coupon_pending(p_kinds text[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); d jsonb; r jsonb;
begin
  if u is null then return '[]'::jsonb; end if;
  select data into d from hb_saves where user_id = u; if d is null then return '[]'::jsonb; end if;
  update hb_coupon_uses set done = true where user_id = u and not done and coalesce(d -> 'cpn' ? code, false);
  with g as (update hb_coupon_uses x set tries = x.tries + 1, given_at = now() from hb_coupons c
      where c.code = x.code and x.user_id = u and not x.done and x.tries < 5 and not exists (select 1 from jsonb_array_elements(c.rewards) e where not (e.value ->> 'k') = any(p_kinds))
      returning c.code, c.name, c.rewards)
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'rewards', rewards)), '[]'::jsonb) into r from g;
  return r;
end $$;

-- 운영자용: 쿠폰 만들기(같은 코드면 내용만 바꿈). 보상을 하나씩 검사하고 틀리면 에러
create or replace function public.hb_coupon_make(p_code text, p_name text, p_rewards jsonb, p_src text default '', p_max int default null, p_days numeric default null, p_min_lv int default 1, p_new_days int default null)
returns text language plpgsql security definer set search_path = public as $$
declare k text := hb_coupon_norm(p_code); r jsonb; kd text; rr int; sl text; l jsonb;
  pool jsonb := '{"weapon":["atkP","crit","critD","bossP"],"glove":["atkP","crit","critD","defP"],"lens":["crit","critD","bossP","hpP"],"hat":["crit","bossP","defP","hpP"],"armor":["bossP","defP","hpP","spdP"],"shoes":["spdP","goldP","defP","hpP"],"bag":["goldP","spdP","defP","hpP"],"bcloth":["atkP","defP","hpP"],"btoy":["atkP","bossP","goldP"]}'; -- 부위별 재련 옵션 (core/refine.js REF_POOL)
begin
  if length(k) < 2 then raise exception '코드는 두 글자 이상'; end if;
  if jsonb_typeof(p_rewards) <> 'array' or jsonb_array_length(p_rewards) = 0 then raise exception '보상이 없음'; end if;
  for r in select value from jsonb_array_elements(p_rewards) loop
    kd := r ->> 'k';
    if kd is null or not kd = any(hb_coupon_kinds()) then raise exception '모르는 보상 종류: %', r; end if;
    if r ? 'n' and (jsonb_typeof(r -> 'n') <> 'number' or (r ->> 'n')::numeric < 1 or (r ->> 'n')::numeric <> floor((r ->> 'n')::numeric)) then raise exception 'n 은 1 이상의 정수: %', r; end if;
    if kd in ('gold', 'stones', 'auto', 'lv', 'sp', 'stamp', 'dg', 'walk', 'pack', 'jelly', 'bxp', 'bgold', 'bat') and not r ? 'n' then raise exception 'n 이 없음: %', r; end if;
    if kd in ('food', 'item', 'hair', 'title', 'look') and coalesce(r ->> 'id', '') = '' then raise exception 'id 가 없음: %', r; end if;
    if kd in ('gear', 'items') and not coalesce((r ->> 'rar')::int between 0 and (case kd when 'items' then 5 else 6 end), false) then raise exception 'rar(등급) 이 이상함: %', r; end if;
    if kd in ('item', 'gear') then
      if coalesce((r ->> 'n')::int, 1) > 20 then raise exception '장비는 한 번에 20개까지: %', r; end if;
      if kd = 'item' then select rar, slot into rr, sl from hb_item_defs where id = r ->> 'id'; if not found then raise exception '없는 장비: %', r ->> 'id'; end if; else rr := (r ->> 'rar')::int; end if;
      if coalesce((r ->> 'enh')::int, 0) > (array[10, 15, 20, 25, 30, 30, 30])[rr + 1] then raise exception '강화가 등급 한도보다 높음: %', r; end if;
    end if;
    if r ? 'ref' then
      if kd <> 'item' or jsonb_typeof(r -> 'ref') <> 'array' then raise exception 'ref 는 item 에만, 목록으로: %', r; end if;
      for l in select value from jsonb_array_elements(r -> 'ref') loop
        if not coalesce(pool -> sl ? (l ->> 0), false) or not coalesce((l ->> 1)::int between 0 and 3, false) then raise exception '이 부위(%)에 안 붙는 재련 옵션: %', sl, l; end if;
      end loop;
    end if;
    if kd = 'look' and not (r ->> 'id') = any(array['h_hanbok', 'h_robot', 'h_fish', 'h_neon', 'h_curtain', 'h_ribbon', 'h_fairy', 'h_cartoon', 'h_doll', 'h_swan', 'h_rose', 'h_seon', 'h_dragon', 'b_hanbok', 'b_robot', 'b_fish', 'b_neon', 'b_curtain', 'b_ribbon', 'b_fairy', 'b_cartoon', 'b_doll', 'b_swan', 'b_rose', 'b_seon', 'b_dragon']) then raise exception '없는 꾸미기 옷: %', r ->> 'id'; end if; -- 게임 core/costume.js COSTUMES 와 같게 (테스트가 비교) — 희수·보리 옷은 따로(둘 다 주려면 두 줄)
    if kd = 'pack' and (r ->> 'n')::int > 2 then raise exception '패키지는 1(뉴비)·2(성장): %', r; end if;
  end loop;
  insert into hb_coupons (code, name, rewards, src, max_uses, ends_at, min_lv, new_days)
  values (k, p_name, p_rewards, coalesce(p_src, ''), p_max, now() + make_interval(secs => (p_days * 86400)::double precision), coalesce(p_min_lv, 1), p_new_days)
  on conflict (code) do update set name = excluded.name, rewards = excluded.rewards, src = excluded.src, max_uses = excluded.max_uses, ends_at = excluded.ends_at, min_lv = excluded.min_lv, new_days = excluded.new_days, active = true;
  return k;
end $$;

revoke all on function public.hb_coupon_norm(text), public.hb_coupon_kinds(), public.hb_coupon_sum(uuid, timestamptz), public.hb_coupon_use(text, text[]), public.hb_coupon_pending(text[]), public.hb_coupon_make(text, text, jsonb, text, int, numeric, int, int) from public, anon, authenticated;
grant execute on function public.hb_coupon_use(text, text[]), public.hb_coupon_pending(text[]) to authenticated;

-- ---------- 쿠폰 만들기 ----------
-- select hb_coupon_make('희수보리', '영상 보고 와 줘서 고마워요!', '[{"k":"hair","id":"cherry"},{"k":"stones","n":300}]', 'youtube');
--   순서: 코드, 이름, 보상, 어디에 뿌리는지, 선착순 몇 명(null = 무제한), 며칠 동안(null = 계속), 몇 레벨부터(1), 가입 며칠 안(null = 모두)
-- 보상 종류: gold·stones·sp·stamp n | auto n(시간) | lv n(레벨 +n, 50 넘으면 각성) | food id·n | item id·n·enh·ilv·ref([["atkP",3],["atkP",3],["atkP",3]] = 공격 신화 세 줄 — 옵션 atkP·crit·critD·bossP·defP·hpP·spdP·goldP·boriP, 등급 0 일반 ~ 3 신화, 그 부위에 붙는 것만)
--   gear rar(0 일반 ~ 6 불멸)·n·enh = 그 등급 아무 장비 | items rar(~5) = 그 등급 전 부위 | hair id(cherry·night 또는 아무 헤어) | title id(cpYt·cpFan·cpEvt 또는 업적 id)
--   look id = 꾸미기 한 벌 옷(h_ 희수 · b_ 보리 + hanbok·robot·fish·neon·curtain·ribbon·fairy·cartoon·doll·swan·rose·seon·dragon, 둘 다 주려면 두 줄) | dg n·walk n = 오늘 하루 보스 던전·산책 +n번 | jelly n = 젤리(서버 지갑) | bxp·bgold·bat n = 경험치 부스터·골드 부스터·보조배터리 | pack 1(뉴비)·2(성장)
-- 끄기: update hb_coupons set active = false where code = '희수보리';
-- 얼마나 썼는지: select code, name, src, uses, max_uses, ends_at, active from hb_coupons order by created_at desc;
-- 누가 썼는지: select x.code, f.nickname, x.lv, x.at at time zone 'Asia/Seoul' 시각, x.done from hb_coupon_uses x left join hb_fighters f on f.user_id = x.user_id order by x.at desc limit 50;
