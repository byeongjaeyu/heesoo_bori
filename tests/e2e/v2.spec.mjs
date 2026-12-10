import { test, expect, withSave, enterZone } from './fixtures.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const URL_V2 = pathToFileURL(path.resolve('dist-test/v2/index.html')).href;
const URL_V2_PROD = pathToFileURL(path.resolve('dist/v2/index.html')).href;

test('V2 에디션(/v2/): 로비 통일 초상화 · 4방향 이동/공격 · 픽셀 미니맵 · 원형 목재 HUD · 기존 세이브 100% 공유', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));

  await withSave(page, URL_V2, {
    lv: 18, gold: 45200, stones: 320, boriJoined: true,
    inv: { fist: 1, churros: 1, cap_grey: 1, fleece: 1, sneakers: 1, silverbag: 1 },
    eq: { weapon: 'churros', hat: 'cap_grey', armor: 'fleece', shoes: 'sneakers', bag: 'silverbag' },
    skills: { smash: 3, nag: 3, flash: 2, menhera: 1, bark: 3, zoomies: 2 }
  });

  // 1. V2 바디 클래스, V2 배지, V1 돌아가기 링크, 로비 통일 초상화 확인
  await expect(page.locator('body.v2')).toBeVisible();
  await expect(page.locator('#v2Badge')).toHaveText('V2');
  await expect(page.locator('#v2SwitchV1')).toBeVisible();
  const lobbyPortrait = await page.locator('.tprof img').getAttribute('src');
  expect(lobbyPortrait).toContain('v2-art/portraits/hee.png');

  // 2. 필드 진입 → 좌상단 초상화 통일 · 미니슬롯 · 미니맵 · 원형 액션 버튼 확인
  await enterZone(page, 0);
  const hudPortrait = await page.locator('#pfImg').getAttribute('src');
  expect(hudPortrait).toContain('v2-art/portraits/hee.png');
  await expect(page.locator('#v2MinimapWrap')).toBeVisible();
  await expect(page.locator('#v2SubSlots')).toBeVisible();
  await expect(page.locator('#v2GoldMini')).toHaveText('45,200');
  const atkSrc = await page.locator('#atkImg').getAttribute('src');
  expect(atkSrc).toContain('v2-art/ui/sword.png');

  // 3. 4방향 이동(위/아래/좌/우) & 공격 애니메이션 정상 작동 확인
  const dirs = await page.evaluate(() => {
    const out = [];
    for (const [fx, fy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
      G.P.fx = fx; G.P.fy = fy; G.P.dir = dirOf(fx, fy); G.P.moving = true; G.P.walkT += 0.2;
      renderGame();
      out.push(G.P.dir);
    }
    G.P.atkAnim = 0.18;
    renderGame();
    return out;
  });
  expect(dirs).toEqual(['up', 'right', 'left', 'down']);
  expect(errs).toEqual([]);
});

test('V2 배포본(dist/v2/index.html): 전역 누출 없이 정상 부팅', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL_V2_PROD);
  await expect(page.locator('body.v2')).toBeVisible();
  await expect(page.locator('#title')).toBeVisible();
  const leaked = await page.evaluate(() => [typeof window.G, typeof window.pd]);
  expect(leaked).toEqual(['undefined', 'undefined']);
  expect(errs).toEqual([]);
});
