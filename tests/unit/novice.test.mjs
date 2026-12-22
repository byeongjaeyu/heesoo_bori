import { describe, test, expect } from 'vitest';
import { g, fresh } from './helpers.mjs';

describe('처음 1장을 깨는 사람 돕기 (12/22)', () => {
  test('1장 첫 회차 일반 스테이지에서만', () => {
    fresh({}); g.G.zone = 1; expect(g.novice()).toBe(true);
    fresh({ cleared: 1 }); expect(g.novice()).toBe(false);
    fresh({}); g.G.zone = 4; expect(g.novice()).toBe(false); // 2장
    g.G.zone = 0; g.G.pvp = {}; expect(g.novice()).toBe(false); g.G.pvp = null;
  });
  test('오기: 쓰러질 때마다 한 단계(최대 6), 다른 스테이지로 가면 0', () => {
    const pd = fresh({}); g.G.zone = 1;
    for (let i = 1; i <= 8; i++) expect(g.gritUp(pd)).toBe(Math.min(g.GRIT.max, i));
    expect(g.gritN(pd)).toBe(6); g.G.zone = 2; expect(g.gritN(pd)).toBe(0); expect(g.gritUp(pd)).toBe(1); g.G.zone = 0;
  });
  test('오기는 필드에서만 반영 — 랭킹 스냅샷(G.P 없음)에는 안 들어감', () => {
    const pd = fresh({}); g.G.zone = 1; g.G.P = null; const a0 = g.calcStats().atk; pd.grit = { z: 1, n: 2 };
    expect(g.calcStats().atk).toBe(a0);
    g.G.P = { x: 0, y: 0, hp: 1, mp: 1, buffs: {} }; const st = g.calcStats(); expect(st.atk).toBe(Math.round(a0 * 1.5)); expect(st.taken).toBeCloseTo(0.76); g.G.P = null; g.G.zone = 0;
  });
  test('들어온 곳: 앱 이름이나 사이트 이름만', () => {
    expect(g.stepSrc('Mozilla/5.0 Instagram 457', '')).toBe('insta'); expect(g.stepSrc('… KAKAOTALK 25', 'https://x.com/')).toBe('kakao');
    expect(g.stepSrc('Mozilla/5.0', 'https://gall.dcinside.com/board/view/?id=a&no=1')).toBe('gall.dcinside.com'); expect(g.stepSrc('Mozilla/5.0', '')).toBe('direct');
  });
  test('단계 이름은 서버 규칙(영문 소문자·숫자 12자)·겹치지 않음', () => {
    const k = g.STEPS.map(s => s[0]); expect(new Set(k).size).toBe(k.length); for (const x of k) expect(x).toMatch(/^[a-z0-9]{1,12}$/);
  });
});
