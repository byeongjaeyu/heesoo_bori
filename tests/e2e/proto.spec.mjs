import { test, expect } from '@playwright/test';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

let server;
let baseUrl = '';

test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0];
    let filePath = path.join(DIST_DIR, clean === '/' ? 'index.html' : clean);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.afterAll(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

test.use({ viewport: { width: 1280, height: 720 } });

test('Steam 로그라이트 Phase 1 프로토타입(/proto/): 타이틀·다국어·전투·보리 명령·진화·상점·보스·승리 풀 루프', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto(`${baseUrl}/proto/`, { waitUntil: 'networkidle' });

  // 1. Title screen + Phaser canvas + KO/EN switching
  await expect(page.locator('#game-mount canvas')).toBeVisible();
  await expect(page.locator('[data-screen="title"]')).toBeVisible();
  await expect(page.locator('.title-h1')).toHaveText('보리와 대모험');

  await page.locator('[data-action="set-lang"][data-lang="en"]').click();
  await expect(page.locator('.title-h1')).toHaveText('BORI & ME');
  await page.locator('[data-action="set-lang"][data-lang="ko"]').click();
  await expect(page.locator('.title-h1')).toHaveText('보리와 대모험');

  // 2. Job selection & start run (Angler)
  await page.locator('[data-action="select-job"][data-job="cheer"]').click();
  await page.locator('[data-action="select-job"][data-job="angler"]').click();
  await page.locator('[data-action="start-run"]').click();

  await expect(page.locator('[data-screen="hud"]')).toBeVisible();
  await expect(page.locator('.wave-pill')).toContainText('1/10');

  // 3. Active combat + Dash + Bori Sic + Bori Recall
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(400);
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(350);
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(500);

  const combatState = await page.evaluate(() => window.__PROTO__.getState());
  expect(combatState.phase).toBe('playing');
  expect(combatState.heroDamageTotal + combatState.boriDamageTotal).toBeGreaterThan(0);

  // 4. Wave 1 clear -> Shop -> Buy / Reroll / Next Wave
  await page.evaluate(() => {
    window.__PROTO__.grantGold(150);
    window.__PROTO__.forceWaveClear();
  });
  await expect(page.locator('[data-screen="shop"]')).toBeVisible();
  await page.locator('[data-action="buy-card"]:not([disabled])').first().click();
  await page.locator('[data-action="reroll"]').click();
  await page.locator('[data-action="next-wave"]').click();

  await expect(page.locator('[data-screen="hud"]')).toBeVisible();
  await expect(page.locator('.wave-pill')).toContainText('2/10');

  // 5. Wave 3 clear -> Bori Evolution modal -> Pick branch -> Shop
  await page.evaluate(() => {
    window.__PROTO__.jumpToWave(3);
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__PROTO__.forceWaveClear());
  await expect(page.locator('[data-screen="bori_evo"]')).toBeVisible();
  await page.locator('[data-action="choose-evo"][data-branch="mascot"]').click();
  await expect(page.locator('[data-screen="shop"]')).toBeVisible();
  const afterEvo = await page.evaluate(() => window.__PROTO__.getState());
  expect(afterEvo.boriLevels.mascot).toBe(1);

  // 6. Wave 5 Mid-Boss & Wave 10 Stage Boss + Ult trigger
  await page.evaluate(() => window.__PROTO__.jumpToWave(5));
  await expect(page.locator('[data-testid="boss-bar"]')).toBeVisible();
  await expect(page.locator('[data-testid="boss-bar"]')).toContainText('폭주 회전목마 기사');

  await page.evaluate(() => window.__PROTO__.jumpToWave(10));
  await expect(page.locator('[data-testid="boss-bar"]')).toContainText('대왕 솜사탕 골렘');
  await page.evaluate(() => window.__PROTO__.triggerUlt());
  await page.waitForTimeout(300);

  // 7. Victory summary screen
  await page.evaluate(() => window.__PROTO__.setVictory());
  await expect(page.locator('[data-screen="victory"]')).toBeVisible();
  await expect(page.locator('.summary-box')).toContainText('스테이지 클리어');

  expect(errors).toEqual([]);
});
