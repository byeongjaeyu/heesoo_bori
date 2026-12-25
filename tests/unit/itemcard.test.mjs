import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// 12/25 사용자 「템 아이콘 뜨는곳 전부」 — 장비 그림을 새로 넣으면 itA(장비) 를 꼭 같이 붙일 것
const OK = ['src/ui/itemcard.js', 'src/minigame/ep2core.js', 'src/ui/hud.js', 'src/ui/gotshow.js']; // 상세 창 자신 · 원터치 미니게임(누르면 입기) · 공격 버튼 · 나온 순간 연출(누르면 넘어감)
const LINE_OK = [/data-m="invsel"/, /const img = /]; // 가방 격자(바로 아래 상세) · 부위 칸·강화 카드(그림 주소만 만드는 줄)
const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);

describe('장비 상세 창', () => {
  it('장비 그림(itemURL)을 그리는 화면은 모두 itA 를 붙임', () => {
    const bad = files('src').filter(f => !f.startsWith('src/draw') && !OK.includes(f)).flatMap(f => fs.readFileSync(f, 'utf8').split('\n').map((s, i) => [f, i + 1, s])
      .filter(([, , s]) => /itemURL\(/.test(s) && !/itA\(|^const xcIt/.test(s) && !(/xcIt\(/.test(s)) && !LINE_OK.some(r => r.test(s))).map(([a, n]) => `${a}:${n}`));
    expect(bad).toEqual([]);
  });
});
