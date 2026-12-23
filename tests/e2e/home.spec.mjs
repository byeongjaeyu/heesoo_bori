import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

// 로비로 버튼 (12/23 사용자 「사냥맵에서 바로 로비로 나갈 수 있는 버튼 — 지금은 나가는 방법이 너무 어려워」)
const SAVE = { lv: 50, cleared: 3, boriJoined: true, gold: 1234, skills: { smash: 5, nag: 5, flash: 5, menhera: 4, fist: 5 } };

test('사냥 중 「로비로」: 한 번 누르면 저장하고 바로 로비 · 다른 버튼과 안 겹침 · 이야기·광장에선 안 보임', async ({ page }) => {
  await withSave(page, URL_MAIN, SAVE);
  for (const [w, h] of [[360, 660], [390, 844], [844, 390], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h }); await enterZone(page, 1); await expect(page.locator('#homeBtn')).toBeVisible();
    const hit = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), a = r(document.querySelector('#homeBtn')), bad = []; for (const s of ['#menuBtn', '#sndBtn', '#gold', '#hudL', '#boriHud', '#quest', '#bossBar', ...[...document.querySelectorAll('#ctrl button')].map(b => '#' + b.id).filter(x => x !== '#')]) { const e = document.querySelector(s); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') continue; const b = r(e); if (!b.width) continue; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad.push(s); } return { bad, w: a.width, h: a.height, in: a.right <= innerWidth && a.top >= 0 }; });
    expect(hit, w + 'x' + h).toMatchObject({ bad: [], in: true }); expect(hit.h).toBeGreaterThanOrEqual(30); expect(hit.w).toBeGreaterThanOrEqual(56);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { G.pd.gold = 7777; G.boss = null; }); await page.click('#homeBtn');
  await expect(page.locator('#title')).toBeVisible(); expect(await page.evaluate(() => [G.state, loadGame().gold])).toEqual(['title', 7777]);
  await page.evaluate(() => { document.body.classList.add('inPlaza'); document.querySelector('#hud').hidden = false; }); await expect(page.locator('#homeBtn')).toBeHidden();
});

test('보스전·도전 중엔 한 번 물어봄: 아니요 = 그대로 계속, 네 = 그 도전의 결과 화면', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await withSave(page, URL_MAIN, SAVE); await enterZone(page, 1);
  await page.evaluate(() => { const b = spawnEnemy(ZONES[G.zone].boss, G.P.x, G.P.y - 60); b.spawnT = 0; b.atk = 0; G.boss = b; G.P.inv = 99; });
  await page.click('#homeBtn'); await expect(page.locator('#confirm')).toContainText('보스와 싸우는 중'); expect(await page.evaluate(() => G.state)).toBe('menu'); // 묻는 동안 멈춤
  await page.click('#cfNo'); expect(await page.evaluate(() => G.state)).toBe('play');
  await page.click('#homeBtn'); await page.click('#cfYes'); await expect(page.locator('#title')).toBeVisible();
  // 보스 타워: 결과 화면으로
  await page.evaluate(() => { document.querySelector('#title').hidden = true; startTower(1); }); await page.waitForFunction(() => G.state === 'play' && G.tower); await page.click('#homeBtn'); await expect(page.locator('#confirm')).toContainText('도전을 그만두고'); await page.click('#cfYes');
  await expect(page.locator('#towerRes')).toBeVisible();
});
