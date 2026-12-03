CREATE OR REPLACE FUNCTION public.hb_auc_list_stones(p_qty integer, p_start bigint, p_buyout bigint, p_hours integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); r jsonb; eid uuid; aid uuid;
begin
  if u is null then raise exception 'hb:auth'; end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  if p_hours not in ({{list auc.hours}}) then return jsonb_build_object('ok', false, 'reason', 'hours'); end if;
  if p_qty is null or p_qty < {{auc.stone.min}} or p_qty > {{auc.stone.max}} then return jsonb_build_object('ok', false, 'reason', 'qty'); end if;
  if p_start is null or p_start < {{auc.minStart}} or p_start > {{auc.maxPrice}} or (p_buyout is not null and (p_buyout < p_start or p_buyout > {{auc.maxPrice}})) then
    return jsonb_build_object('ok', false, 'reason', 'price'); end if;
  if (select count(*) from public.hb_auctions where seller = u and state = 'open') >= {{auc.maxOpen}} then return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
  r := public.hb_escrow_put('stones', p_qty, null, 'auction');
  if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
  eid := (r ->> 'id')::uuid;
  insert into public.hb_auctions (seller, item_escrow, def, rar, slot, qty, start_price, buyout, ends_at)
    values (u, eid, 'stones', 0, 'stones', p_qty, p_start, p_buyout, now() + make_interval(hours => p_hours)) returning id into aid;
  update public.hb_escrow set ref = 'auc:' || aid where id = eid;
  return jsonb_build_object('ok', true, 'id', aid);
end $function$
