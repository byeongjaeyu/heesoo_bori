CREATE OR REPLACE FUNCTION public.hb_pack_jelly()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); w hb_wallet; n int := {{jelly.pack}};
begin
  -- 뉴비 패키지 젤리 (베타 기간 무료, 12/27, features/pack.js packJelly): 한 계정에 한 번, 덤 젤리로. 실결제(live)가 열리면 안 줌
  if u is null then return jsonb_build_object('ok', false, 'why', 'auth'); end if;
  if {{pay.mode}} = 'live' then return jsonb_build_object('ok', false, 'why', 'closed'); end if;
  if not exists (select 1 from hb_saves s where s.user_id = u and s.data -> 'pack' ->> 'got' is not null) then return jsonb_build_object('ok', false, 'why', 'save'); end if; -- 패키지를 받은 세이브가 서버에 있어야
  insert into hb_wallet (user_id) values (u) on conflict (user_id) do nothing;
  select * into w from hb_wallet where user_id = u for update;
  if exists (select 1 from hb_wallet_log l where l.user_id = u and l.kind = 'gift' and l.ref = '뉴비 패키지') then return jsonb_build_object('ok', true, 'dup', true, 'paid', w.paid, 'free', w.free, 'used', true); end if;
  update hb_wallet set free = free + n, updated_at = now() where user_id = u returning * into w;
  insert into hb_wallet_log (user_id, kind, ref, free, bal) values (u, 'gift', '뉴비 패키지', n, w.paid + w.free);
  return jsonb_build_object('ok', true, 'n', n, 'paid', w.paid, 'free', w.free, 'used', true);
end $function$
