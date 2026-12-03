CREATE OR REPLACE FUNCTION public.hb_auc_browse(p_slot text, p_rar integer, p_sort text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); res jsonb;
begin
  perform public.hb_auc_close_due();
  select coalesce(jsonb_agg(x.j order by x.o1, x.o2), '[]'::jsonb) into res from (
    select jsonb_build_object('id', a.id, 'def', a.def, 'rar', a.rar, 'slot', a.slot, 'enh', a.enh, 'ilv', a.ilv, 'ref', a.ref, 'qty', a.qty,
      'start', a.start_price, 'buyout', a.buyout, 'bid', a.bid, 'bids', a.bids, 'min', public.hb_auc_min(a), 'ends', a.ends_at,
      'seller', coalesce(a.npc, f.nickname, '희수'), 'mine', coalesce(a.seller = u, false), 'top', coalesce(a.bidder = u, false)) j,
      case p_sort when 'low' then coalesce(a.bid, a.start_price) when 'high' then -coalesce(a.bid, a.start_price) when 'new' then -extract(epoch from a.created_at) else extract(epoch from a.ends_at) end o1,
      a.created_at o2
    from public.hb_auctions a left join public.hb_fighters f on f.user_id = a.seller
    where a.state = 'open' and a.ends_at > now()
      and (coalesce(p_slot, '') = '' or (p_slot = 'gear' and a.slot <> 'stones') or (p_slot = 'bori' and a.slot in ('bcloth', 'btoy')) or a.slot = p_slot)
      and (a.slot = 'stones' or a.rar >= coalesce(p_rar, 0))
    order by 2, 3 limit 60) x;
  return res;
end $function$
