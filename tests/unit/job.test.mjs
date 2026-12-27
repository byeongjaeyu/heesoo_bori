import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

const lv50 = o => fresh(Object.assign({ lv: 50, gold: 0, stones: 0 }, o));
const stat = pd => { g.G.pd = pd; g.G.P = null; g.calcStats(); return g.G.st; };

describe('전직', () => {
  test('Lv50부터, 첫 전직 무료 · 바꾸면 강화석 2,000 + 1,000만G', () => {
    g.JOB_BETA.free = false;
    const p49 = fresh({ lv: 49 }); expect(g.jobSet(p49, 'dev')).toBe(false); expect(p49.job).toBeUndefined();
    const pd = lv50(); expect(g.jobSet(pd, 'dev')).toEqual([]); expect(pd.job).toBe('dev');
    expect(g.jobSet(pd, 'career')).toBe(false); // 돈 없음
    pd.stones = 2500; pd.gold = 10000000; expect(g.jobSet(pd, 'career')).toEqual([]);
    expect([pd.job, pd.stones, pd.gold, pd.jobN]).toEqual(['career', 500, 0, 1]);
    expect(g.jobSet(pd, 'career')).toBe(false); // 같은 직업
    g.JOB_BETA.free = true;
  });
  test('베타 기간: 직업 바꾸기 무료(강화석·골드 그대로)', () => {
    const pd = lv50(); g.jobSet(pd, 'dev'); expect(g.jobSet(pd, 'bride')).not.toBe(false); expect(g.jobSet(pd, 'fish')).not.toBe(false);
    expect([pd.job, pd.stones, pd.gold, pd.jobN]).toEqual(['fish', 0, 0, 2]);
  });
  test('예전 세이브(job 없음)는 직업 효과 없음', () => {
    const pd = lv50(); const a = stat(pd).atk; pd.job = 'nope'; expect(stat(pd).atk).toBe(a); expect(g.jobOf(pd)).toBe(null);
  });
  test('개발자: 맥북 말고 다른 무기(불멸)를 껴도 공격 +20% (12/15)', () => {
    const pd = lv50({ inv: { fist: 1, pv_ring: 1 } }); pd.eq.weapon = 'pv_ring';
    const a0 = stat(pd).atk; g.jobSet(pd, 'dev'); expect(stat(pd).atk).toBe(Math.round(a0 * 1.2));
  });
  test('개발자: 스킬 위력 +15%, 맥북프로 끼면 공격 +20%, 신화 무기도 맥북 레벨 재료', () => {
    const pd = lv50({ inv: { fist: 1, starstick: 1 } }); pd.eq.weapon = 'starstick';
    const base = stat(pd); const a0 = base.atk, s0 = base.skillMul;
    g.jobSet(pd, 'dev'); const st = stat(pd);
    expect(st.skillMul).toBeCloseTo(s0 + 0.15); expect(st.atk).toBe(Math.round(a0 * 1.2));
    expect(g.jobFeedOk(pd, 'starstick', g.ITEMS.goldpan)).toBe(true); expect(g.jobFeedOk(pd, 'starstick', g.ITEMS.limitbag)).toBe(false);
    pd.job = 'career'; expect(g.jobFeedOk(pd, 'starstick', g.ITEMS.goldpan)).toBe(false);
  });
  test('직업 칸 (12/17): 대표 장비 없이도 효과 전부 — 커리어우먼 공격 속도·관통·치명 / 응원단장·낚시왕 공격 +20% / 새신부 회복', () => {
    for (const [j, chk] of [['career', st => { expect(st.rateMul).toBe(1.2); expect(st.pierce).toBe(3); }], ['bride', st => expect(st.regen).toBe(0.03)], ['fish', st => expect(st.dropMul).toBeCloseTo(1.3)]]) {
      const pd = lv50({ inv: { fist: 1, starstick: 1 } }); pd.eq.weapon = 'starstick'; pd.job = j; chk(stat(pd));
    }
    const pd = lv50({ inv: { fist: 1, starstick: 1 } }); pd.eq.weapon = 'starstick'; const a0 = stat(pd).atk; pd.job = 'cheer'; expect(stat(pd).atk).toBe(Math.round(a0 * 1.2));
  });
  test('커리어우먼: 골드 +20%, 사원증이면 공격 속도·관통, 핸드백이면 치명 +5%', () => {
    const pd = lv50({ inv: { fist: 1, goldpan: 1, limitbag: 1 } }); pd.eq.weapon = 'goldpan'; pd.eq.bag = 'limitbag';
    const b = stat(pd); const gm = b.goldMul, cr = b.crit; g.jobSet(pd, 'career'); const st = stat(pd);
    expect(st.goldMul).toBeCloseTo(gm * 1.2); expect(st.rateMul).toBe(1.2); expect(st.pierce).toBe(3); expect(st.crit).toBeGreaterThanOrEqual(cr + 0.05);
  });
  test('응원단장: 응원 장비 개수만큼 공격 +4%, 보리·동료 보너스', () => {
    const pd = lv50({ inv: { fist: 1, bat: 1, uniform: 1, cheercap: 1 } }); Object.assign(pd.eq, { weapon: 'bat', armor: 'uniform', hat: 'cheercap' });
    const b = stat(pd); const a0 = b.atk, bm = b.boriMul; g.jobSet(pd, 'cheer'); const st = stat(pd);
    expect(g.jobSigN(pd, 'cheer')).toBe(3); expect(st.atk).toBeGreaterThan(Math.round(a0 * 1.12)); expect(st.boriMul).toBeCloseTo(bm + 0.2); expect(st.buddyMul).toBe(1.3);
  });
  test('새신부: 처음 전직하면 웨딩 세트 3종(착용) · HP·방어↑ · 3개면 회복', () => {
    const pd = lv50(); const got = g.jobSet(pd, 'bride');
    expect(got.length).toBe(3); expect([pd.eq.weapon, pd.eq.armor, pd.eq.hat]).toEqual(['bouquet', 'wdress', 'veil']);
    const st = stat(pd); expect(st.regen).toBe(0.03);
    pd.job = null; const b = stat(pd); pd.job = 'bride'; const s2 = stat(pd);
    expect(s2.hp).toBeGreaterThan(Math.round(b.hp * 1.15 * 1.21)); expect(s2.def).toBeGreaterThan(Math.round(b.def * 1.1 * 1.21));
    // 바꿨다 돌아와도 선물은 한 번만
    pd.stones = 9999; pd.gold = 1e8; g.jobSet(pd, 'dev'); g.jobSet(pd, 'bride'); expect(Object.keys(pd.inv).filter(k => g.defOf(k) === 'bouquet').length).toBe(1);
  });
  test('커리어우먼: 어떤 무기든 「명함 투척」 — 사거리 120 이상·관통 3, 무기 정의는 안 바뀜 (12/21)', () => {
    for (const w of ['woodsword', 'rb_mop', 'fist', 'goldpan', 'pv_ring']) {
      const pd = lv50({ inv: { fist: 1, [w]: 1 } }); pd.eq.weapon = w; const base = g.ITEMS[w].w;
      const b = stat(pd).weapon; expect(b.style).toBe(base.style); // 직업 없으면 무기 그대로
      g.jobSet(pd, 'career'); const st = stat(pd), cw = st.weapon;
      expect(cw.style).toBe('throw'); expect(cw.reach).toBeGreaterThanOrEqual(120); expect(cw.reach).toBe(Math.max(base.reach, 120));
      expect([cw.mul, cw.rate]).toEqual([base.mul, base.rate]); expect(st.pierce).toBe(3);
      expect(g.ITEMS[w].w.style).toBe(base.style); // 원래 정의는 그대로 (다른 직업·다른 희수)
      pd.job = 'dev'; expect(stat(pd).weapon.style).toBe(base.style);
    }
  });
  test('새신부 선물: 지금 낀 장비가 더 세면 안 바꿔 낌 (12/21)', () => {
    const pd = lv50({ inv: { fist: 1, rb_mop: 1 } }); pd.eq.weapon = 'rb_mop'; pd.enh = { rb_mop: 25 };
    const got = g.jobSet(pd, 'bride'); expect(got.length).toBe(3);
    expect(pd.eq.weapon).toBe('rb_mop'); expect([pd.eq.armor, pd.eq.hat]).toEqual(['wdress', 'veil']); // 시작 장비 칸만 바꿈
    expect(g.ownsDef(pd, 'bouquet')).toBe(true);
  });
  test('낚시왕: 보스 피해 +15%, 직업 칸으로 공격 +20%·드롭 +30%', () => {
    const pd = lv50({ inv: { fist: 1, net: 1, vest: 1 } }); Object.assign(pd.eq, { weapon: 'net', armor: 'vest' });
    const b = stat(pd); const a0 = b.atk, bm = b.bossMul; g.jobSet(pd, 'fish'); const st = stat(pd);
    expect(st.bossMul).toBeCloseTo(bm + 0.15); expect(st.atk).toBeGreaterThanOrEqual(Math.round(a0 * 1.2)); expect(st.dropMul).toBeCloseTo(b.dropMul * 1.3); expect(b.dropMul).toBeCloseTo(1.05); // 바다낚시 세트 2개 = 드롭 +5% (12/25)
  });
  test('대표 장비 보정: 같은 강화면 대표 장비가 초월 장비보다 세짐 (직업이 맞을 때만)', () => {
    const top = { weapon: 'starstick', hat: 'cap_tiara', armor: 'aurorapad', shoes: 'wingshoes', bag: 'aurorabag' };
    const mk = (eq, job) => { const pd = lv50(); pd.inv = {}; pd.enh = {}; pd.book = Object.fromEntries(Object.values(top).map(i => [i, 1])); for (const [s, id] of Object.entries(eq)) { pd.inv[id] = 1; pd.eq[s] = id; pd.enh[id] = 25; } pd.job = job; return stat(pd); };
    const base = mk(top, null);
    for (const [job, eq] of [['cheer', { weapon: 'bat', hat: 'cheercap', armor: 'uniform', shoes: 'spike', bag: 'cheerbag' }], ['fish', { weapon: 'net', hat: 'bucket', armor: 'vest', shoes: 'wingshoes', bag: 'tackle' }]]) {
      const st = mk(eq, job); expect(st.atk).toBeGreaterThan(base.atk * 1.1); expect(st.def).toBeGreaterThanOrEqual(base.def); expect(st.hp).toBeGreaterThanOrEqual(base.hp);
      const oj = job === 'cheer' ? 'fish' : 'cheer'; expect(mk(eq, oj).atk).toBeLessThan(mk(top, oj).atk); // 다른 직업이면 보정 없음
    }
    const pd = lv50(); pd.job = 'cheer'; expect(g.jobSigDef(pd, 'bat').atk).toBe(g.ITEMS.starstick.atk); expect(g.jobSigDef(pd, 'starstick')).toBe(null); expect(g.ITEMS.bat.atk).toBe(48);
  });
  test('웨딩 세트는 거래·도감·분해 제외', () => {
    for (const id of ['bouquet', 'wdress', 'veil']) { expect(g.tradableKey(id)).toBe(false); expect(g.BOOK_ALL.includes(id)).toBe(false); }
  });
  test('직업 기술 (12/22): 직업마다 버튼 스킬 4개 — 이름·설명·아이콘·사거리가 다 있고 이름이 안 겹침', () => {
    const seen = new Set();
    for (const j of Object.keys(g.JOBS)) {
      expect(g.JF[j], j).toBeTruthy(); expect(g.JF_COL[j]).toHaveLength(2);
      for (const id of ['smash', 'nag', 'flash', 'menhera']) {
        const F = g.JOB_FORM[j][id], at = j + ' ' + id; expect(F, at).toBeTruthy();
        for (const k of ['name', 'tip', 'short', 'ex']) expect(F[k], at + ' ' + k).toBeTruthy();
        expect(F.short.length, at).toBeLessThanOrEqual(5); expect(g.ICONS[F.icon], at).toBeTruthy(); expect(F.reach).toBeGreaterThanOrEqual(0);
        for (const ev of [false, true]) for (const l of [1, 3, 5]) { const d = F.desc(l, ev); expect(d, at).not.toMatch(/NaN|undefined|\{/); expect(d).toMatch(/\d/); }
        expect(seen.has(F.name), at).toBe(false); seen.add(F.name);
      }
      const M = g.JOB_FORM[j].menhera; expect(M.ult).toBeTruthy(); expect(M.ultEv).not.toBe(M.ult);
      if (j !== 'mind') for (const id of ['smash', 'nag', 'flash', 'menhera']) { const F = g.JOB_FORM[j][id]; expect([F.name, F.tip, F.short, F.ex, F.ult, F.ultEv, F.sub, F.desc(4, true)].join(' '), j).not.toMatch(/멘헤라|흑화|멘붕/); } // 12/23 사용자: 멘헤라는 따로 직업(mind)
    }
    const pd = lv50(); g.G.pd = pd; expect(g.jobForm(pd, 'smash')).toBe(null); pd.job = 'fish'; expect(g.jobForm(pd, 'smash').name).toBe('참돔 싸대기'); expect(g.jobForm(pd, 'fist')).toBeFalsy();
  });
  test('멘헤라 (12/23): 기본 공격은 그대로 · 기절 시간·보스 기절·기절한 적 피해가 올라감 · 꾸미기 옷 이름에 직업 이름이 안 들어감', () => {
    const pd = lv50(); g.G.pd = pd; g.G.P = null; const w0 = g.calcStats().weapon, a0 = g.G.st.atk; pd.job = 'mind'; const st = g.calcStats();
    expect(st.weapon).toEqual(w0); expect(st.atk).toBeGreaterThan(a0 * 1.15); expect(st.stunMul).toBeGreaterThan(1); expect(st.stunBoss).toBeGreaterThan(0.35 * 2); expect(st.stunDmg).toBeGreaterThan(0.2);
    for (const c of g.COSTUMES) expect(c.name + c.short + c.desc).not.toMatch(/멘헤라|지뢰/);
  });
  test('쿨타임 (12/27): 직업 스킬은 공용보다 길고, 직업이 없으면 공용 그대로 · 필살기 글에 치명타', () => {
    const pd = lv50(); g.G.pd = pd; for (const id of ['smash', 'nag', 'flash', 'menhera']) for (const l of [1, 4]) expect(g.skCdBase(pd, id, l)).toBe(g.SKILLS[id].cd(l));
    for (const j of Object.keys(g.JOBS)) { pd.job = j; for (const id of ['smash', 'nag', 'flash', 'menhera']) for (const l of [1, 4]) expect(g.skCdBase(pd, id, l), j + id).toBeGreaterThan(g.SKILLS[id].cd(l)); expect(g.JOB_FORM[j].menhera.desc(4, true)).toContain('치명타'); }
    expect(g.JOB_CD.menhera).toEqual([45, 40, 35, 30]);
  });
  test('메뉴 전직 탭: 직업 모두 보임', () => {
    const h = g.jobHtml(lv50()); for (const id of Object.keys(g.JOBS)) expect(h).toContain(g.JOBS[id].full);
    expect(g.jobHtml(fresh({ lv: 30 }))).toContain('Lv50가 되면');
  });
});
