import { test as base, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// e2e 는 이름이 전역에 있는 판(dist-test, 빌드가 같이 만듦)으로 — 배포본(dist)은 함수로 감싸서 콘솔에서 G 가 안 보임 (prod.spec 이 확인)
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist-test');
const PROD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
export const URL_MAIN = 'file://' + path.join(DIST, 'index.html');
export const URL_ONETOUCH = 'file://' + path.join(DIST, 'onetouch/index.html');
export const URL_PROD = 'file://' + path.join(PROD, 'index.html');
export const URL_PROD_ONETOUCH = 'file://' + path.join(PROD, 'onetouch/index.html');

/** 가짜 Supabase (메모리). page.evaluate 로 주입 */
export const MOCK_SB = `(() => {
  window.__rows = window.__rows || [];          // hb_fighters
  window.__db = window.__db || { hb_fighters: __rows, hb_saves: [] };
  window.__grants = window.__grants || [];
  window.__rpc = window.__rpc || {};             // 테스트가 rpc 응답을 갈아끼움
  const q = (table) => { const T = __db[table] || (__db[table] = []); const st = { f: [], gt: [], head: false, single: false, upd: null };
    const run = () => { const val = (r, k) => k === 'played' && r.played === undefined ? ((r.snap && r.snap.lv || 1) > 1 || (r.wins || 0) + (r.losses || 0) > 0) : r[k];
    const rows = T.filter(r => st.f.every(([k, v]) => val(r, k) === v) && st.gt.every(([k, v]) => r[k] > v)); if (st.upd) { rows.forEach(r => Object.assign(r, st.upd)); return { error: null }; }
      if (st.single) return { data: rows[0] || null, error: null }; if (st.head) return { count: rows.length, error: null }; return { data: rows, error: null }; };
    const o = { select(c, opt) { if (opt && opt.head) st.head = true; return o; }, limit() { return o; }, order() { return o; }, eq(k, v) { st.f.push([k, v]); return o; }, gt(k, v) { st.gt.push([k, v]); return o; },
      maybeSingle() { st.single = true; const d = run(); return { then: (a, b) => Promise.resolve(d).then(a, b) }; }, insert(row) { T.push(Object.assign({ user_id: 'u-me' }, table === 'hb_fighters' ? { rating: 1000, wins: 0, losses: 0 } : {}, row)); return Promise.resolve({ error: null }); },
      update(u) { st.upd = u; return o; }, then(res, rej) { return Promise.resolve(run()).then(res, rej); } };
    return o; };
  const rpc = (name, args) => { const p = rpcRun(name, args); return { then: (a, b) => p.then(a, b) }; }; // 진짜 supabase-js 처럼 then 만 있음 (.catch·.finally 없음 — 12/25)
  const rpcRun = async (name, args) => {
    if (__rpc[name]) return { data: await __rpc[name](args), error: null };
    if (name === 'hb_claim_grants') { const d = __grants; __grants = []; return { data: d, error: null }; }
    if (name === 'hb_submit_fighter') { const me = __rows.find(r => r.user_id === 'u-me'); const pw = Math.round(args.p_snap.atk * 4 + args.p_snap.hp * 0.5);
      if (!me) { if (!args.p_nick) return { data: { ok: false, reason: 'nickname' }, error: null }; __rows.push({ user_id: 'u-me', nickname: args.p_nick, snap: args.p_snap, power: pw, rating: 1000, wins: 0, losses: 0 }); }
      else Object.assign(me, { snap: args.p_snap, power: pw }, args.p_nick ? { nickname: args.p_nick } : {});
      return { data: { ok: true, power: pw }, error: null }; }
    if (name.startsWith('hb_raid')) {
      const R = window.__raid = window.__raid || { week: '2026-11-16', boss: 'boss2', max_hp: 1000000, hp: 1000000, killed_at: null, ends_at: new Date(Date.now() + 3 * 86400000).toISOString(), max_tries: 3, participants: 0, top: [], my: { damage: 0, tries_today: 0 } };
      if (name === 'hb_raid_info') return { data: R, error: null };
      if (name === 'hb_raid_start') { if (R.my.tries_today >= 3) return { data: { ok: false, reason: 'tries' }, error: null }; R.my.tries_today++; R.open = true; return { data: { ok: true, info: R }, error: null }; }
      if (name === 'hb_raid_report') { if (!R.open) return { data: { ok: false, reason: 'no_open' }, error: null }; R.open = false; const d = args.p_damage; R.my.damage += d; R.hp = Math.max(0, R.hp - d); if (!R.hp) R.killed_at = new Date().toISOString();
        R.participants = 1; R.top = [{ nickname: '나', damage: R.my.damage, mine: true }]; return { data: { ok: true, damage: d, total: R.my.damage, capped: false, info: R }, error: null }; }
    }
    if (name === 'hb_season_info') return { data: { season: '2026-11-16', ends_at: new Date(Date.now() + 2 * 86400000 + 5.5 * 3600000).toISOString(), prev: '2026-11-09',
      top: [{ rank: 1, nickname: '원조희수', rating: 1100, wins: 5, losses: 1 }, { rank: 2, nickname: '보리언니', rating: 1050, wins: 3, losses: 2 }], mine: { rank: 2, rating: 1050, reward: '강화석 100 · 200만G · 자동사냥 2시간' } }, error: null };
    if (name === 'hb_save_push') { const T = __db.hb_saves, row = T.find(r => r.user_id === 'u-me');
      if (row) Object.assign(row, { data: args.p_data || row.data, ep2: args.p_ep2 || row.ep2 }); else T.push({ user_id: 'u-me', data: args.p_data, ep2: args.p_ep2 }); return { data: { ok: true }, error: null }; }
    // 거래 기반 (가짜): 맡기기·취소·받을 장비
    if (name === 'hb_escrow_put') { const E = window.__escrow = window.__escrow || []; const id = 'e' + (E.length + 1); E.push(Object.assign({ id }, args)); return { data: { ok: true, id }, error: null }; }
    if (name === 'hb_escrow_cancel') { const E = window.__escrow || [], e = E.find(x => x.id === args.p_id); if (!e) return { data: { ok: false, reason: 'not_found' }, error: null };
      E.splice(E.indexOf(e), 1); if (e.p_kind === 'item') (window.__deliver = window.__deliver || []).push({ def: e.p_key.split('#')[0], key: e.p_key.split('#')[0] + '#tback1', enh: 0 });
      else __grants.push({ kind: e.p_kind, amount: e.p_amount, note: '거래 취소 반환' }); return { data: { ok: true }, error: null }; }
    if (name === 'hb_escrow_mine') return { data: (window.__escrow || []).map(e => ({ id: e.id, kind: e.p_kind, amount: e.p_amount })), error: null };
    if (name === 'hb_claim_items') return { data: window.__deliver || [], error: null };
    // 경매장 (가짜): __auc 목록, 입찰·등록 기록 __aucCalls
    if (name.startsWith('hb_auc_')) { const A = window.__auc = window.__auc || [], C = window.__aucCalls = window.__aucCalls || []; C.push([name, args]);
      if (name === 'hb_auc_browse') { const sl = args.p_slot || ''; return { data: A.filter(a => a.state !== 'sold' && (!sl || (sl === 'gear' ? a.def !== 'stones' : sl === 'stones' ? a.def === 'stones' : sl === 'etc' ? false : a.slot === sl))), error: null }; }
      if (name === 'hb_auc_mine') return { data: { selling: A.filter(a => a.mine), bidding: A.filter(a => a.top), done: [] }, error: null };
      if (name === 'hb_auc_list') { A.push({ id: 'a' + (A.length + 1), def: args.p_key.split('#')[0], rar: 5, slot: 'weapon', enh: 0, start: args.p_start, buyout: args.p_buyout, bid: null, bids: 0, min: args.p_start, ends: new Date(Date.now() + args.p_hours * 3600e3).toISOString(), seller: '나', mine: true }); return { data: { ok: true, id: 'a' + A.length }, error: null }; }
      if (name === 'hb_auc_list_stones') { A.push({ id: 'a' + (A.length + 1), def: 'stones', rar: 0, slot: 'stones', qty: args.p_qty, enh: 0, start: args.p_start, buyout: args.p_buyout, bid: null, bids: 0, min: args.p_start, ends: new Date(Date.now() + args.p_hours * 3600e3).toISOString(), seller: '나', mine: true }); return { data: { ok: true, id: 'a' + A.length }, error: null }; }
      if (name === 'hb_auc_bid') { const a = A.find(x => x.id === args.p_id); if (args.p_amount < a.min) return { data: { ok: false, reason: 'low', min: a.min }, error: null };
        const buy = a.buyout && args.p_amount >= a.buyout, amt = buy ? a.buyout : args.p_amount; Object.assign(a, { bid: amt, bids: a.bids + 1, top: true, min: Math.ceil(amt * 1.05) }); if (buy) { a.state = 'sold'; if (a.def === 'stones') __grants.push({ kind: 'stones', amount: a.qty, note: '경매 낙찰 (강화석)' }); else (window.__deliver = window.__deliver || []).push({ def: a.def, key: a.def + '#tauc01', enh: a.enh }); }
        return { data: { ok: true, bought: !!buy, bid: amt }, error: null }; }
      if (name === 'hb_auc_cancel') { const a = A.find(x => x.id === args.p_id); A.splice(A.indexOf(a), 1); return { data: { ok: true }, error: null }; } }
    // 1:1 교환 (가짜): __xc = { why, list, partner }, 호출 기록 __xcCalls
    if (name.startsWith('hb_xchg_')) { const X = window.__xc = window.__xc || { why: null, list: [] }, C = window.__xcCalls = window.__xcCalls || []; C.push([name, args]);
      if (name === 'hb_xchg_mine') return { data: { why: X.why, list: X.list }, error: null };
      if (name === 'hb_xchg_find') return { data: X.partner && args.p_nick === X.partner.nick ? Object.assign({ ok: true }, X.partner) : { ok: false, reason: 'no_user' }, error: null };
      if (name === 'hb_xchg_propose') { X.list.unshift({ id: 't' + (X.list.length + 1), dir: 'out', state: 'open', who: args.p_nick, give: [], gold: args.p_gold, want: [], want_gold: args.p_want_gold, expires: new Date(Date.now() + 864e5).toISOString() }); return { data: { ok: true, id: 't' + X.list.length }, error: null }; }
      if (name === 'hb_xchg_accept') { const t = X.list.find(x => x.id === args.p_id); t.state = 'done'; for (const it of t.give) (window.__deliver = window.__deliver || []).push({ def: it.def, key: it.def + '#txc001', enh: it.enh }); if (t.gold) __grants.push({ kind: 'gold', amount: Math.floor(t.gold * 0.95), note: '1:1 교환 (수수료 5% 제외)' }); return { data: { ok: true }, error: null }; }
      if (name === 'hb_xchg_cancel') { const t = X.list.find(x => x.id === args.p_id); t.state = t.dir === 'out' ? 'cancelled' : 'declined'; return { data: { ok: true }, error: null }; } }
    // 친구 (가짜): __fr = { list 친구 [{user_id, nickname, snap, pts, sent, got, new, on, place}], asks 받은 신청, out 보낸 신청, rec 추천, msgs {사용자: [쪽지]} }, 부른 기록 __frCalls
    if (name.startsWith('hb_friend_')) { const D = window.__fr = Object.assign({ list: [], asks: [], out: [], rec: [], msgs: {} }, window.__fr), C = window.__frCalls = window.__frCalls || []; C.push([name, args || {}]);
      const me = __rows.find(r => r.user_id === 'u-me'), ok = o => ({ data: Object.assign({ ok: true }, o), error: null }), no = reason => ({ data: { ok: false, reason }, error: null }), of = (L, u) => L.find(x => x.user_id === u), cut = (k, u) => { D[k] = D[k].filter(x => x.user_id !== u); }, cp = x => JSON.parse(JSON.stringify(x));
      const say = (u, from, k, b) => { const L = D.msgs[u] = D.msgs[u] || []; L.push({ id: (D.id = (D.id || 1000) + 1), u: from, k, b: b == null ? null : b, at: new Date().toISOString() }); }, add = f => { cut('asks', f.user_id); cut('out', f.user_id); cut('rec', f.user_id); D.list.push({ pts: 0, sent: false, got: false, new: 0, on: new Date().toISOString(), place: null, ...f }); say(f.user_id, 'u-me', 'add'); };
      const lite = L => cp(L).map(f => { delete f.snap; return f; });
      if (name === 'hb_friend_info') { if (!me) return ok({ nick: false }); return ok(args.p_full ? { nick: true, list: cp(D.list), asks: cp(D.asks), out: cp(D.out), rec: cp(D.rec) } : { nick: true, list: lite(D.list), asks: lite(D.asks), out: null, rec: null }); }
      if (name === 'hb_friend_ask') { const t = args.p_user ? of([...D.rec, ...D.asks, ...D.list, ...D.out, ...__rows], args.p_user) : [...D.rec, ...D.asks, ...D.list, ...D.out, ...__rows].find(x => x.nickname === String(args.p_nick || '').trim()); if (!t) return no('none'); if (t.user_id === 'u-me') return no('self'); if (of(D.list, t.user_id)) return no('in'); const r = { friend: false, user_id: t.user_id, nickname: t.nickname }; if (of(D.asks, t.user_id)) { add(cp(t)); return ok({ ...r, friend: true }); } if (!of(D.out, t.user_id)) D.out.push(cp(t)); cut('rec', t.user_id); return ok(r); }
      if (name === 'hb_friend_act') { const u = args.p_user, a = args.p_act; if (a === 'cancel') cut('out', u); if (a === 'no') cut('asks', u); if (a === 'yes') { const t = of(D.asks, u); if (!t) return no('gone'); add(cp(t)); } if (a === 'cut') { cut('list', u); delete D.msgs[u]; } return ok(); }
      if (name === 'hb_friend_heart') { const L = D.list.filter(f => !f.sent && (!args.p_user || f.user_id === args.p_user)); if (!L.length) return no('done'); const ups = []; for (const f of L) { const l0 = friendLv(f.pts); f.sent = true; f.pts++; const l = friendLv(f.pts); if (l > l0) { ups.push({ user_id: f.user_id, l }); __grants.push({ kind: 'stones', amount: RULES.friend.gift[l - 1], note: '우정 선물' }); say(f.user_id, 'u-me', 'lv', String(l)); } } return ok({ n: L.length, ups }); }
      if (name === 'hb_friend_say') { if (!of(D.list, args.p_user)) return no('off'); say(args.p_user, 'u-me', 'chat', args.p_body); return ok(); }
      if (name === 'hb_friend_talk') { const f = of(D.list, args.p_user); if (!f) return no('off'); f.new = 0; return ok({ list: cp((D.msgs[args.p_user] || []).filter(m => m.id > (args.p_after || 0))), pts: f.pts, got: f.got, on: f.on, place: f.place }); }
      return { data: null, error: null }; }
    // 길드 (가짜): __gd = { g 내 길드 | null, role, mem, asks, list, msgs, att, give, got, base 남들이 잡은 수, mine }, 부른 기록 __gdCalls
    if (name.startsWith('hb_guild_')) { const D = window.__gd = Object.assign({ g: null, role: 'lead', mem: [], asks: [], list: [], msgs: [], att: false, give: 0, got: [], base: 0, mine: 0, sent: [] }, window.__gd), C = window.__gdCalls = window.__gdCalls || []; C.push([name, args]);
      const me = __rows.find(r => r.user_id === 'u-me'), ok = o => ({ data: Object.assign({ ok: true }, o), error: null }), no = reason => ({ data: { ok: false, reason }, error: null }), gain = n => { const a = guildLv(D.g.xp); D.g.xp += n; const b = guildLv(D.g.xp), m = D.mem.find(x => x.user_id === 'u-me'); if (m) m.xp += n; if (b > a) say('lv', String(b)); return { xp: D.g.xp, l0: a, l1: b }; };
      const say = (k, b, u = 'u-me', n) => D.msgs.push({ id: D.msgs.length + 1, u, n: n || (me && me.nickname) || '나', k, b, at: new Date().toISOString() });
      const enter = (g, role) => { D.g = g; D.role = role; D.mem.push({ ...me, role, xp: 0, wk: D.mine, att: D.att, on: new Date().toISOString() }); say(role === 'lead' ? 'made' : 'join'); };
      if (name === 'hb_guild_info') { if (!me) return ok({ nick: false }); if (!D.g) return ok({ nick: true, asks: D.sent, invs: JSON.parse(JSON.stringify(D.invs || [])) }); for (const m of D.mem) if (m.user_id === 'u-me') Object.assign(m, { snap: me.snap, nickname: me.nickname, att: D.att, wk: D.mine, role: D.role });
        return ok(JSON.parse(JSON.stringify({ nick: true, g: D.g, role: D.role, att: D.att, give: D.give, got: D.got, new: D.new || 0, mine: D.mine, tot: D.base + D.mine, nasks: D.asks.length, mem: args.p_full ? D.mem : null, asks: args.p_full ? D.asks : [] }))); }
      if (name === 'hb_guild_list') return { data: D.list.concat(D.g ? [{ ...D.g, n: D.mem.length, lead: (D.mem.find(m => m.role === 'lead') || {}).nickname, pw: 1000, mine: true }] : []), error: null };
      if (name === 'hb_guild_make') { if (D.list.some(g => g.name === args.p_name)) return no('dup'); enter({ id: 9, name: args.p_name, emb: args.p_emb, col: args.p_col, intro: args.p_intro, notice: '', open: args.p_open, xp: 0 }, 'lead'); return ok({ id: 9, gold: RULES.guild.cost }); }
      if (name === 'hb_guild_join') { const V = (D.invs || []).find(x => x.id === args.p_id), g = D.list.find(x => x.id === args.p_id) || { ...V }; D.invs = V ? [] : D.invs; if (!g.open && !V) { D.sent.push(g.id); return ok({ in: false }); } D.list = D.list.filter(x => x !== g); D.mem = g.mem || []; enter({ notice: '', ...g }, 'mem'); return ok({ in: true }); }
      if (name === 'hb_guild_pals') return ok({ list: JSON.parse(JSON.stringify((D.pals || []).filter(p => !D.mem.some(m => m.user_id === p.user_id)))) });
      if (name === 'hb_guild_inv') { const p = (D.pals || []).find(x => x.user_id === args.p_user) || {}; if (p.gn) return no('other'); if (p.cool) return no('cool'); if (p.want) { D.mem.push({ ...p, role: 'mem', xp: 0, wk: 0, att: false }); return ok({ in: true, nickname: p.nickname }); } p.inv = true; return ok({ in: false, nickname: p.nickname || '친구' }); }
      if (name === 'hb_guild_edit') { Object.assign(D.g, { emb: args.p_emb, col: args.p_col, intro: args.p_intro, notice: args.p_notice, open: args.p_open }); return ok(); }
      if (name === 'hb_guild_att') { if (D.att) return no('done'); D.att = true; __grants.push({ kind: 'stones', amount: RULES.guild.att.s, note: '길드 출석' }); return ok(gain(RULES.guild.att.xp)); }
      if (name === 'hb_guild_give') { if (D.give + args.p_gold > RULES.guild.give.max) return no('max'); D.give += args.p_gold; say('give', String(args.p_gold)); return ok({ ...gain(args.p_gold / RULES.guild.give.unit * RULES.guild.give.xp), gold: args.p_gold }); }
      if (name === 'hb_guild_box') { let n = 0; RULES.guild.box.forEach((b, i) => { if (D.base + D.mine >= b.n && !D.got.includes(i + 1)) { D.got.push(i + 1); n++; __grants.push({ kind: b.k, amount: b.v, note: '길드 사냥 상자' }); } }); return ok({ n }); }
      if (name === 'hb_guild_say') { say('chat', args.p_body); return ok(); }
      if (name === 'hb_guild_talk') { D.new = 0; return ok({ list: D.msgs.filter(m => m.id > (args.p_after || 0)) }); }
      if (name === 'hb_guild_act') { const a = args.p_act, u = args.p_user; if (a === 'cancel') D.sent = D.sent.filter(x => x !== args.p_id); if (a === 'inno') D.invs = D.invs.filter(x => x.id !== args.p_id); if (a === 'uninv') D.pals.find(x => x.user_id === u).inv = false; if (a === 'leave') { D.g = null; D.mem = []; } if (a === 'kick') D.mem = D.mem.filter(m => m.user_id !== u);
        if (a === 'yes' || a === 'no') { const m = D.asks.find(x => x.user_id === u); D.asks = D.asks.filter(x => x !== m); if (a === 'yes') D.mem.push({ ...m, role: 'mem', xp: 0, wk: 0, att: false, on: new Date().toISOString() }); } if (a === 'lead') { D.role = 'mem'; for (const m of D.mem) m.role = m.user_id === u ? 'lead' : 'mem'; } return ok(); } }
    // 쿠폰 (가짜): __cpn = { 코드: { name, rewards } | { reason, … } }, 부른 기록 __cpnCalls. __cpnLost 면 서버엔 기록됐는데 답이 안 온 것처럼
    if (name.startsWith('hb_coupon_')) { const T = window.__cpn = window.__cpn || {}, C = window.__cpnCalls = window.__cpnCalls || []; C.push([name, args]); const sv = (__db.hb_saves.find(r => r.user_id === 'u-me') || {}).data;
      if (name === 'hb_coupon_use') { const c = T[args.p_code]; if (!c) return { data: { ok: false, reason: 'none' }, error: null }; if (c.reason) return { data: Object.assign({ ok: false }, c), error: null }; if (!sv) return { data: { ok: false, reason: 'save' }, error: null };
        if (c.rewards.some(r => !args.p_kinds.includes(r.k))) return { data: { ok: false, reason: 'update' }, error: null }; c.used = true; if (window.__cpnLost) return { data: null, error: { message: 'Failed to fetch' } }; return { data: { ok: true, code: args.p_code, name: c.name, rewards: c.rewards }, error: null }; }
      return { data: Object.entries(T).filter(([k, c]) => c.used && !((sv && sv.cpn) || {})[k]).map(([code, c]) => ({ code, name: c.name, rewards: c.rewards })), error: null }; }
    // 젤리 지갑 (가짜): __wallet = { paid, free }, 산 기록 __jBuys. __jLost 면 처음 한 번은 서버엔 됐는데 답이 안 온 것처럼
    if (name === 'hb_jelly_mine') { const w = window.__wallet; return { data: Object.assign({ ok: true, used: !!w, paid: 0, free: 0 }, w), error: null }; }
    if (name === 'hb_pack_jelly') { if (window.__pjLost) return { data: null, error: { message: 'Failed to fetch' } }; const w = window.__wallet = window.__wallet || { paid: 0, free: 0 }; if (!window.__pj) { window.__pj = 1; w.free += RULES.jelly.pack; } return { data: { ok: true, used: true, ...w }, error: null }; }
    if (name === 'hb_jelly_buy') { const w = window.__wallet = window.__wallet || { paid: 0, free: 0 }, B = window.__jBuys = window.__jBuys || [], it = RULES.jelly.shop.find(p => p[0] === args.p_item), n = it ? it[1] : 0;
      if (!B.some(b => b.req === args.p_req)) { if (!it) return { data: { ok: false, why: 'item' }, error: null }; if (w.paid + w.free < n) return { data: { ok: false, why: 'short', ...w }, error: null };
        const f = Math.min(w.free, n); w.free -= f; w.paid -= n - f; B.push({ item: it[0], req: args.p_req }); __grants.push({ kind: it[2], amount: it[3], note: '젤리 상점 · ' + it[5] }); if (window.__jLost) { window.__jLost = 0; return { data: null, error: { message: 'Failed to fetch' } }; } }
      return { data: { ok: true, used: true, ...w }, error: null }; }
    if (name === 'hb_make_transfer_code') return { data: [{ code: 'ABCD2345', expires_at: new Date(Date.now() + 600000).toISOString() }], error: null };
    return { data: null, error: null }; };
  // 가짜 Realtime 채널: 테스트가 __chan.emit('broadcast'|'presence', event, payload) 로 다른 희수를 흉내냄
  window.__sent = [];
  const channel = (name) => { const hs = []; const ch = window.__chan = {
    name, pres: {}, on(type, filt, cb) { hs.push({ type, ev: filt.event, cb }); return ch; },
    subscribe(cb) { ch.sub = cb; setTimeout(() => { cb('SUBSCRIBED'); const pre = window.__prefill && window.__prefill[name]; if (pre) { for (let i = 0; i < pre; i++) ch.pres['u-x' + i] = [{ u: 'u-x' + i, n: '희수' + i, x: 280, y: 600 }]; ch.emit('presence', 'sync'); } }, 10); return ch; },
    async track(m) { ch.pres['u-me'] = [m]; ch.emit('presence', 'sync'); return 'ok'; }, async untrack() { return 'ok'; },
    async send(msg) { __sent.push(msg); return 'ok'; }, presenceState() { return ch.pres; },
    emit(type, ev, payload) { for (const h of hs) if (h.type === type && h.ev === ev) h.cb(type === 'broadcast' ? { payload } : (payload || {})); } };
    return ch; };
  // 가짜 로그인: __user 로 연결 상태, 연결·로그인 요청은 __oauth 에 기록
  const auth = { async getUser() { return { data: { user: window.__user || { id: 'u-me', is_anonymous: true, identities: [] } } }; },
    async getSession() { return { data: { session: { access_token: 'a', refresh_token: 'r' } } }; },
    async linkIdentity(o) { window.__oauth = ['link', o.provider]; return { data: {}, error: null }; }, async signInWithOAuth(o) { window.__oauth = ['login', o.provider]; return { data: {}, error: null }; },
    async setSession() { return { error: null }; }, async signOut() { return { error: null }; } };
  accFetchProv = async () => window.__prov || ['google', 'kakao'];
  window.__fn = window.__fn || {};               // Edge Function (SB.functions.invoke) 가짜 응답
  const functions = { async invoke(name, opt) { const f = __fn[name]; if (!f) return { data: null, error: { message: 'no function', context: { json: async () => null } } }; return { data: await f(opt && opt.body), error: null }; } };
  const mk = () => ({ from: q, rpc, channel, removeChannel() { }, auth, functions });
  SB = mk(); PV.uid = 'u-me';
  sbInit = async () => { SB = mk(); PV.uid = 'u-me'; };
})()`;

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    // 실제 서버/외부 CDN 은 막음 (테스트가 운영 DB 를 건드리지 않게)
    await page.route(/supabase\.co|cdn\.jsdelivr\.net|tosspayments\.com/, r => r.abort());
    page.errors = errors;
    // 던전에서 불멸이 나오면(1~2%) 결과 창 앞에 큰 연출이 뜸 → 알아서 눌러 넘김 (연출 자체는 weekly.spec 이 removeLocatorHandler 하고 봄)
    await page.addLocatorHandler(page.locator('#immshow.s2'), async () => { await page.waitForTimeout(750); await page.locator('#immshow').click({ force: true, timeout: 2000 }).catch(() => { }); });
    await use(page);
    expect(errors, '페이지 JS 오류').toEqual([]);
  }
});
export { expect };

/** 세이브를 심고 새로고침 (기본: 보리 합류 완료·오늘 출석 완료 → 스토리 대화나 출석 창이 끼어들지 않게) */
export async function withSave(page, url, patch = {}) {
  await page.goto(url);
  for (let i = 0; i < 4; i++) { // 크롬이 새로고침 직전에 쓴 localStorage 를 늦게 저장해서 세이브가 없는 채로 뜰 때가 있음 → 없으면 다시 (12/25)
    await page.evaluate(p => { const pd = Object.assign(newPD(), { boriJoined: true, guide: 99, att: { last: todayKey(), n: 1 } }, p); localStorage.setItem(SAVEKEY, JSON.stringify(pd)); localStorage.setItem('hb_notes_seen', '9999'); localStorage.setItem('hb_noweek', '1'); }, patch);
    await page.reload(); await page.waitForTimeout(500);
    if (await page.evaluate(() => !!localStorage.getItem(SAVEKEY) && localStorage.getItem('hb_noweek') === '1')) break;
  }
}
/** 게임 화면으로 바로 진입 */
export async function enterZone(page, zone = 1) {
  await page.evaluate(z => { G.pd = loadGame(); calcStats(); startZone(z); document.querySelector('#title').hidden = true; }, zone);
  await page.waitForFunction(() => G.state === 'play');
}
/** 메뉴 탭 열기 */
export async function openTab(page, tab) {
  await page.evaluate(t => { if (G.state === 'menu') { MTAB = t; renderMenu(true); } else openMenu(t); }, tab);
  await page.locator('#menu').waitFor({ state: 'visible' });
}

/** 로비 버튼 누르기: 시트(도전·상점·거래·소셜·설정·보상함) 안에 있으면 그 시트를 먼저 엶 */
export async function tap(page, sel) {
  await page.waitForSelector(sel, { state: 'attached' });
  const st = await page.evaluate(s => { const el = document.querySelector(s), p = el && el.closest('.tsp'), sh = document.querySelector('#tsheet');
    const open = sh && !sh.hidden ? ([...sh.querySelectorAll('.tsp')].find(x => !x.hidden) || {}).dataset?.nav : null; return { need: p ? p.dataset.nav : null, open }; }, sel);
  if (st.need === 'dg' && st.open !== 'dg') { await tap(page, '#tDg'); } // 보스 던전 고르기는 「도전」 시트 안에서 한 번 더 (12/22)
  else if (st.need && st.need !== st.open) {
    if (st.open && (st.need === 'set' || st.need === 'rew')) await page.click('#tsheet .tsh-bg', { position: { x: 20, y: 20 } });
    await page.click(st.need === 'set' ? '#tGear' : st.need === 'rew' ? '#tRew' : `#tnav [data-nav="${st.need}"]`);
  }
  await page.click(sel);
}
