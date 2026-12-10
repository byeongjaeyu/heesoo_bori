import { test, expect, withSave, enterZone } from './fixtures.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const URL_V2 = pathToFileURL(path.resolve('dist-test/v2/index.html')).href;
const URL_V2_PROD = pathToFileURL(path.resolve('dist/v2/index.html')).href;

test('V2 에디션(/v2/): 로비·HUD 통일 초상화 · 5대 전직 4방향/초상화 · 내 희수/전직 탭 16비트 적용 · 픽셀 미니맵 · 기존 세이브 공유', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));

  await withSave(page, URL_V2, {
    lv: 55, gold: 45200, stones: 320, boriJoined: true, job: 'bride',
    inv: { fist: 1, churros: 1, cap_grey: 1, fleece: 1, sneakers: 1, silverbag: 1 },
    eq: { weapon: 'churros', hat: 'cap_grey', armor: 'fleece', shoes: 'sneakers', bag: 'silverbag' },
    skills: { smash: 3, nag: 3, flash: 2, menhera: 1, bark: 3, zoomies: 2 }
  });

  // 1. 로비: V2 배지 + 새신부(bride) 통일 초상화 확인
  await expect(page.locator('body.v2')).toBeVisible();
  await expect(page.locator('#v2Badge')).toHaveText('V2');
  await expect(page.locator('#v2SwitchV1')).toBeVisible();
  const lobbyPortrait = await page.locator('.tprof img').getAttribute('src');
  expect(lobbyPortrait).toContain('v2-art/jobs/bride/portrait.png');

  // 2. 메뉴 > 내 희수 (look 탭): 모험 수첩 상단 히어로 배너 + 옛날 도트가 아닌 V2 16비트 미리보기
  await page.evaluate(() => lobbyMenu('look'));
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#v2MenuHero')).toBeVisible();
  const lookSrc = await page.locator('#mbody img').first().getAttribute('src');
  expect(lookSrc && (lookSrc.includes('v2-art/jobs/bride') || lookSrc.startsWith('data:image/png'))).toBe(true);

  // 2-b. 메뉴 > 이야기 (story 앨범): 일러스트 스토리 카드 렌더링 + 컷신 재생 시 시네마틱 컷인 카드 출력
  await page.evaluate(() => { setMTab('story'); renderMenu(true); });
  await expect(page.locator('.v2salbum-hd')).toBeVisible();
  await expect(page.locator('.v2scard').first()).toBeVisible();
  await page.evaluate(() => {
    dialog([{ who: 'bori', text: '멍멍! 언니 여기 봐!' }], () => {});
  });
  await expect(page.locator('#v2CinemaTop')).toBeVisible();
  await expect(page.locator('#v2CutCard')).toBeVisible();
  await expect(page.locator('#v2CutCap')).toContainText('보리');
  await page.evaluate(() => { dlgTap(); dlgTap(); });

  // 3. 메뉴 > 전직 (job 탭): 5대 전직 모두 16비트 초상화 + 전신 스프라이트 표시 확인
  await page.evaluate(() => { setMTab('job'); renderMenu(true); });
  await expect(page.locator('.v2jprev')).toHaveCount(5);
  const jobImgs = await page.locator('.v2jprev img.v2jp').evaluateAll(els => els.map(e => e.getAttribute('src')));
  expect(jobImgs.every(s => s && s.includes('v2-art/jobs/') && s.endsWith('/portrait.png'))).toBe(true);

  // 4. 필드 진입 → 좌상단 초상화 새신부 통일 · 미니맵 · 원형 버튼 · 4방향 이동/공격 확인
  await page.evaluate(() => closeMenu());
  await enterZone(page, 0);
  const hudPortrait = await page.locator('#pfImg').getAttribute('src');
  expect(hudPortrait).toContain('v2-art/jobs/bride/portrait.png');
  await expect(page.locator('#v2MinimapWrap')).toBeVisible();
  await expect(page.locator('#v2SubSlots')).toBeVisible();
  const atkSrc = await page.locator('#atkImg').getAttribute('src');
  expect(atkSrc).toContain('v2-art/ui/sword.png');

  // 5. 전직 변경(cheer) → 초상화 즉시 응원단장으로 변경 + 4방향 이동/공격 오류 없음
  const res = await page.evaluate(() => {
    G.pd.job = 'cheer';
    setHudImages();
    const out = [];
    for (const [fx, fy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
      G.P.fx = fx; G.P.fy = fy; G.P.dir = dirOf(fx, fy); G.P.moving = true; G.P.walkT += 0.2;
      renderGame();
      out.push(G.P.dir);
    }
    G.P.atkAnim = 0.18;
    renderGame();
    return { dirs: out, pf: document.querySelector('#pfImg').getAttribute('src') };
  });
  expect(res.dirs).toEqual(['up', 'right', 'left', 'down']);
  expect(res.pf).toContain('v2-art/jobs/cheer/portrait.png');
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
