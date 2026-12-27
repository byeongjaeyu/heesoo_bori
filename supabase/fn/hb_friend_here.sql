CREATE OR REPLACE FUNCTION public.hb_friend_here(p_place text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  -- 광장(마을)에 있는 동안 1분마다, 나갈 때는 null
  insert into public.hb_friend_here (user_id, place, at) values (auth.uid(), case when p_place ~ '^[a-z]{2,8}$' then p_place end, now()) on conflict (user_id) do update set place = excluded.place, at = excluded.at;
end $function$
