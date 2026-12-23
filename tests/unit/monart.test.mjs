// 몬스터 새 그림 (12/23): draw/monart.js 도구 + draw/boss1~3·mob1~3 — 표가 다 그려지는지, 빠진 몬스터가 없는지
import { describe, test, expect } from 'vitest';
import { g } from './helpers.mjs';

describe('몬스터 그림', () => {
  test('모든 몬스터에 새 그림이 있음 — 보스는 큰 그림(이름 뒤 @)', () => {
    const miss = [];
    for (const [k, m] of Object.entries(g.MONS)) { const a = g.MONART[m.spr + (m.boss ? '@' : '')]; if (!a) miss.push(k); else if (m.boss) expect(a.sc, k).toBeGreaterThan(1); }
    expect(miss).toEqual([]);
  });
  test('그림마다 오류 없이 그려지고 칸 수가 짝수 (화면 크기 = 칸 ÷ 2)', () => {
    for (const k of Object.keys(g.MONART)) { const a = g.MONART[k], c = g.artCanvas(k); expect([c.width % 2, c.height % 2], k).toEqual([0, 0]); expect(c.width, k).toBeGreaterThanOrEqual(a.w); expect(c.width - a.w, k).toBeLessThanOrEqual(16); if (a.dir) expect([1, -1], k).toContain(a.dir); }
  });
  test('화면 크기: 보스는 희수보다 크고 한 화면을 다 가리지 않음', () => {
    for (const [k, m] of Object.entries(g.MONS)) if (m.boss) { const s = g.bossSpr(m.spr), h = s.H * m.scale, w = s.W * m.scale; expect(h, k).toBeGreaterThan(28); expect(h, k).toBeLessThan(76); expect(w, k).toBeLessThan(80); }
  });
});
