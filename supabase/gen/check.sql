-- 자동 생성 파일 — 운영 DB 에서 실행하면 supabase/gen/functions.sql 과 다른(또는 없는) 함수만 나옴. 빈 결과 = 같음.
select x.name from (values
  ('hb_auc_bid', 'e397d2332c78ebc4c44f6d17acf32f2e'),
  ('hb_auc_browse', '89cc9b757584b8ea5fe58842259ac6b4'),
  ('hb_auc_close', '2370baf40dd4e00d4203a9cb39c6e9ef'),
  ('hb_auc_list', '2971b699d760c419157c8a2d06179828'),
  ('hb_auc_list_stones', 'c164e39152381ce317499846dd25a9f9'),
  ('hb_auc_min', '338cd3431c60a7f3d4705d18d297b8fc'),
  ('hb_auc_mine', '6a7ed73de9c8e5187c9eb24693a25ffc'),
  ('hb_auc_npc_tick', 'e71bbcd1576a4a6a65b9034c7d9fda20'),
  ('hb_borrow_friend', '00d86241bf01e7f064e68c4b2c455ada'),
  ('hb_jelly_buy', '1097cb878168838bead057adf21e90be'),
  ('hb_pack_jelly', '6de4e7d1295ce21f9486f6f76bd3d312'),
  ('hb_pay_order', 'b277b5d7ee91f4e22b8159365315636c'),
  ('hb_power', '0396c5729699d9d0ece60f117fbcdfe2'),
  ('hb_pvp_finish', 'daf57fde08320155223bde285fbf7869'),
  ('hb_pvp_list', '0ab81a04899e9d605898ea51adda48ad'),
  ('hb_pvp_pts', 'd5b3350a9c01b4a9a9f6f17758d649d3'),
  ('hb_pvp_settle', 'ded4bdf39f7536945d7842907051825b'),
  ('hb_pvp_start', '09d1fc6880a9f59b29e7d14ced0f52b5'),
  ('hb_raid_info', '29bfb16642e33976130823efd1fe20a1'),
  ('hb_raid_report', 'c636881642621ee78177d813396797e3'),
  ('hb_raid_settle', '7319fac6e5a549df62462a5fc7253b72'),
  ('hb_raid_start', '1c4b4b29b903bb13c615b79fba4ec4b7'),
  ('hb_save_push', 'd2c04414c30aec9d412cae5fc6bcfc19'),
  ('hb_season_rollover', 'a18a90590ffaf61e54c4a6da6b452391'),
  ('hb_submit_fighter', '216de8078eb800f7d2b1799d5619f5c8'),
  ('hb_xchg_ok', 'c657692be1c166a1ed0a220f3027897b'),
  ('hb_xchg_pay', 'ea2f54516005e36b69e17c44514fe921'),
  ('hb_xchg_propose', 'b86ac910e21e74a53b40440433632857')
) x(name, md5)
where not exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname = x.name and md5(pg_get_functiondef(p.oid)) = x.md5);
