CREATE OR REPLACE FUNCTION public.hb_guild_tag(u uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update public.hb_fighters f set guild = t.g
    from (select (select jsonb_build_object('i', g.id, 'n', g.name, 'e', g.emb, 'c', g.col) from public.hb_guild_members m join public.hb_guilds g on g.id = m.guild_id where m.user_id = u) as g) t
    where f.user_id = u and f.guild is distinct from t.g;
end $function$
