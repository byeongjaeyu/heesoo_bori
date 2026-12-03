CREATE OR REPLACE FUNCTION public.hb_auc_mine()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid();
begin
  if u is null then return '{}'::jsonb; end if;
  perform public.hb_auc_close_due();
  return jsonb_build_object(
    'selling', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'def', a.def, 'rar', a.rar, 'enh', a.enh, 'qty', a.qty, 'start', a.start_price, 'buyout', a.buyout, 'bid', a.bid, 'bids', a.bids, 'ends', a.ends_at) order by a.ends_at), '[]'::jsonb)
      from public.hb_auctions a where a.seller = u and a.state = 'open'),
    'bidding', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'def', a.def, 'rar', a.rar, 'enh', a.enh, 'qty', a.qty, 'bid', a.bid, 'buyout', a.buyout, 'min', public.hb_auc_min(a), 'ends', a.ends_at) order by a.ends_at), '[]'::jsonb)
      from public.hb_auctions a where a.bidder = u and a.state = 'open'),
    'done', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'def', a.def, 'rar', a.rar, 'enh', a.enh, 'qty', a.qty, 'state', a.state, 'price', a.price, 'fee', a.fee, 'sold', coalesce(a.seller = u, false), 'at', a.closed_at) order by a.closed_at desc), '[]'::jsonb)
      from (select * from public.hb_auctions a where (a.seller = u or (a.bidder = u and a.state = 'sold')) and a.state <> 'open' and a.closed_at > now() - interval '7 days' order by a.closed_at desc limit 30) a));
end $function$
