// 배경 그림 (12/23 사용자: 「배경 사람들이 너무 대충 · 조잡해 보이는 맵 수정」)
import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { g } from './helpers.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');

describe('맵 테마', () => {
  test('장마다 테마 이름이 겹치지 않음 (겹치면 뒤 장 배경이 앞 장을 덮어씀 — 2장 주차장이 5장 공터로 나오던 것)', () => {
    const seen = {}; for (const c of g.CHAPTERS) if (c && c.themes) for (const k of Object.keys(c.themes)) { expect(seen[k], k).toBeUndefined(); seen[k] = c.c; }
    for (const k of Object.keys(g.WALK_DEF.themes)) expect(seen[k], k).toBeUndefined();
    for (const z of g.ZONES) expect(g.THEME[z.theme], z.theme).toBeTruthy();
  });
  test('꾸미기 표(deco.js)의 테마·소품 이름이 진짜 있음', () => {
    const s = src('draw/deco.js'), dg = s.slice(s.indexOf('const DG = {'), s.indexOf('const DP = {')), dp = s.slice(s.indexOf('const DP = {'), s.indexOf('export function decoGround'));
    const G1 = [...dg.matchAll(/^ {2}([a-z0-9]+)\(\{/gm)].map(m => m[1]), P1 = [...dp.matchAll(/^ {2}([a-z0-9]+): \[/gm)].map(m => m[1]);
    expect(G1.length).toBeGreaterThan(20); for (const k of [...G1, ...P1]) expect(g.THEME[k], k).toBeTruthy();
    const props = new Set([...s.matchAll(/^ {2}([a-zA-Z0-9]+): i? ?\(?\)? ?=> prop\(/gm)].map(m => m[1])), used = [...dp.matchAll(/\['([a-zA-Z0-9]+)', \d/g)].map(m => m[1]);
    for (const k of used) expect(props.has(k), k).toBe(true); for (const k of props) expect(used.includes(k), '안 쓰는 소품 ' + k).toBe(true);
  });
  test('9장까지 빈 맵 없음: 3장부터 모든 스테이지에 바닥 그림이나 소품이 있음', () => {
    const s = src('draw/deco.js'); for (const z of g.ZONES.slice(8)) if (!['stand', 'select'].includes(z.theme) && !(g.THEME[z.theme] || {}).bare) expect(new RegExp('^  ' + z.theme + '[(:]', 'm').test(s), z.theme).toBe(true);
  });
});

describe('배경 사람', () => {
  test('장면에 나오는 사람 이름이 표(FOLK)에 있음', () => {
    const L = [...src('draw/scenery.js').matchAll(/\b(?:P|Wk)\('([a-zA-Z0-9]+)'/g)].map(m => m[1]); expect(L.length).toBeGreaterThan(40);
    for (const k of L) expect(g.FOLK[k], k).toBeTruthy();
  });
});

describe('이야기 말버릇', () => {
  test('같은 말버릇을 여기저기 되풀이하지 않음 (사용자: 「빼」·「진짜 이 남자가」를 상황에 안 맞게 막 쓴다)', () => {
    const all = fs.readdirSync(path.join(ROOT, 'texts/ko')).filter(f => /^(ch|dg)\d/.test(f)).flatMap(f => Object.values(JSON.parse(src('../texts/ko/' + f))));
    const n = re => all.filter(t => re.test(String(t))).length;
    expect(n(/^「?빼\.?」?$/)).toBeLessThanOrEqual(3); expect(n(/진짜 이 남자가/)).toBeLessThanOrEqual(2); expect(n(/^「?뭐\?{3,}/)).toBeLessThanOrEqual(4);
  });
});
