import { test, expect, URL_MAIN, withSave, enterZone } from './fixtures.mjs';

const forgeDoneWait = page => page.waitForFunction(() => FORGE.st === 'done', null, { timeout: 25000 });
/** 신화가 나와도 안 멈추게 — 켜기 전에 벌써 신화가 나와 멈춰 있으면 「그냥 지나가기」까지 눌러 줌 */
const forgePass = page => page.evaluate(() => { FORGE.pass = true; if (FORGE.st === 'pause') { FORGE.guard = 0; forgeClick('pass'); } });
const forgeClose = async page => { await page.evaluate(() => { FORGE.guard = 0; }); await page.click('#forge [data-fg="end"]'); await expect(page.locator('#forge')).toBeHidden(); };

test('자동 재련 공방 (12/22): 한 번씩 두드리며 목표까지 · 이미 목표면 안 열림 · 잠근 줄 유지 · 골드 모자라면 멈춤', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 2000000000, stones: 0, inv: { starstick: 1 }, eq: { weapon: 'starstick' } });
  await enterZone(page, 0);
  await page.evaluate(() => { G.pd.ach = Object.fromEntries(ACH.map(a => [a.id, 1])); openMenu('equip'); });
  await page.click('[data-m="enhMode"][data-v="h:ref"]');
  const box = page.locator('.refauto');
  await expect(box).toBeVisible();
  await expect(page.locator('.refgr p')).toHaveCount(4); await expect(page.locator('.refgr .g3')).toContainText('12.8~17%');
  // 공격 · 전설↑ · 중불(200번)
  await box.locator('[data-m="refAimK"][data-v="atkP"]').click();
  await box.locator('[data-m="refAimG"][data-v="2"]').click();
  await expect(page.locator('.refauto [data-m="refAimK"].on')).toHaveAttribute('data-v', 'atkP');
  await expect(page.locator('.rarow.fire .invchip')).toHaveText([/약불\s*50번/, /중불\s*200번/, /센불\s*1,000번/]);
  expect(await page.evaluate(() => loadGame().refAim)).toEqual({ k: 'atkP', g: 2, n: 200 });
  await page.screenshot({ path: 'test-results/refauto.png' });
  const g0 = await page.evaluate(() => G.pd.gold);
  await page.click('.refauto [data-m="refAuto"]');
  await expect(page.locator('#forge')).toBeVisible(); await expect(page.locator('#forge .fgl')).toHaveCount(3);
  await forgePass(page); await forgeDoneWait(page);
  const r = await page.evaluate(() => { const lines = G.pd.ref.starstick.lines; return { n: G.pd.ref.starstick.n, run: FORGE.run.n, seen: FORGE.seen.reduce((a, b) => a + b, 0), hit: lines.some(l => l.k === 'atkP' && l.g >= 2), gold: G.pd.gold, saved: loadGame().gold }; });
  expect(r.n).toBeGreaterThan(0); expect(r.n).toBeLessThanOrEqual(200); expect(r.run).toBe(r.n); expect(r.seen).toBe(r.n * 3);
  expect(r.gold).toBe(g0 - r.n * 1500000); expect(r.saved).toBe(r.gold);
  if (r.n < 200) { expect(r.hit).toBe(true); await expect(page.locator('#forge [data-fg="lockgo"]')).toBeVisible(); }
  await forgeClose(page);
  // 이미 목표가 잠기지 않은 줄에 있으면 안 굴림
  await page.evaluate(() => { G.pd.ref.starstick.lines = [{ k: 'atkP', v: 15, g: 3, x: 1 }, { k: 'crit', v: 1.5, g: 0, x: 1 }, { k: 'critD', v: 6, g: 0, x: 1 }]; renderMenu(); });
  const n1 = await page.evaluate(() => G.pd.ref.starstick.n);
  await page.click('.refauto [data-m="refAuto"]');
  expect(await page.evaluate(() => G.pd.ref.starstick.n)).toBe(n1); await expect(page.locator('#forge')).toBeHidden();
  await expect(page.locator('#toasts')).toContainText('이미 목표');
  // 잠그면 나머지 줄만 굴림 · 골드가 모자라면 멈춤 (잠금 1줄 = 300만G)
  await page.click('[data-m="refLock"][data-v="starstick:0"]');
  await page.evaluate(() => { G.pd.gold = 3000000 * 3 + 5; renderMenu(); });
  await page.locator('.refauto [data-m="refAimG"][data-v="3"]').click();
  await page.locator('.refauto [data-m="refAimK"][data-v="bossP"]').click();
  await page.click('.refauto [data-m="refAuto"]'); await forgePass(page); await forgeDoneWait(page);
  const s = await page.evaluate(() => ({ n: G.pd.ref.starstick.n, gold: G.pd.gold, first: G.pd.ref.starstick.lines[0] }));
  expect(s.first).toMatchObject({ k: 'atkP', v: 15, lk: 1 });
  expect(s.n - n1).toBeLessThanOrEqual(3); expect(s.gold).toBeGreaterThanOrEqual(5);
});

test('재련 공방 (12/22): 한 번 재련은 결과 먼저 저장 → 줄이 하나씩 멈춤 · 톡 누르면 바로 · 잠그고 다시 · 자동은 멈추기·신화에서 물어보기 · 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_MAIN, { lv: 50, gold: 9000000000, stones: 0, inv: { starstick: 1 }, eq: { weapon: 'starstick' } });
  await enterZone(page, 0);
  await page.evaluate(() => { G.pd.ach = Object.fromEntries(ACH.map(a => [a.id, 1])); openMenu('equip'); });
  await page.click('[data-m="enhMode"][data-v="h:ref"]');
  // 시간은 직접 흘려 봄
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const run = n => page.evaluate(n => { for (let i = 0; i < n; i++) forgeTick(1 / 60); return FORGE.st; }, n);
  const lines = L => page.evaluate(L => { G.pd.ref.starstick.lines = L; }, L), A = (k, v, g, lk) => ({ k, v, g, x: 1, ...(lk ? { lk: 1 } : {}) });
  await page.locator('.refc > [data-m="refine"]').click();
  await expect(page.locator('#forge')).toBeVisible();
  expect(await page.evaluate(() => [G.pd.ref.starstick.n, loadGame().ref.starstick.n, loadGame().gold === G.pd.gold, FORGE.st])).toEqual([1, 1, true, 'roll']);
  await lines([A('bossP', 27, 3), A('atkP', 3.2, 0), A('crit', 2.4, 1)]);
  expect(await run(40)).toBe('reveal'); expect(await run(25)).toBe('reveal');
  await expect(page.locator('#forge .fgl').nth(1)).toContainText('+3.2%'); await expect(page.locator('#forge .fgl').first()).toHaveClass(/spin/); // 신화 줄은 맨 뒤
  await run(30); await expect(page.locator('#forge .fgl').first()).toHaveClass(/pre p3/); // 멈추기 전 두근두근
  await page.click('#forge .fgsay'); // 톡 = 바로 보기
  expect(await page.evaluate(() => FORGE.st)).toBe('done'); await expect(page.locator('#forge .fgl').first()).toContainText('+27%'); await expect(page.locator('.enhfx')).toContainText('신화!');
  // 막 멈춘 직후엔 안 눌림 → 조금 뒤 「잠그고 다시」 = 신화 줄은 잠기고 값은 2배
  const g1 = await page.evaluate(() => G.pd.gold); await page.evaluate(() => forgeClick('lockgo')); expect(await page.evaluate(() => G.pd.gold)).toBe(g1);
  await run(30); await page.click('#forge [data-fg="lockgo"]');
  expect(await page.evaluate(() => [G.pd.gold, G.pd.ref.starstick.lines[0].lk, G.pd.ref.starstick.lines[0].v, FORGE.st])).toEqual([g1 - 3000000, 1, 27, 'roll']);
  await lines([A('bossP', 27, 3, 1), A('atkP', 3.2, 0), A('crit', 1.4, 0)]); await run(200); expect(await page.evaluate(() => FORGE.st)).toBe('done');
  await page.evaluate(() => document.querySelectorAll('.enhfx').forEach(e => e.remove())); await page.waitForTimeout(450); // 멈추는 튕김이 끝난 뒤 재기
  const m = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), b = r('.fgbox'), h = r('.fghd'), c = r('.fgcv'), f = [...document.querySelectorAll('#forge .fgl')].map(x => x.getBoundingClientRect()), d = r('#forge [data-fg="again"]'), e = r('#forge [data-fg="end"]'); return { head: c.top - h.bottom, side: c.left - b.left, gap: f[1].top - f[0].bottom, foot: d.top - f[2].bottom, bot: b.bottom - e.bottom, h: b.height, over: document.querySelector('.fgbox').scrollHeight - document.querySelector('.fgbox').clientHeight }; });
  expect(m.head).toBeGreaterThanOrEqual(8); expect(m.side).toBeGreaterThanOrEqual(10); expect(m.gap).toBeGreaterThanOrEqual(5); expect(m.foot).toBeGreaterThanOrEqual(10); expect(m.bot).toBeGreaterThanOrEqual(12); expect(m.over).toBeLessThanOrEqual(1);
  await page.screenshot({ path: 'test-results/forge.png' });
  // 결과 화면에서 「한 번씩 | 자동」을 골라 이어서 (12/22 「한 번씩은 못해?」)
  await expect(page.locator('#forge .fgseg .on')).toHaveText('한 번씩'); await expect(page.locator('#forge [data-fg="again"]')).toContainText('한 번 더 재련');
  await page.click('#forge [data-fg="mode"][data-v="auto"]'); await expect(page.locator('#forge [data-fg="again"]')).toContainText('자동으로 두드리기');
  await page.click('#forge [data-fg="mode"][data-v="one"]'); const n9 = await page.evaluate(() => G.pd.ref.starstick.n);
  await page.click('#forge [data-fg="again"]'); expect(await page.evaluate(() => [G.pd.ref.starstick.n, FORGE.st, FORGE.auto])).toEqual([n9 + 1, 'roll', false]);
  await lines([A('bossP', 27, 3, 1), A('atkP', 3.2, 0), A('crit', 1.4, 0)]); await run(230); await page.evaluate(() => document.querySelectorAll('.enhfx').forEach(e => e.remove()));
  await page.click('#forge [data-fg="end"]'); await expect(page.locator('#forge')).toBeHidden(); await expect(page.locator('.refl').first()).toContainText('보스 피해 +27%');
  // 자동: 처음엔 천천히, 갈수록 빨리 · 「멈추기」는 지금 줄 그대로
  await page.evaluate(() => { G.pd.refAim = { k: 'atkP', g: 3, n: 200 }; window.__r = Math.random; Math.random = () => window.__r() * 0.9; forgeOpen('starstick', true); }); // 0.9 아래 = 전설·신화 안 나옴
  await run(60); const a = await page.evaluate(() => FORGE.run.n); await run(180); const b = await page.evaluate(() => FORGE.run.n); expect(a).toBeGreaterThan(2); expect(a).toBeLessThan(10); expect(b - a).toBeGreaterThan(20);
  const bw = await page.evaluate(() => [G.pd.ref.starstick.lines, G.pd.gold]); await page.click('#forge [data-fg="stop"]');
  expect(await page.evaluate(() => [G.pd.ref.starstick.lines, G.pd.gold])).toEqual(bw); expect(await page.evaluate(() => [FORGE.st, loadGame().gold === G.pd.gold])).toEqual(['done', true]);
  // 목표 아닌 신화가 나오면 멈춰서 물어봄 → 잠그고 계속 → 남은 횟수 이어서, 다음 신화는 지나가기
  await run(30); await page.click('#forge [data-fg="again"]');
  const myth = () => page.evaluate(() => { const R = FORGE.run, st = R.step.bind(R); R.step = () => { const L = st(), i = L ? L.findIndex(l => !l.lk) : -1; if (i >= 0) R.myth = L[i] = { k: 'critD', v: 48, g: 3, x: 1 }; R.step = st; return L; }; });
  await run(20); await myth(); await run(60); expect(await page.evaluate(() => FORGE.st)).toBe('pause'); await expect(page.locator('#forge .fgsay')).toContainText('신화'); await page.screenshot({ path: 'test-results/forge-pause.png' });
  const n0 = await page.evaluate(() => FORGE.run.n); await page.evaluate(() => { FORGE.guard = 0; }); await page.click('#forge [data-fg="lockgo"]');
  expect(await page.evaluate(() => [FORGE.st, FORGE.run.n, G.pd.ref.starstick.lines.filter(l => l.lk).length])).toEqual(['roll', n0, 2]);
  await run(20); await myth(); await run(60); expect(await page.evaluate(() => FORGE.st)).toBe('pause'); await expect(page.locator('#forge [data-fg="lockgo"]')).toHaveCount(0); // 마지막 한 줄은 못 잠금
  await page.evaluate(() => { FORGE.guard = 0; }); await page.click('#forge [data-fg="pass"]'); await myth(); await run(60); expect(await page.evaluate(() => FORGE.st)).toBe('roll');
  await page.click('#forge [data-fg="fast"]'); expect(await page.evaluate(() => [FORGE.run.over, FORGE.run.n, FORGE.st])).toEqual([true, 200, 'reveal']);
  await run(200); expect(await page.evaluate(() => FORGE.st)).toBe('done'); await page.evaluate(() => { Math.random = window.__r; }); expect(errs).toEqual([]);
});

test('재련 부위별 옵션 (12/22): 붙는 옵션·부위 표가 보임 · 예전 옵션은 표시하고 다시 굴리기 전에 물어봄 · 여백', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withSave(page, URL_MAIN, { lv: 50, gold: 2000000000, stones: 0, inv: { aurorabag: 1, starstick: 1 }, eq: { weapon: 'starstick', bag: 'aurorabag' }, ref: { aurorabag: { n: 3, lines: [{ k: 'atkP', v: 14.4, g: 3, x: 1, lk: 1 }, { k: 'atkP', v: 16.3, g: 3, x: 1 }, { k: 'goldP', v: 8, g: 0, x: 1 }] } } });
  await enterZone(page, 0);
  await page.evaluate(() => { G.pd.ach = Object.fromEntries(ACH.map(a => [a.id, 1])); openMenu('equip'); });
  await page.click('[data-m="enhMode"][data-v="h:ref"]');
  await expect(page.locator('.refpool')).toContainText('무기에 붙는 옵션'); await expect(page.locator('.refpool i')).toHaveText(['공격력', '치명타 확률', '치명타 피해', '보스 피해']);
  await page.locator('.eqpick .eqp', { hasText: '가방' }).first().click();
  await expect(page.locator('.refpool i')).toHaveText(['골드 획득', '이동 속도', '방어력', '최대 HP']);
  await expect(page.locator('.refl .old')).toHaveCount(2); await expect(page.locator('.refold')).toBeVisible();
  await expect(page.locator('.refauto [data-m="refAimK"]')).toHaveCount(5); await expect(page.locator('.refauto [data-m="refAimK"][data-v="atkP"]')).toHaveCount(0);
  await page.locator('.refpool').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'test-results/refpool.png' });
  // 열린 예전 전설↑ 옵션이 있으면 물어봄 → 아니요면 그대로, 예면 굴림(잠근 줄은 남음)
  await page.locator('.refc > [data-m="refine"]').click(); await expect(page.locator('#confirm')).toBeVisible(); await page.click('#cfNo');
  expect(await page.evaluate(() => G.pd.ref.aurorabag.n)).toBe(3);
  await page.locator('.refc > [data-m="refine"]').click(); await page.click('#cfYes'); await forgeDoneWait(page); await forgeClose(page);
  const r = await page.evaluate(() => ({ n: G.pd.ref.aurorabag.n, ks: G.pd.ref.aurorabag.lines.map(l => l.k), pool: REF_POOL.bag })); expect(r.n).toBe(4); expect(r.ks[0]).toBe('atkP'); expect(r.ks.slice(1).every(k => r.pool.includes(k))).toBe(true);
  // 한 번 굴린 뒤엔 안 물어봄
  await page.locator('.refc > [data-m="refine"]').click(); await expect(page.locator('#confirm')).toBeHidden(); expect(await page.evaluate(() => G.pd.ref.aurorabag.n)).toBe(5); await forgeDoneWait(page); await forgeClose(page);
  await page.locator('.refmap summary').click(); await expect(page.locator('.refmap p')).toHaveCount(8); await expect(page.locator('.refmap i.on')).toHaveCount(4);
  const m = await page.evaluate(() => { const c = document.querySelector('.eqdet').getBoundingClientRect(), d = document.querySelector('.refmap').getBoundingClientRect(), a = document.querySelector('.refauto').getBoundingClientRect(), i = [...document.querySelectorAll('.refmap i')].every(e => e.getBoundingClientRect().right <= d.right - 6); return [d.top - a.bottom, d.left - c.left, c.right - d.right, c.bottom - d.bottom, i]; });
  expect(m[0]).toBeGreaterThanOrEqual(8); expect(m[1]).toBeGreaterThanOrEqual(10); expect(m[2]).toBeGreaterThanOrEqual(10); expect(m[3]).toBeGreaterThanOrEqual(8); expect(m[4]).toBe(true);
  await page.locator('.refmap').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'test-results/refmap.png' });
});
