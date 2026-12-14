import { test, expect, withSave, enterZone } from './fixtures.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const URL_V2 = pathToFileURL(path.resolve('dist-test/v2/index.html')).href;
const URL_V2_PROD = pathToFileURL(path.resolve('dist/v2/index.html')).href;

test('V2 에디션(/v2/): 로비·HUD 통일 초상화 · 5대 전직 4방향/초상화 · 내 희수/전직 탭 16비트 적용 · 픽셀 미니맵 · 기존 세이브 공유', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));

  await withSave(page, URL_V2, {
    lv: 55, gold: 45200, stones: 320, boriJoined: true, job: 'career', cleared: 2,
    inv: { fist: 1, churros: 1, umbrella: 1, cap_grey: 1, fleece: 1, sneakers: 1, silverbag: 1 },
    eq: { weapon: 'churros', hat: 'cap_grey', armor: 'fleece', shoes: 'sneakers', bag: 'silverbag' },
    skills: { smash: 3, nag: 3, flash: 2, menhera: 1, bark: 3, zoomies: 2 }
  });

  // 1. 로비: V2 배지 + 커리어우먼(career) 정장 통일 초상화 확인
  await expect(page.locator('body.v2')).toBeVisible();
  await expect(page.locator('#v2Badge')).toHaveText('V2');
  await expect(page.locator('#v2SwitchV1')).toBeVisible();
  const lobbyPortrait = await page.locator('.tprof img').getAttribute('src');
  expect(lobbyPortrait).toContain('v2-art/jobs/career/portrait.png');
  // 1-b. 로비 하단 네비게이션바 5종 아이콘 + 좌측 원탭 퀵-숏컷 리본(#v2LobbyLeft) 확인
  const navSrcs = await page.locator('#tnav img').evaluateAll(els => els.map(e => e.getAttribute('src') || ''));
  expect(navSrcs.length).toBe(5);
  for (const s of navSrcs) expect(s).toContain('v2-art/ui/');
  await expect(page.locator('#v2LobbyLeft .v2lq')).toHaveCount(5);

  // 2. 메뉴 > 장비: V2 3-Zone 커맨드 센터(#v2SideRail) + 좌우 스플릿(.v2eq-split) + 페이퍼돌(.v2eq-doll) + 5열 그리드 인벤토리 + 아이템 상세스펙 모달 검증
  await page.evaluate(() => lobbyMenu('equip'));
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#v2MenuHero')).toBeVisible();
  await expect(page.locator('#v2SideRail .v2rail-btn').first()).toBeVisible();
  await expect(page.locator('.v2eq-split')).toBeVisible();
  await expect(page.locator('.v2eq-doll')).toBeVisible();
  await expect(page.locator('.v2eq-slot')).toHaveCount(7);
  await expect(page.locator('.v2inv-grid')).toBeVisible();
  // 착용 장비 슬롯(churros) 클릭 → 공용 아이템 상세스펙 모달(#v2SpecModal) 표시 + 닫기
  await page.locator('.v2eq-slot[data-v2eqid="churros"]').click();
  await expect(page.locator('#v2SpecModal')).toBeVisible();
  await expect(page.locator('#v2SpecBody')).toContainText('공격력');
  await expect(page.locator('#v2SpecBody')).toContainText('착용 중');
  await page.locator('#v2SpecModal [data-v2sp="close"]').first().click();
  await expect(page.locator('#v2SpecModal')).toBeHidden();
  // 미착용 무기(umbrella) 그리드 셀 클릭 → 상세스펙 모달(착용 장비 비교 포함) + 하단 요약 동시 갱신 → 모달에서 장착하기 클릭 → 실제 착용 반영!
  await page.locator('.v2inv-cell[data-v2id="umbrella"]').click();
  await expect(page.locator('.v2inv-detail')).toContainText('장우산');
  await expect(page.locator('#v2SpecModal')).toBeVisible();
  await expect(page.locator('#v2SpecBody')).toContainText('장우산');
  await expect(page.locator('#v2SpecBody')).toContainText('착용 중 장비와 비교');
  await page.locator('#v2SpecModal [data-v2sp="equip"][data-v="umbrella"]').click();
  await expect(page.locator('#v2SpecModal')).toBeHidden();
  expect(await page.evaluate(() => G.pd.eq.weapon)).toBe('umbrella');
  const lensUrls = await page.evaluate(() => [itemURL('lens_clear'), itemURL('lens_heart'), itemURL('lens_aurora'), itemURL('ev_lens')]);
  expect(lensUrls[0]).toContain('ui/lens_clear.png');
  expect(lensUrls[1]).toContain('ui/lens_heart.png');
  expect(lensUrls[2]).toContain('ui/lens_aurora.png');
  expect(lensUrls[3]).toContain('ui/ev_lens.png');
  for (const u of lensUrls) expect(u).not.toContain('stone.png');
  // 부위 필터 탭 클릭 시 스크롤이 위로 초기화되지 않고 유지되는지 검증
  await page.evaluate(() => { const b = document.querySelector('#mbody'); b.scrollTop = b.scrollHeight; });
  const beforeY = await page.evaluate(() => document.querySelector('#mbody').scrollTop);
  await page.locator('.v2inv-tab[data-v2f="weapon"]').click();
  await expect(page.locator('.v2inv-cell[data-v2id]')).toHaveCount(3);
  const afterY = await page.evaluate(() => document.querySelector('#mbody').scrollTop);
  expect(afterY).toBeGreaterThanOrEqual(Math.max(0, beforeY - 40));

  // 2-a. 경매장(#auc) 올라온 아이템 클릭 → 상세스펙 모달(#v2SpecModal) 표시 검증 (강화·레벨·재련·비교·판매자)
  await page.evaluate(() => {
    $('#menu').hidden = true;
    $('#auc').hidden = false;
    AUC.tab = 'browse';
    AUC.cat = 'gear';
    AUC.err = '';
    AUC.list = [{
      id: 'lot-1', def: 'starstick', rar: 5, enh: 15, ilv: 3, qty: 0,
      ref: { lines: [{ k: 'atkP', v: 12, g: 3 }, { k: 'crit', v: 5, g: 2 }] },
      start: 200000, bid: 250000, bids: 2, min: 260000, buyout: 500000,
      seller: '보리집사', ends: new Date(Date.now() + 7200e3).toISOString(), mine: false, top: false
    }];
    aucRender();
  });
  await expect(page.locator('#aucBody .card.aucc[data-v2auc-spec="0"]')).toBeVisible();
  await page.locator('#aucBody .card.aucc[data-v2auc-spec="0"] .mid').click();
  await expect(page.locator('#v2SpecModal')).toBeVisible();
  await expect(page.locator('#v2SpecBody')).toContainText('+15');
  await expect(page.locator('#v2SpecBody')).toContainText('Lv.3');
  await expect(page.locator('#v2SpecBody')).toContainText('공격력');
  await expect(page.locator('#v2SpecBody')).toContainText('보리집사');
  await expect(page.locator('#v2SpecBody .v2sp-rchip')).toHaveCount(2);
  await page.locator('#v2SpecModal [data-v2sp="close"]').first().click();
  await expect(page.locator('#v2SpecModal')).toBeHidden();
  await page.evaluate(() => { $('#auc').hidden = true; $('#menu').hidden = false; });

  // 2-b. 메뉴 > 내 희수: V2에서는 구 '꾸미기(look)' 탭이 완전히 제거되고 도감·칭호·이야기만 표시됨
  await page.evaluate(() => { setMTab('book'); renderMenu(true); });
  await expect(page.locator('#tabs [data-v="look"]')).toHaveCount(0);
  await page.evaluate(() => { setMTab('look'); renderMenu(true); });
  expect(await page.evaluate(() => MTAB)).toBe('book');

  // 2-c. 메뉴 > 이야기 (16비트 스토리북 일러스트 썸네일) & 억지 팝업 컷인(#v2CutCard) 완전 제거 검증
  await page.evaluate(() => { setMTab('story'); renderMenu(true); });
  await expect(page.locator('.v2salbum-hd')).toBeVisible();
  await expect(page.locator('.v2scard').first()).toBeVisible();
  const storyThumb = await page.locator('.v2scard .v2sth img').first().getAttribute('src');
  expect(storyThumb).toContain('v2-art/story/ch1_intro.jpg');
  await page.evaluate(() => {
    dialog([
      { who: 'hee', text: '오늘 날씨가 참 좋네!' },
      { who: 'bori', text: '멍멍! 언니 여기 봐!' }
    ], () => {});
  });
  await expect(page.locator('#v2CutCard')).toHaveCount(0);
  await page.evaluate(() => { dlgTap(); dlgTap(); dlgTap(); dlgTap(); });
  await expect(page.locator('#v2CutCard')).toHaveCount(0);

  // 실제 스토리 앨범 카드 클릭 → 컷신 재생 → 종료 시 이야기 탭 정상 복귀!
  await page.locator('.v2scard[data-v="1:0"]').click();
  await page.waitForFunction(() => G.state === 'cut', null, { timeout: 5000 });
  await expect(page.locator('#v2CinemaTop')).toBeVisible();
  await expect(page.locator('#v2CutCard')).toBeHidden();
  await page.evaluate(() => endCut());
  await page.waitForFunction(() => G.state === 'lobbyMenu' && MTAB === 'story' && !document.querySelector('#menu').hidden, null, { timeout: 5000 });

  // 3. 메뉴 > 전직 (job 탭): 5대 전직 모두 16비트 초상화만 표시(서 있는 모습 제거) 확인
  await page.evaluate(() => { setMTab('job'); renderMenu(true); });
  await expect(page.locator('.v2jprev')).toHaveCount(5);
  await expect(page.locator('.v2jprev img.v2js')).toHaveCount(0);
  const jobImgs = await page.locator('.v2jprev img.v2jp').evaluateAll(els => els.map(e => e.getAttribute('src')));
  expect(jobImgs.every(s => s && s.includes('v2-art/jobs/') && s.endsWith('/portrait.png'))).toBe(true);

  // 4. 필드 진입 → 좌상단 초상화 커리어우먼 통일 · 미니맵 · 원형 버튼 · 4방향 이동/공격 확인
  await page.evaluate(() => closeMenu());
  await enterZone(page, 0);
  const hudPortrait = await page.locator('#pfImg').getAttribute('src');
  expect(hudPortrait).toContain('v2-art/jobs/career/portrait.png');
  await expect(page.locator('#v2MinimapWrap')).toBeVisible();
  await expect(page.locator('#v2SubSlots')).toBeVisible();
  const atkSrc = await page.locator('#atkImg').getAttribute('src');
  expect(atkSrc).toContain('v2-art/ui/sword.png');

  // 5. 전직 변경(cheer) → 초상화 즉시 응원단장으로 변경 + 4방향 이동 · 4단 콤보 · 스킬/직업/피격/대시 다중 액션 검증
  const res = await page.evaluate(() => {
    G.pd.job = 'cheer';
    setHudImages();
    const out = [];
    for (const [fx, fy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
      G.P.fx = fx; G.P.fy = fy; G.P.dir = dirOf(fx, fy); G.P.moving = true; G.P.walkT += 0.2;
      renderGame();
      out.push(G.P.dir);
    }
    const combos = [];
    for (let i = 0; i < 4; i++) {
      G.P.atkCd = 0; G.P.castT = 0; G.time += 0.35;
      doAttack();
      combos.push(V2_ACT.combo);
      renderGame();
    }
    const atkAfter = G.P.atkAnim;
    G.P.mp = 999; G.P.cds = {}; G.time += 0.5;
    trySkill('smash');
    const smashMode = V2_ACT.mode;
    renderGame();
    G.P.cds = {}; G.time += 0.5;
    trySkill('nag');
    const nagMode = V2_ACT.mode;
    renderGame();
    G.P.cds = {}; G.time += 0.5;
    tryJob();
    const jobMode = V2_ACT.mode;
    renderGame();
    G.P.inv = 0; G.P.hp = 500; G.st.hp = 500; G.time += 0.5;
    hurtPlayer(20, { x: G.P.x + 10, y: G.P.y });
    const hurtMode = V2_ACT.mode;
    renderGame();
    G.time += 2.0; G.P.castT = 0;
    const preX = G.P.x, preY = G.P.y;
    const dashed = v2TriggerDash();
    const dashMoved = Math.hypot(G.P.x - preX, G.P.y - preY);
    renderGame();
    return {
      dirs: out, atkAfter, combos, smashMode, nagMode, jobMode, hurtMode,
      dashed, dashMoved, ghostCount: V2_ACT.ghosts.length,
      pf: document.querySelector('#pfImg').getAttribute('src')
    };
  });
  expect(res.dirs).toEqual(['up', 'right', 'left', 'down']);
  expect(res.atkAfter).toBeGreaterThan(0);
  expect(res.combos).toEqual([1, 2, 3, 4]);
  expect(res.smashMode).toBe('smash');
  expect(res.nagMode).toBe('nag');
  expect(res.jobMode).toBe('job_cheer');
  expect(res.hurtMode).toBe('hurt');
  expect(res.dashed).toBe(true);
  expect(res.dashMoved).toBeGreaterThan(10);
  expect(res.ghostCount).toBeGreaterThan(0);
  await expect(page.locator('#v2DashBtn')).toBeVisible();
  expect(res.pf).toContain('v2-art/jobs/cheer/portrait.png');

  // 6. V2 전용 코지 RPG BGM(5트랙) & 효과음(23종) · 음소거/복구 검증
  const audioRes = await page.evaluate(() => {
    audioInit();
    const sfxList = Object.keys(V2_SFX);
    for (const k of sfxList) sfx(k);
    const bgmList = ['story', 'field', 'home', 'boss', 'dark'];
    for (const b of bgmList) playBgm(b);
    setSound(false);
    const muted = SND.on;
    setSound(true);
    return {
      v2: !!SND.v2,
      hasReverb: !!V2_AUDIO.reverb,
      sfxCount: sfxList.length,
      songName: SND.songName,
      muted,
      restored: SND.on
    };
  });
  expect(audioRes.v2).toBe(true);
  expect(audioRes.hasReverb).toBe(true);
  expect(audioRes.sfxCount).toBeGreaterThanOrEqual(23);
  expect(audioRes.songName).toBe('dark');
  expect(audioRes.muted).toBe(false);
  expect(audioRes.restored).toBe(true);

  // 7. V2 코디 스튜디오: 로비 보리 돌보기 바(#v2PetBar) 완전 제거 · 좌측 퀵메뉴 '코디' 진입 · 전용 코디 의상 4종 · 보리 맞춤 의상 8종 · 폴라로이드 검증
  await page.evaluate(() => { G.state = 'title'; showTitle(); });
  await expect(page.locator('#v2PetBar')).toHaveCount(0);
  await expect(page.locator('#v2LobbyLeft [data-lq="studio"]')).toBeVisible();
  await expect(page.locator('#v2LobbyLeft [data-lq="studio"]')).not.toContainText('덕질');
  await page.locator('#v2LobbyLeft [data-lq="studio"]').click();
  await expect(page.locator('#v2StudioCv')).toBeVisible();
  await expect(page.locator('#v2StBond')).toHaveCount(0);
  await expect(page.locator('#menu')).not.toContainText('덕질');
  await page.locator('[data-v2st="outfit"][data-v="pajama"]').click();
  await page.locator('[data-v2st="aura"][data-v="sakura"]').click();
  await page.locator('[data-v2st="boriAcc"][data-v="duck"]').click();
  await page.locator('[data-v2st-tag="보리 ♥"]').click();
  const codiState = await page.evaluate(() => ({
    outfit: V2_DUCK.outfit,
    aura: V2_DUCK.aura,
    boriAcc: V2_DUCK.boriAcc,
    boriTag: V2_DUCK.boriTag,
    activeJob: v2ActiveJob(),
    heeRel: v2HeeRel('down_0', v2ActiveJob()),
    heePortrait: v2HeePortraitRel(v2ActiveJob()),
    boriCostume: v2BoriCostumeRel()
  }));
  expect(codiState).toEqual({
    outfit: 'pajama', aura: 'sakura', boriAcc: 'duck', boriTag: '보리 ♥',
    activeJob: 'pajama', heeRel: 'outfits/pajama/down_0.png',
    heePortrait: 'outfits/pajama/portrait.png', boriCostume: 'bori/acc_duck.png'
  });
  await page.locator('#v2SnapBtn').click();
  await expect(page.locator('#v2PhotoModal')).toBeVisible();
  await expect(page.locator('#v2PhotoImg')).toBeVisible();
  await page.locator('#v2PhotoModal [data-v2ph="close"]').first().click();
  await expect(page.locator('#v2PhotoModal')).toBeHidden();
  expect(errs).toEqual([]);
});

test('V2 배포본(dist/v2/index.html): 전역 누출 없이 정상 부팅 · 레거시 폰트 완전 제거 · V2 폰트 적용', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL_V2_PROD);
  await expect(page.locator('body.v2')).toBeVisible();
  await expect(page.locator('#title')).toBeVisible();
  const leaked = await page.evaluate(() => [typeof window.G, typeof window.pd]);
  expect(leaked).toEqual(['undefined', 'undefined']);
  const fonts = await page.evaluate(() => ({
    body: getComputedStyle(document.body).fontFamily,
    title: getComputedStyle(document.querySelector('#title .ttl h1')).fontFamily
  }));
  expect(fonts.body).toContain('V2Game');
  expect(fonts.body).not.toMatch(/Galmuri11|\bHB\b/);
  expect(fonts.title).toContain('V2Title');
  expect(errs).toEqual([]);
});

test('V1 메인페이지(dist/index.html): V2 페이스리프트 소개 모달 & /v2/ 이동 링크 동작', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const URL_V1_PROD = pathToFileURL(path.resolve('dist/index.html')).href;
  await page.goto(URL_V1_PROD);
  await expect(page.locator('#title')).toBeVisible();
  await expect(page.locator('#v1ToV2Btn')).toBeVisible();
  await page.locator('#v1ToV2Btn').click();
  await expect(page.locator('#v1V2Modal')).toBeVisible();
  await expect(page.locator('#v1V2Modal')).not.toContainText('메이플');
  await expect(page.locator('#v1V2GoLink')).toHaveAttribute('href', './v2/');
  await page.locator('#v1V2Modal button[data-v1v2="close"]').first().click();
  await expect(page.locator('#v1V2Modal')).toBeHidden();
  expect(errs).toEqual([]);
});

test('V2 직업 스킬(#bJob) 실제 전직 엄격 동기화 · 코디 오버라이드 분리 · 전직 변경 시 자동 리셋', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_V2, { lv: 60, job: 'fish', boriJoined: true });
  await page.evaluate(() => {
    V2_DUCK.outfit = 'cheer';
    v2SaveDuck();
  });
  await enterZone(page, 0);
  await page.evaluate(() => { updateHUD(); });

  // 외형은 응원단장 코디여도 실제 전직이 낚시왕이면 #bJob은 반드시 챔질 + fish 초상화!
  const hudJob = await page.evaluate(() => ({
    realJob: v2RealJob(G.pd),
    outfitJob: v2ActiveJob(G.pd),
    btnText: document.querySelector('#bJob small')?.textContent,
    btnImg: document.querySelector('#bJob img')?.getAttribute('src')
  }));
  expect(hudJob.realJob).toBe('fish');
  expect(hudJob.outfitJob).toBe('cheer');
  expect(hudJob.btnText).toBe('챔질');
  expect(hudJob.btnImg).toContain('jobs/fish/portrait.png');

  // 메뉴 히어로 바 & 장비창에도 실제 직업(낚시왕) + 🎀 코디 배지로 명확히 표시
  await page.evaluate(() => { openMenu('equip'); });
  const heroInfo = await page.evaluate(() => ({
    jtag: document.querySelector('#v2MenuHero .jtag')?.textContent,
    codi: document.querySelector('#v2MenuHero .v2mh-codi')?.textContent,
    eqJtag: document.querySelector('.v2eq-jtag .jtag')?.textContent
  }));
  expect(heroInfo.jtag).toBe('낚시왕');
  expect(heroInfo.codi).toContain('코디');
  expect(heroInfo.eqJtag).toBe('낚시왕');

  // 전직 변경(jobSet → cheer) 시 코디가 자동으로 auto 리셋되고 #bJob도 떼창으로 즉시 동기화!
  await page.evaluate(() => {
    jobSet(G.pd, 'cheer');
    closeMenu();
    updateHUD();
  });
  const afterSwitch = await page.evaluate(() => ({
    outfit: V2_DUCK.outfit,
    realJob: v2RealJob(G.pd),
    btnText: document.querySelector('#bJob small')?.textContent,
    btnImg: document.querySelector('#bJob img')?.getAttribute('src')
  }));
  expect(afterSwitch.outfit).toBe('auto');
  expect(afterSwitch.realJob).toBe('cheer');
  expect(afterSwitch.btnText).toBe('떼창');
  expect(afterSwitch.btnImg).toContain('jobs/cheer/portrait.png');
  expect(errs).toEqual([]);
});

test('V2 전 보스 16비트 스프라이트(불펜·웨딩케이크·타워·레이드) & 보스 UI(#dboss·#tower·#bossBar) 검증', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_V2, {
    lv: 90, cleared: 2, chClr: { 1: 1, 2: 1, 3: 1, 4: 1 }, job: 'fish', boriJoined: true
  });

  // 1) 주요 보스 16비트 V2 URL 매핑 검증 (구 도트 data:image 폴백 0개!)
  const urls = await page.evaluate(() => ({
    evmaster: raidBossURL('evmaster'),
    kingbream: raidBossURL('kingbream'),
    bullpen: raidBossURL('bullpen'),
    weddingcake: raidBossURL('weddingcake'),
    boss2: raidBossURL('boss2'),
    grouper: raidBossURL('grouper'),
    truck: raidBossURL('truck'),
    chickboss: raidBossURL('chickboss'),
    cheerleader: raidBossURL('cheerleader'),
    raincloud: raidBossURL('raincloud'),
    gladiator: raidBossURL('gladiator'),
    snooze: raidBossURL('snooze')
  }));
  expect(urls.evmaster).toContain('bosses/mascot.png');
  expect(urls.kingbream).toContain('bosses/kingbream.png');
  expect(urls.bullpen).toContain('bosses/bullpen.png');
  expect(urls.weddingcake).toContain('bosses/weddingcake.png');
  expect(urls.boss2).toContain('bosses/teacup.png');
  expect(urls.grouper).toContain('bosses/grouper.png');
  expect(urls.truck).toContain('bosses/truck.png');
  expect(urls.chickboss).toContain('bosses/chickbox.png');
  expect(urls.cheerleader).toContain('bosses/leader.png');
  expect(urls.raincloud).toContain('bosses/raincloud.png');
  expect(urls.gladiator).toContain('bosses/gladiator.png');
  expect(urls.snooze).toContain('bosses/clock.png');

  // 2) 로비 도전 시트 4개 보스 던전 아이콘 모두 V2 PNG
  await page.locator('#tPlay').click();
  const sheetImgs = await page.evaluate(() =>
    [...document.querySelectorAll('#tsheet .tdbimg')].map(i => i.getAttribute('src'))
  );
  // 12/14 Claude 수정(사용자 승인): v1 에 5번 던전(코골이 대마왕)이 생겨 줄이 5개 — V2 그림이 있는 앞 4개만 검사
  expect(sheetImgs.length).toBeGreaterThanOrEqual(4);
  for (const s of sheetImgs.slice(0, 4)) expect(s).toContain('v2-art/bosses/');

  // 3) 보스 던전 모달(#dboss) — 3번(불펜), 4번(웨딩케이크) 정상 렌더
  await page.evaluate(() => { G.pd = loadGame(); dbossInfo('ball'); });
  await expect(page.locator('#dboss')).toBeVisible();
  await expect(page.locator('#dboss .dbtop img')).toHaveAttribute('src', /bosses\/bullpen\.png/);
  await page.evaluate(() => { dbossInfo('wed'); });
  await expect(page.locator('#dboss .dbtop img')).toHaveAttribute('src', /bosses\/weddingcake\.png/);
  await page.evaluate(() => { $('#dboss').hidden = true; });

  // 4) 보스 타워(#tower) V2 UI 정상 렌더
  await page.evaluate(() => { towerOpen(); });
  await expect(page.locator('#tower')).toBeVisible();
  const twSrc = await page.locator('#tower .twboss img').getAttribute('src');
  expect(twSrc).toContain('v2-art/');
  await page.evaluate(() => { $('#tower').hidden = true; });

  // 5) 인게임 보스 체력바(#bossBar) — V2 보스 초상화 메달리온 + HP% 표시 검증
  await enterZone(page, 0);
  await page.evaluate(() => {
    const e = spawnEnemy('bullpen', G.P.x, G.P.y - 80);
    e.spawnT = 0;
    G.boss = e;
    updateHUD();
  });
  await expect(page.locator('#bossBar')).toBeVisible();
  await expect(page.locator('#v2BossThumb')).toHaveAttribute('src', /bosses\/bullpen\.png/);
  await expect(page.locator('#v2BossPct')).toHaveText('100%');
  expect(errs).toEqual([]);
});

test('V2 챕터·던전 7대 16비트 아레나 맵(이음새 0%) · 이야기 컷신 36개 무인 고해상도 배경 · 모바일 HUD 겹침 없음 검증', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_V2, { lv: 90, cleared: 2, chClr: { 1: 1, 2: 1, 3: 1, 4: 1 }, job: 'fish', boriJoined: true });

  const mapCheck = await page.evaluate(() => {
    const allowedScenes = new Set([
      'maps/park.jpg', 'maps/garden.jpg', 'maps/sea.jpg', 'maps/stadium.jpg',
      'maps/wedding.jpg', 'maps/alley.jpg', 'maps/europe.jpg', 'story/ch1_home.jpg'
    ]);
    const badScenes = Object.entries(V2_SCENE_CFG)
      .filter(([, v]) => !allowedScenes.has(v.img))
      .map(([k, v]) => `${k}:${v.img}`);
    const crops = ['maps/park.jpg', 'maps/garden.jpg', 'maps/sea.jpg', 'maps/stadium.jpg', 'maps/wedding.jpg', 'maps/alley.jpg', 'maps/europe.jpg']
      .map(rel => {
        const c = v2WorldMapCrop(rel, { W: 560, H: 760 }, { naturalWidth: 1280, naturalHeight: 720 });
        return { rel, valid: c.sy === 0 && c.sh === 720 && c.sw >= 520 && c.sw <= 1280 && c.sx >= 0 && c.sx + c.sw <= 1280 };
      });
    return {
      park: v2MapRelForWorld({ theme: 'plaza' }),
      garden: v2MapRelForWorld({ theme: 'pastel' }),
      sea: v2MapRelForWorld({ theme: 'pier' }),
      stadium: v2MapRelForWorld({ theme: 'field' }),
      wedding: v2MapRelForWorld({ theme: 'hall' }),
      studio: v2MapRelForWorld({ theme: 'studio' }),
      alley: v2MapRelForWorld({ theme: 'alley' }),
      europe: v2MapRelForWorld({ theme: 'rome' }),
      sceneCount: Object.keys(V2_SCENE_CFG).length,
      badScenes,
      allCropsValid: crops.every(x => x.valid),
      bullpenScene: V2_SCENE_CFG.prain?.img,
      wedScene: V2_SCENE_CFG.wwed?.img,
      homeScene: V2_SCENE_CFG.home?.img,
      romeScene: V2_SCENE_CFG.trome?.img,
      starsScene: V2_SCENE_CFG.stars?.img
    };
  });
  expect(mapCheck).toEqual({
    park: 'maps/park.jpg',
    garden: 'maps/garden.jpg',
    sea: 'maps/sea.jpg',
    stadium: 'maps/stadium.jpg',
    wedding: 'maps/wedding.jpg',
    studio: 'maps/wedding.jpg',
    alley: 'maps/alley.jpg',
    europe: 'maps/europe.jpg',
    sceneCount: 36,
    badScenes: [],
    allCropsValid: true,
    bullpenScene: 'maps/stadium.jpg',
    wedScene: 'maps/wedding.jpg',
    homeScene: 'story/ch1_home.jpg',
    romeScene: 'maps/europe.jpg',
    starsScene: 'maps/sea.jpg'
  });

  // 실제 컷신(야구장 · 웨딩홀 · 별빛 밤하늘) 실행 시 시네마 상단 바 장소 타이틀 표시 + 무오류 렌더
  await page.evaluate(() => {
    playCut([
      { scene: 'pstand', init(A) { A.hee = { x: -20, pose: 'idle', dir: 'right' }; A.bori = { x: 8, pose: 'sit', face: 1 }; }, dur: 5 },
      { scene: 'wwed', init(A) { A.hee = { x: -20, pose: 'idle', dir: 'right', wed: true }; A.mons = [{ type: 'weddingcake', x: 55, y: 0, t0: 0, sc: 2.2 }]; }, dur: 5 },
      { scene: 'stars', init(A) { A.hee = null; A.bori = null; }, dur: 5 }
    ], () => {});
    renderCut();
  });
  await expect(page.locator('#v2CinemaTop')).toBeVisible();
  await expect(page.locator('#v2CinemaTitle')).not.toBeEmpty();
  await page.evaluate(() => { endCut(); });

  // 모바일 뷰포트(390x844) 야구장 먹거리 존 진입 시 #boriHud와 #quest가 수직으로 겹치지 않음 검증
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    G.pd = loadGame(); calcStats(); startZone(9);
    if (G.state === 'cut') endCut();
    document.querySelector('#title').hidden = true;
    showHUD(true); updateHUD();
  });
  const hudRects = await page.evaluate(() => {
    const b = document.querySelector('#boriHud')?.getBoundingClientRect();
    const q = document.querySelector('#quest')?.getBoundingClientRect();
    return { bBottom: b ? b.bottom : 0, qTop: q ? q.top : 999 };
  });
  expect(hudRects.qTop).toBeGreaterThanOrEqual(hudRects.bBottom);

  // 모바일 로비(390x844): #v2PetBar 완전 제거 + 상단 재화바(#tbar)와 타이틀(.ttl) 및 좌측 퀵메뉴(#v2LobbyLeft)와 플레이카드(#tbtns) 비겹침 검증
  await page.evaluate(() => { G.state = 'title'; showTitle(); });
  await expect(page.locator('#v2PetBar')).toHaveCount(0);
  const lobbyRects = await page.evaluate(() => {
    const tbar = document.querySelector('#title #tbar')?.getBoundingClientRect();
    const ttl = document.querySelector('#title .ttl')?.getBoundingClientRect();
    const lrail = document.querySelector('#v2LobbyLeft')?.getBoundingClientRect();
    const tbtns = document.querySelector('#title #tbtns')?.getBoundingClientRect();
    return {
      tbarBottom: tbar ? tbar.bottom : 0,
      ttlTop: ttl ? ttl.top : 999,
      lrailBottom: lrail ? lrail.bottom : 0,
      tbtnsTop: tbtns ? tbtns.top : 999
    };
  });
  expect(lobbyRects.ttlTop).toBeGreaterThanOrEqual(lobbyRects.tbarBottom - 2);
  expect(lobbyRects.tbtnsTop).toBeGreaterThanOrEqual(lobbyRects.lrailBottom);
  expect(errs).toEqual([]);
});

test('V2 전직별 6종 전용 필살기(#bULT 동기화 · 4컷 애니메이션 컷인 · 스킬 탭 미리보기) 검증', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await withSave(page, URL_V2, {
    lv: 70, cleared: 2, chClr: { 1: 1, 2: 1, 3: 1, 4: 1 }, job: 'bride', boriJoined: true,
    skills: { smash: 3, nag: 3, flash: 3, menhera: 3 }
  });

  await enterZone(page, 0);

  // 1) 5대 전직별 #bULT 버튼 문구·아이콘 동기화 + drawUlt 무오류 렌더 검증
  const expected = [
    ['bride', '부케폭풍', 'jobs/bride/portrait.png'],
    ['cheer', '만루홈런', 'jobs/cheer/portrait.png'],
    ['fish', '해일챔질', 'jobs/fish/portrait.png'],
    ['career', '칼퇴승인', 'jobs/career/portrait.png'],
    ['dev', '긴급배포', 'jobs/dev/portrait.png']
  ];
  for (const [jobId, shortTxt, iconPart] of expected) {
    const info = await page.evaluate((j) => {
      jobSet(G.pd, j);
      G.P.mp = 999; G.P.cds = {};
      updateHUD();
      trySkill('menhera');
      if (G.ult) {
        G.ult.t = 0.72;
        drawUlt();
        G.ult.t = 1.15;
        drawUlt();
      }
      const res = {
        btnText: document.querySelector('#bULT small')?.textContent,
        btnImg: document.querySelector('#bULT img')?.getAttribute('src') || '',
        ultJob: G.ult?._v2Job || null
      };
      G.ult = null;
      return res;
    }, jobId);
    expect(info.btnText).toBe(shortTxt);
    expect(info.btnImg).toContain(iconPart);
    expect(info.ultJob).toBe(jobId);
  }

  // 2) 스킬 탭: 직업별 필살기 배지 + 🎬 컷인 미리보기 모달 동작 검증
  await page.evaluate(() => { jobSet(G.pd, 'cheer'); openMenu('skill'); });
  await expect(page.locator('.v2ult-badge')).toContainText('응원단장 필살기');
  await page.locator('.v2ult-prev-btn').click();
  await expect(page.locator('#v2UltPrevModal')).toBeVisible();
  await page.locator('#v2UltPrevModal .v2up-x').click();
  await expect(page.locator('#v2UltPrevModal')).toBeHidden();
  expect(errs).toEqual([]);
});

