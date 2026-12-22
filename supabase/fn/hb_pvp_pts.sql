CREATE OR REPLACE FUNCTION public.hb_pvp_pts(ra integer, pa integer, rb integer, pb integer, won boolean)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare gap float8; e float8;
begin
  gap := greatest(-{{pvp.powMax}}::float8, least({{pvp.powMax}}::float8, log(greatest(1, pa)::numeric / greatest(1, pb)::numeric)::float8 * 400 * {{pvp.powK}}));
  e := 1 / (1 + power(10::float8, (rb - ra - gap) / 400));
  if won then return greatest(1, floor({{pvp.k}} * (1 - e) + 0.5)::integer); end if;
  return -floor({{pvp.k}} * e * {{pvp.loss}} + 0.5)::integer;
end $function$
