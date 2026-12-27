CREATE OR REPLACE FUNCTION public.hb_guild_pay(p_user uuid, p_guild bigint, p_wk date, p_tot bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare b record; n int := 0;
begin
  if public.hb_guild_mine(p_user) < {{guild.mine}} then return 0; end if;
  for b in select t.v, t.i from jsonb_array_elements({{json guild.box}}) with ordinality t(v, i) order by t.i loop
    exit when p_tot < (b.v ->> 'n')::bigint;
    insert into public.hb_guild_claims (user_id, wk, step, guild_id) values (p_user, p_wk, b.i, p_guild) on conflict do nothing;
    if found then
      insert into public.hb_grants (user_id, kind, amount, note) values (p_user, b.v ->> 'k', (b.v ->> 'v')::bigint, '길드 사냥 상자');
      n := n + 1;
    end if;
  end loop;
  return n;
end $function$
