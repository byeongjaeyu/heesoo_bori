CREATE OR REPLACE FUNCTION public.hb_guild_make(p_name text, p_emb integer, p_col integer, p_intro text, p_open boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); bal numeric; gid bigint;
begin
  if u is null then return jsonb_build_object('ok', false, 'reason', 'auth'); end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if exists (select 1 from public.hb_guild_members m where m.user_id = u) then return jsonb_build_object('ok', false, 'reason', 'in'); end if;
  if nm !~ '^[가-힣a-zA-Z0-9][가-힣a-zA-Z0-9 ]{0,8}[가-힣a-zA-Z0-9]$' then return jsonb_build_object('ok', false, 'reason', 'name'); end if;
  if nm ~* {{nickRe}} then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  if p_emb is null or p_col is null or p_emb < 0 or p_emb >= {{guild.embs}} or p_col < 0 or p_col >= {{guild.cols}} then return jsonb_build_object('ok', false, 'reason', 'name'); end if;
  if exists (select 1 from public.hb_guilds g where lower(g.name) = lower(nm)) then return jsonb_build_object('ok', false, 'reason', 'dup'); end if;
  select public.hb_save_num(s.data, 'gold') into bal from public.hb_saves s where s.user_id = u for update;
  if coalesce(bal, 0) < {{guild.cost}} then return jsonb_build_object('ok', false, 'reason', 'gold'); end if;
  begin
    insert into public.hb_guilds (name, emb, col, intro, open, wk, created_by)
      values (nm, p_emb, p_col, public.hb_guild_clean(p_intro, 40), coalesce(p_open, true), public.hb_guild_wk(), u) returning id into gid;
  exception when unique_violation then return jsonb_build_object('ok', false, 'reason', 'dup'); end;
  update public.hb_saves s set data = jsonb_set(s.data, '{gold}', to_jsonb(bal - {{guild.cost}})) where s.user_id = u;
  insert into public.hb_ledger (user_id, kind, amount, reason) values (u, 'gold', -{{guild.cost}}, 'guild_make');
  perform public.hb_guild_add(gid, u, 'lead');
  return jsonb_build_object('ok', true, 'id', gid, 'gold', {{guild.cost}});
end $function$
