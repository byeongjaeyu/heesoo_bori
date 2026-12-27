CREATE OR REPLACE FUNCTION public.hb_guild_list()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
    select g.id, g.name, g.emb, g.col, g.intro, g.open, g.xp,
      (select count(*) from public.hb_guild_members m where m.guild_id = g.id) as n,
      (select f.nickname from public.hb_guild_members m join public.hb_fighters f on f.user_id = m.user_id where m.guild_id = g.id and m.role = 'lead' limit 1) as lead,
      (select coalesce(sum(f.power), 0) from public.hb_guild_members m join public.hb_fighters f on f.user_id = m.user_id where m.guild_id = g.id) as pw,
      exists (select 1 from public.hb_guild_asks a where a.guild_id = g.id and a.user_id = auth.uid()) as ask,
      exists (select 1 from public.hb_guild_members m where m.guild_id = g.id and m.user_id = auth.uid()) as mine
    from public.hb_guilds g where auth.uid() is not null order by g.xp desc, g.id limit 50) t $function$
