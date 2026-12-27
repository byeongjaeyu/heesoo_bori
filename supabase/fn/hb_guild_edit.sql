CREATE OR REPLACE FUNCTION public.hb_guild_edit(p_emb integer, p_col integer, p_intro text, p_notice text, p_open boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare gid bigint;
begin
  select x.guild_id into gid from public.hb_guild_members x where x.user_id = auth.uid() and x.role = 'lead';
  if gid is null then return jsonb_build_object('ok', false, 'reason', 'lead'); end if;
  if p_emb is null or p_col is null or p_emb < 0 or p_emb >= {{guild.embs}} or p_col < 0 or p_col >= {{guild.cols}} then return jsonb_build_object('ok', false, 'reason', 'name'); end if;
  update public.hb_guilds g set emb = p_emb, col = p_col, open = coalesce(p_open, g.open),
    intro = public.hb_guild_clean(p_intro, 40), notice = public.hb_guild_clean(p_notice, 60) where g.id = gid;
  perform public.hb_guild_tag(x.user_id) from public.hb_guild_members x where x.guild_id = gid;
  return jsonb_build_object('ok', true);
end $function$
