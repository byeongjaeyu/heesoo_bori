-- 처음 온 사람이 어디까지 했는지 (12/22, src/features/steps.js) — 운영 DB 적용: 마이그레이션 first_steps_record
-- 한 사람 한 줄. steps = 단계마다 처음 한 때까지 걸린 초(화면을 켜 둔 시간), last = 마지막으로 본 상태(1분마다)
create table if not exists public.hb_steps (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_at timestamptz not null default now(), last_at timestamptz not null default now(),
  src text, dev text, lang text,
  steps jsonb not null default '{}'::jsonb, last jsonb not null default '{}'::jsonb,
  days int not null default 1, n int not null default 1
);
alter table public.hb_steps enable row level security; -- 정책 없음: 함수로만
revoke all on public.hb_steps from anon, authenticated;

create or replace function public.hb_step(p jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); s jsonb := '{}'::jsonb; l jsonb := '{}'::jsonb; k text; v jsonb;
begin
  if u is null or p is null or jsonb_typeof(p) <> 'object' or length(p::text) > 2000 then return false; end if;
  if jsonb_typeof(p->'s') = 'object' then
    for k, v in select * from jsonb_each(p->'s') loop
      if k ~ '^[a-z0-9]{1,12}$' and jsonb_typeof(v) = 'number' then s := s || jsonb_build_object(k, round(least(greatest((v #>> '{}')::numeric, 0), 9999999))); end if;
    end loop;
  end if;
  if jsonb_typeof(p->'last') = 'object' then
    for k, v in select * from jsonb_each(p->'last') loop
      if k ~ '^[a-z]{1,3}$' and jsonb_typeof(v) = 'number' then l := l || jsonb_build_object(k, round(least(greatest((v #>> '{}')::numeric, 0), 9999999))); end if;
    end loop;
  end if;
  insert into hb_steps as t (user_id, src, dev, lang, steps, last, days)
  values (u, left(p->>'src', 40), left(p->>'dev', 4), left(p->>'lang', 5), s, l, case when p->>'days' ~ '^[0-9]{1,3}$' then (p->>'days')::int else 1 end)
  on conflict (user_id) do update set last_at = now(), steps = excluded.steps || t.steps, last = excluded.last, days = greatest(t.days, excluded.days), n = t.n + 1
  where t.n < 3000;
  return true;
end $$;
revoke all on function public.hb_step(jsonb) from public, anon;
grant execute on function public.hb_step(jsonb) to authenticated;

-- ---------- 보는 법 ----------
-- 단계마다 몇 명이 갔고 보통 몇 초 걸렸는지 (최근 14일)
-- select k.step, count(*) 명, round(percentile_cont(0.5) within group (order by (h.steps->>k.step)::numeric)) 초
-- from (values (1,'lobby'),(2,'start'),(3,'field'),(4,'move'),(5,'kill1'),(6,'kill5'),(7,'learn'),(8,'equip'),(9,'enh'),(10,'auto'),(11,'bori'),(12,'die1'),(13,'boss1'),(14,'stage2'),(15,'stage3'),(16,'stage4'),(17,'clear1')) k(o, step)
-- join hb_steps h on h.steps ? k.step where h.first_at > now() - interval '14 days' group by k.o, k.step order by k.o;
-- 어디서 들어왔는지: select src, dev, count(*), count(*) filter (where steps ? 'start') 시작, count(*) filter (where steps ? 'clear1') 클리어, count(*) filter (where days > 1) 다시옴 from hb_steps group by 1, 2 order by 3 desc;
-- 멈춘 사람들의 마지막 모습(z 스테이지 0부터, de 쓰러진 횟수, g 가이드 단계, t 초): select src, last, last_at at time zone 'Asia/Seoul' from hb_steps where not steps ? 'clear1' and steps ? 'start' order by last_at desc limit 30;
