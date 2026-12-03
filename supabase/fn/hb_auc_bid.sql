CREATE OR REPLACE FUNCTION public.hb_auc_bid(p_id uuid, p_amount bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); a public.hb_auctions; amt bigint := p_amount; mn bigint; buy boolean := false; r jsonb; eid uuid;
begin
  if u is null then raise exception 'hb:auth'; end if;
  if not public.hb_auc_ok(u) then return jsonb_build_object('ok', false, 'reason', 'nick'); end if;
  perform public.hb_auc_close_due();
  select * into a from public.hb_auctions where id = p_id for update;
  if not found or a.state <> 'open' or a.ends_at <= now() then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  if a.seller = u then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  if a.bidder = u then return jsonb_build_object('ok', false, 'reason', 'top'); end if;
  -- 서버가 올린 장비(12/3): 한 사람 하루(한국 날짜) perBuyer 개까지 — 낙찰 + 지금 최고 입찰 중인 것
  if a.seller is null and a.def <> 'stones' and (select count(*) from public.hb_auctions x where x.seller is null and x.def <> 'stones' and x.bidder = u
      and (x.state = 'open' or (x.state = 'sold' and x.closed_at >= (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')))) >= {{auc.npcGear.perBuyer}} then
    return jsonb_build_object('ok', false, 'reason', 'npc_limit'); end if;
  if a.buyout is not null and amt >= a.buyout then amt := a.buyout; buy := true; end if;
  mn := public.hb_auc_min(a);
  if not buy and (amt is null or amt < mn) then return jsonb_build_object('ok', false, 'reason', 'low', 'min', mn); end if;
  r := public.hb_escrow_put('gold', amt, null, 'auc:' || a.id);
  if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
  eid := (r ->> 'id')::uuid;
  if a.bid_escrow is not null then perform public.hb_escrow_settle(a.bid_escrow, null, '경매 입찰 밀림 반환'); end if;
  update public.hb_auctions set bid = amt, bidder = u, bid_escrow = eid, bids = bids + 1,
    ends_at = greatest(ends_at, now() + interval '1 minute') where id = a.id;
  if buy then perform public.hb_auc_close(a.id); end if;
  return jsonb_build_object('ok', true, 'bought', buy, 'bid', amt);
end $function$
