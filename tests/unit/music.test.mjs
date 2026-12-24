// 배경음악 악보 (12/24, sys/music.js): 마디 길이·음 이름·화음·장단이 틀리면 노래가 어긋나는데 화면으론 안 보여서 여기서 검사
import { describe, test, expect } from 'vitest';
import { g } from './helpers.mjs';

describe('노래 악보', () => {
  test('모든 마디 길이·음·화음이 맞음', () => {
    const bad = [];
    for (const [k, S] of Object.entries(g.SONGS)) for (const [p, P0] of Object.entries(S.parts)) {
      const P = Object.assign({ b: 16, u: 1 }, S, P0), bars = P.ch.split('|'), M = g.melOf(P.m, P.u); if (M.bars.length !== bars.length) bad.push(`${k}.${p} 마디 수 ${M.bars.length} ≠ ${bars.length}`);
      M.bars.forEach((x, i) => { if (Math.abs(x - P.b) > 1e-6) bad.push(`${k}.${p} ${i + 1}마디 길이 ${x}`); });
      for (const w of P.m.replace(/\|/g, ' ').trim().split(/\s+/)) { const n = w.split(':')[0]; if (n !== '.' && g.midiOf(n) < 0) bad.push(`${k}.${p} 모르는 음 ${w}`); }
      bars.forEach((x, i) => { let t = 0; for (const w of x.trim().split(/\s+/)) { const [n, d] = w.split(':'); if (!g.chordOf(n)) bad.push(`${k}.${p} 모르는 화음 ${w}`); t += d ? +d : P.b; } if (t !== P.b) bad.push(`${k}.${p} ${i + 1}마디 화음 길이 ${t}`); });
    }
    expect(bad).toEqual([]);
  });
  test('순서표의 장단·악기가 있고 장단 길이가 마디와 같음', () => {
    for (const [k, S] of Object.entries(g.SONGS)) for (const f of S.form) {
      const [p, o] = Array.isArray(f) ? f : [f, {}], R = g.RH[o.r || S.r], b = S.parts[p].b || S.b || 16; expect(R, k + ' ' + p).toBeTruthy(); for (const [x, y] of Object.entries(R)) expect(y.length, `${k} ${p} ${x}`).toBe(b); expect(g.INST[o.lead || S.lead], k + ' ' + p).toBeTruthy();
    }
  });
  test('소리 목록: 시간 순서·20초 넘게·한꺼번에 너무 많이 안 남', () => {
    for (const [k, S] of Object.entries(g.SONGS)) {
      const B = g.songBuild(S); expect(B.len, k).toBeGreaterThan(20); expect(B.ev.length, k).toBeGreaterThan(60); expect(B.sec[0], k).toEqual([0, 0]);
      for (let i = 0; i < B.ev.length; i++) { const e = B.ev[i]; if (i) expect(e[0], k).toBeGreaterThanOrEqual(B.ev[i - 1][0]); expect(e[0], k).toBeLessThan(B.len); }
      expect(B.ev.length / B.len, k + ' 1초에 나는 소리').toBeLessThan(45);
    }
  });
  test('장마다 사냥 노래가 다름', () => {
    const names = g.ZONES.map((z, i) => g.chBgm(i)), uniq = [...new Set(names)]; expect(uniq.length).toBe(g.CHAPTERS.filter(Boolean).length); for (const n of uniq) expect(g.SONGS[n], n).toBeTruthy();
    expect(new Set(uniq.map(n => JSON.stringify(g.SONGS[n]))).size).toBe(uniq.length); // 10장은 1장 노래를 조 옮겨 다시 편곡한 것 (다시 온 에버랜드)
  });
});

describe('몬스터 움직임', () => {
  const mk = (ai, over) => Object.assign({ id: 1, m: { ai }, x: 100, y: 100, h: 18, t: 0, st: 'idle', stT: 0, flash: 0, kbx: 0, kby: 0, hopY: 0, atkCd: 0, face: 1, stun: 0 }, over);
  const run = (e, n, f) => { const L = []; for (let i = 0; i < n; i++) { g.G.time += 1 / 60; e.t += 1 / 60; f(e, i); L.push(g.monPose(e)); } return L; };
  test('걸으면 뒤뚱뒤뚱, 서 있으면 숨만 쉼', () => {
    g.G.time = 10; const w = run(mk('chase'), 90, e => { e.x += 0.6; }).slice(30), s = run(mk('chase'), 90, () => { }).slice(30);
    expect(Math.max(...w.map(o => o.lean)) - Math.min(...w.map(o => o.lean))).toBeGreaterThan(1.5); expect(Math.min(...w.map(o => o.oy))).toBeLessThan(-1);
    expect(Math.max(...s.map(o => Math.abs(o.lean)))).toBeLessThan(0.2); expect(Math.max(...s.map(o => o.sy)) - Math.min(...s.map(o => o.sy))).toBeGreaterThan(0.02);
  });
  test('맞으면 찌그러졌다가 돌아옴 · 돌진 전엔 웅크림', () => {
    g.G.time = 50; const e = mk('chase'), L = run(e, 40, (q, i) => { q.flash = i === 5 ? 0.12 : Math.max(0, q.flash - 1 / 60); }); expect(Math.min(...L.slice(5, 9).map(o => o.sy))).toBeLessThan(0.9); expect(L[35].sy).toBeGreaterThan(0.95);
    expect(run(mk('charge', { st: 'tele', dx: 1 }), 3, () => { })[2].sy).toBeLessThan(0.9);
  });
  test('모양이 늘 멀쩡함 (NaN·뒤집힘 없음)', () => {
    for (const k of Object.keys(g.MONS)) { const m = g.MONS[k]; const L = run(mk(m.ai, { m, boss: !!m.boss, h: 40 }), 40, (e, i) => { e.x += i % 9; e.hopY = i % 12; e.st = i % 7 ? 'idle' : 'x'; e.flash = i % 11 ? 0 : 0.12; }); for (const o of L) { for (const v of Object.values(o)) expect(Number.isFinite(v), k).toBe(true); expect(o.sx, k).toBeGreaterThan(0.6); expect(o.sy, k).toBeGreaterThan(0.6); expect(o.sx, k).toBeLessThan(1.5); expect(o.sy, k).toBeLessThan(1.3); } }
    for (let p = 0; p <= 1; p += 0.05) for (const o of [g.monDiePose(p), g.monSpawnPose(p)]) { expect(o.sx).toBeGreaterThan(0); expect(o.sy).toBeGreaterThan(0); }
  });
});
