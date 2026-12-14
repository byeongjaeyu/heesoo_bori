// ===================== 희수와 보리의 대모험 V2 런타임 =====================
// - 기존 src/ 및 Supabase DB(hb_saves / 랭킹 / 광장 / 경매장 / 던전) 100% 공유
// - 기본 희수 + 5대 전직(새신부·응원단장·낚시왕·커리어우먼·개발자) 4방향 애니메이션 + 통일 초상화
// - 보리(아담한 포메라니안 비율) 4방향 달리기/뒷모습 꼬리 흔들기/점프 먼지 구름
// - 메뉴(내 희수·전직·보리·랭킹·PvP·광장·동료·월드보스·공유카드) 전체 옛날 도트 완전 교체
// - image.png 기반 햇살 공원 타일·분수·게이트·튤립·가로등·미니맵·황금 베기 이펙트

const V2_BASE = (typeof location !== 'undefined' && location.protocol === 'file:')
  ? '../../public/v2-art/'
  : '/v2-art/';

const V2_IMGS = {};
const V2_WHITE = {};
const V2_JOBS = ['bride', 'cheer', 'fish', 'career', 'dev'];
const V2_HEE_FRAMES = ['down_0', 'down_1', 'down_2', 'up_0', 'up_1', 'up_2', 'right_0', 'right_1', 'right_2', 'atk_0', 'slash_0', 'jump_0', 'cast_0', 'hurt_0', 'win_0'];

function v2Url(rel) { return V2_BASE + rel; }
function v2Img(rel) {
  let im = V2_IMGS[rel];
  if (!im) {
    im = new Image();
    im.decoding = 'async';
    im.src = v2Url(rel);
    V2_IMGS[rel] = im;
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

// 프리로드 (부팅 즉시 로딩 → 깜빡임 없음)
const V2_PRELOAD = [
  'portraits/hee.png', 'portraits/bori.png', 'portraits/bori_shy.png', 'portraits/hus.png',
  'portraits/mom.png', 'portraits/papa.png', 'portraits/dad.png', 'portraits/bro.png',
  'portraits/kid.png', 'portraits/somi.png', 'portraits/cat.png', 'portraits/nurse.png',
  'npcs/mom.png', 'npcs/papa.png', 'npcs/dad.png', 'npcs/bro.png',
  ...V2_HEE_FRAMES.map(f => `heesu/${f}.png`),
  ...V2_JOBS.flatMap(j => [`jobs/${j}/portrait.png`, ...V2_HEE_FRAMES.map(f => `jobs/${j}/${f}.png`)]),
  'bori/run_0.png', 'bori/run_1.png', 'bori/run_2.png',
  'bori/down_0.png', 'bori/down_1.png', 'bori/down_2.png',
  'bori/up_0.png', 'bori/up_1.png', 'bori/up_2.png', 'bori/bark_0.png',
  'mons/slime_0.png', 'mons/slime_1.png',
  'mons/balloon_0.png', 'mons/balloon_1.png',
  'mons/balloonb_0.png', 'mons/balloonb_1.png',
  'mons/soldier_0.png', 'mons/soldier_1.png',
  'mons/bear_0.png', 'mons/bear_1.png',
  'mons/clown_0.png', 'mons/raccoon_0.png',
  'bosses/mascot.png', 'bosses/parade.png', 'bosses/raincloud.png', 'bosses/kingbream.png', 'bosses/hus.png',
  'bosses/bullpen.png', 'bosses/weddingcake.png', 'bosses/teacup.png', 'bosses/grouper.png',
  'props/fountain.png', 'props/gate.png', 'props/tree.png', 'props/lamp.png', 'props/bench.png', 'props/planter.png',
  'maps/park.jpg', 'maps/sea.jpg', 'maps/garden.jpg',
  'maps/stadium.jpg', 'maps/wedding.jpg', 'maps/alley.jpg', 'maps/europe.jpg',
  'story/ch1_home.jpg',
  'ults/bride_0.jpg', 'ults/bride_1.jpg', 'ults/bride_2.jpg', 'ults/bride_3.jpg',
  'ults/cheer_0.jpg', 'ults/cheer_1.jpg', 'ults/cheer_2.jpg', 'ults/cheer_3.jpg',
  'ui/sword.png', 'ui/paw.png', 'ui/dash.png', 'ui/churro.png', 'ui/coin.png', 'ui/magic.png', 'ui/hp_pot.png', 'ui/mp_pot.png', 'ui/crit_star.png',
  'ui/house.png', 'ui/bag.png', 'ui/swords.png', 'ui/auc.png', 'ui/chat.png', 'ui/gear.png', 'ui/chest.png', 'ui/stone.png',
  'ui/trophy.png', 'ui/tower.png', 'ui/pumpkin.png', 'ui/cal.png', 'ui/camera.png', 'ui/sound.png', 'ui/phone.png', 'ui/bubble.png'
];
for (const p of V2_PRELOAD) v2Img(p);

/** 실제 전직 직업 ID (코디 오버라이드 무시 · 직업 배지·스킬·스탯 표시에만 사용!) */
const V2_OUTFITS = ['pajama', 'sailor', 'hanbok', 'hoodie'];

function v2RealJob(pd) {
  const src = pd || (typeof G !== 'undefined' && G.state === 'title' && typeof TITLE_PD !== 'undefined' && TITLE_PD ? TITLE_PD : null)
    || (typeof G !== 'undefined' ? G.pd : null)
    || (typeof TITLE_PD !== 'undefined' ? TITLE_PD : null);
  const j = src && typeof jobOf === 'function' ? jobOf(src) : (src && src.job);
  return (j && V2_JOBS.includes(j)) ? j : '';
}

/** 현재 외형 표시용 ID (코디 의상이 지정돼 있으면 전용 코디 4종 또는 전직 의상으로 외형 스프라이트만 오버라이드) */
function v2ActiveJob(pd) {
  if (typeof V2_DUCK !== 'undefined' && V2_DUCK.outfit && V2_DUCK.outfit !== 'auto') {
    if (V2_DUCK.outfit === 'base') return '';
    if (V2_OUTFITS.includes(V2_DUCK.outfit) || V2_JOBS.includes(V2_DUCK.outfit)) return V2_DUCK.outfit;
    return '';
  }
  return v2RealJob(pd);
}

/** 전직 변경 시 코디 의상이 이전 직업에 고정돼 혼동되지 않도록 자동으로 새 전직 의상·스킬·필살기와 동기화 */
function jobSet(pd, id) {
  const got = __orig_jobSet(pd, id);
  if (got !== false) {
    if (typeof V2_DUCK !== 'undefined' && V2_DUCK.outfit && V2_DUCK.outfit !== 'auto') {
      V2_DUCK.outfit = 'auto';
      if (typeof v2SaveDuck === 'function') v2SaveDuck();
    }
    if (typeof V2_FIGHTER_CACHE === 'object') {
      for (const k in V2_FIGHTER_CACHE) delete V2_FIGHTER_CACHE[k];
    }
    if (typeof v2SyncJobSkillBtn === 'function') v2SyncJobSkillBtn(pd);
    if (typeof v2SyncUltBtn === 'function') v2SyncUltBtn(pd);
  }
  return got;
}

/** 장비(eq)만으로 직업을 추정 (PvP/동료 초상화용) */
function v2JobFromEq(eq) {
  if (!eq || typeof JOBS === 'undefined') return '';
  const vals = Object.values(eq).map(k => (typeof defOf === 'function' && k) ? defOf(k) : k);
  for (const j of V2_JOBS) {
    const sig = JOBS[j] && JOBS[j].sig;
    if (sig && vals.some(v => sig.includes(v))) return j;
  }
  return '';
}

function v2HeeRel(frame, job) {
  if (job && V2_OUTFITS.includes(job)) {
    const f = String(frame || 'down_0');
    const mapped = f.startsWith('up_') ? 'up_0'
      : f.startsWith('right_') ? 'right_0'
      : (f.startsWith('atk_') || f.startsWith('slash_') || f.startsWith('jump_') || f.startsWith('cast_') || f.startsWith('win_') || f.startsWith('hurt_')) ? 'atk_0'
      : 'down_0';
    return `outfits/${job}/${mapped}.png`;
  }
  return (job && V2_JOBS.includes(job)) ? `jobs/${job}/${frame}.png` : `heesu/${frame}.png`;
}
function v2HeePortraitRel(job) {
  if (job && V2_OUTFITS.includes(job)) return `outfits/${job}/portrait.png`;
  return (job && V2_JOBS.includes(job)) ? `jobs/${job}/portrait.png` : 'portraits/hee.png';
}

function v2WhiteOf(rel, im) {
  if (V2_WHITE[rel]) return V2_WHITE[rel];
  const c = mkCanvas(im.naturalWidth, im.naturalHeight);
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  return (V2_WHITE[rel] = c);
}

/** 16비트 고해상도 PNG를 월드 좌표 (발밑 x, y 기준)로 선명하고 자연스럽게 그리기 */
function v2DrawPng(rel, x, y, targetH, o) {
  const im = v2Img(rel);
  if (!im) return false;
  o = o || {};
  const src = o.white ? v2WhiteOf(rel, im) : im;
  const h = targetH, w = targetH * (im.naturalWidth / im.naturalHeight);
  ctx.save();
  if (o.alpha != null && o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  const sx = (o.flip ? -1 : 1) * (o.sx || 1);
  const sy = o.sy || 1;
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, -w / 2, -h, w, h);
  ctx.restore();
  return true;
}

// ---------- 1. 통일된 초상화 + 전 UI/메뉴/하단바/스킬/장비/보리 16비트 아이콘 전면 교체 ----------
function faceURL(who) {
  if (who === 'hee' || who === 'heePh') {
    if (typeof kidNow === 'function' && kidNow()) return v2Url('portraits/kid.png');
    return v2Url(v2HeePortraitRel(v2ActiveJob()));
  }
  if (who === 'bori' || who === 'bori2') return v2Url('portraits/bori.png');
  if (who === 'boriShy') return v2Url('portraits/bori_shy.png');
  if (who === 'hus') return v2Url('portraits/hus.png');
  if (who === 'mom') return v2Url('portraits/mom.png');
  if (who === 'papa') return v2Url('portraits/papa.png');
  if (who === 'dad') return v2Url('portraits/dad.png');
  if (who === 'bro') return v2Url('portraits/bro.png');
  if (who === 'kid') return v2Url('portraits/kid.png');
  if (who === 'somi') return v2Url('portraits/somi.png');
  if (who === 'cat') return v2Url('portraits/cat.png');
  if (who === 'nurse') return v2Url('portraits/nurse.png');
  if (who === 'master') return v2Url('bosses/mascot.png');
  if (who === 'kingbream') return v2Url('bosses/kingbream.png');
  if (who === 'bullpen') return v2Url('bosses/bullpen.png');
  if (who === 'cake' || who === 'weddingcake') return v2Url('bosses/weddingcake.png');
  if (who === 'grouper') return v2Url('bosses/grouper.png');
  if (who === 'teacup') return v2Url('bosses/teacup.png');
  if (who === 'gladiator') return v2Url('bosses/gladiator.png');
  if (who === 'clock' || who === 'snooze') return v2Url('bosses/clock.png');
  if (who === 'gphone' || who === 'gamelord') return v2Url('bosses/gphone.png');
  if (who === 'parrot') return v2Url('bosses/parrot.png');
  if (who === 'mon') return v2Url('mons/slime_0.png');
  return __orig_faceURL(who);
}

/** 광장·컷신 가족 NPC (엄마·아빠·목공소 아빠·동네 형) 16비트 전신 스프라이트 교체 */
const V2_NPC_SPR_CACHE = {};
function v2NpcSpr(rel, targetH, origFn) {
  const im = v2Img(rel);
  if (!im) return origFn();
  if (V2_NPC_SPR_CACHE[rel]) return V2_NPC_SPR_CACHE[rel];
  const c = mkCanvas(im.naturalWidth, im.naturalHeight);
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  const w = Math.round(targetH * im.naturalWidth / im.naturalHeight);
  return (V2_NPC_SPR_CACHE[rel] = { n: c, f: null, w: null, wf: null, W: w, H: targetH, R: 1 });
}
const momSpr = () => v2NpcSpr('npcs/mom.png', 34, __orig_momSpr);
const papaSpr = () => v2NpcSpr('npcs/papa.png', 35, __orig_papaSpr);
const dadSpr = () => v2NpcSpr('npcs/dad.png', 35, __orig_dadSpr);
const broSpr = v => v2NpcSpr('npcs/bro.png', 30, () => __orig_broSpr(v));

/** V2 16비트 나노바나나 UI · 네비게이션 · 스킬 · 음식 · 장비 아이콘 전체 매핑 */
const V2_ICON_MAP = {
  // 로비 하단바 · 상단바 · 시트 · 재화 · 시스템
  house: 'ui/house.png', bag: 'ui/bag.png', swords: 'ui/swords.png', auc: 'ui/auc.png',
  chat: 'ui/chat.png', gear: 'ui/gear.png', chest: 'ui/chest.png', gift: 'ui/chest.png', stone: 'ui/stone.png',
  coin: 'ui/coin.png', gcoin: 'ui/coin.png', trophy: 'ui/trophy.png', tower: 'ui/tower.png',
  pumpkin: 'ui/pumpkin.png', cal: 'ui/cal.png', camera: 'ui/camera.png', sound: 'ui/sound.png',
  phone: 'ui/phone.png', bubble: 'ui/bubble.png', jobbadge: 'ui/jobbadge.png',
  // 스킬 · 전투 · 보리
  fist: 'ui/fist.png', hand: 'ui/hand.png', bolt: 'ui/bolt.png', heart: 'ui/heart.png',
  bheart: 'ui/bheart.png', bheartDark: 'ui/bheartDark.png', alarm: 'ui/alarm.png',
  paw: 'ui/paw.png', dash: 'ui/dash.png', sword: 'ui/sword.png', magic: 'ui/magic.png',
  // 음식 전체
  gimbap: 'ui/gimbap.png', drink: 'ui/drink.png', persimmon: 'ui/persimmon.png',
  persimmong: 'ui/persimmon.png', gangjeong: 'ui/gangjeong.png', cake: 'ui/cake.png',
  watermelon: 'ui/watermelon.png', cornflakes: 'ui/cornflakes.png', popcorn: 'ui/popcorn.png',
  popcorng: 'ui/popcorn.png', eel: 'ui/eel.png', banhmi: 'ui/banhmi.png', jjukkumi: 'ui/jjukkumi.png',
  // 무기 · 장비 · 보리 소품
  churros: 'ui/churro.png', umbrella: 'ui/umbrella.png', handbag: 'ui/handbag.png',
  rod: 'ui/rod.png', net: 'ui/rod.png', lure: 'ui/rod.png',
  bat: 'ui/bat.png', cheerstick: 'ui/bat.png', lightstick: 'ui/bat.png', plank: 'ui/bat.png', selfie: 'ui/bat.png', pan: 'ui/sword.png',
  bouquet: 'ui/bouquet.png', idcard: 'ui/idcard.png', laptop: 'ui/laptop.png', knife: 'ui/sword.png',
  hat: 'ui/hat.png', veil: 'ui/hat.png', jacket: 'ui/jacket.png', dress: 'ui/jacket.png',
  shoes: 'ui/shoes.png', sandal: 'ui/shoes.png', boots: 'ui/shoes.png', fishshoe: 'ui/shoes.png',
  ringbox: 'ui/ringbox.png', cushion: 'ui/ringbox.png', glove: 'ui/fist.png',
  lens: 'ui/lens_clear.png', lens_clear: 'ui/lens_clear.png', lens_brown: 'ui/lens_brown.png',
  lens_grey: 'ui/lens_grey.png', lens_blue: 'ui/lens_blue.png', lens_violet: 'ui/lens_violet.png',
  lens_heart: 'ui/lens_heart.png', lens_aurora: 'ui/lens_aurora.png', ev_lens: 'ui/ev_lens.png', sb_lens: 'ui/sb_lens.png',
  wo_lens: 'ui/lens_blue.png', wc_lens: 'ui/lens_heart.png',
  tbone: 'ui/tbone.png', tdoll: 'ui/tbone.png', tmelon: 'ui/tbone.png',
  bknit: 'ui/bknit.png', bblanket: 'ui/bknit.png', bpad: 'ui/bknit.png'
};

function iconURL(key, rows, pal) {
  if (typeof key === 'string') {
    if (key.startsWith('jb_')) {
      const j = key.slice(3);
      if (V2_JOBS.includes(j)) return v2Url(`jobs/${j}/portrait.png`);
    }
    const base = key.replace(/^(i_|sk_|f_|px_|it_)/, '');
    if (V2_ICON_MAP[key]) return v2Url(V2_ICON_MAP[key]);
    if (V2_ICON_MAP[base]) return v2Url(V2_ICON_MAP[base]);
  }
  return __orig_iconURL(key, rows, pal);
}

const itemURL = id => {
  const it = typeof ITEMS !== 'undefined' && ITEMS[id];
  if (it) {
    const def = typeof defOf === 'function' ? defOf(id) : id;
    if (V2_ICON_MAP[def]) return v2Url(V2_ICON_MAP[def]);
    if (it.icon && V2_ICON_MAP[it.icon]) return v2Url(V2_ICON_MAP[it.icon]);
    const sl = it.slot;
    if (sl === 'hat') return v2Url('ui/hat.png');
    if (sl === 'armor') return v2Url('ui/jacket.png');
    if (sl === 'shoes') return v2Url('ui/shoes.png');
    if (sl === 'bag') return v2Url('ui/bag.png');
    if (sl === 'weapon') return v2Url('ui/sword.png');
    if (sl === 'ring') return v2Url('ui/ringbox.png');
    if (sl === 'lens') return v2Url('ui/lens_clear.png');
    if (sl === 'bcloth') return v2Url('ui/bknit.png');
    if (sl === 'btoy') return v2Url('ui/tbone.png');
  }
  return __orig_itemURL(id);
};

/** 메뉴 > 보리 탭 미리보기도 맞춤 16비트 코디 의상 착용 보리로! */
function boriPreviewURL() {
  const c = typeof v2BoriCostumeRel === 'function' ? v2BoriCostumeRel() : null;
  return v2Url(c || 'bori/down_0.png');
}

function pvpFaceURL(eq, hair) {
  const j = v2JobFromEq(eq);
  return v2Url(v2HeePortraitRel(j));
}

/** 메뉴 > 내 희수 · 랭킹 · 공유 카드용 16비트 전신 미리보기 (옛날 도트 완전 교체!) */
const V2_FIGHTER_CACHE = {};
function fighterURL(snap, scale) {
  snap = snap || {};
  const j = (snap.job && V2_JOBS.includes(snap.job))
    ? snap.job
    : (v2JobFromEq(snap.vis || snap.eq) || v2ActiveJob());
  const withBori = !!snap.bori;
  const hRel = v2HeeRel('down_0', j);
  const bRel = (typeof v2BoriCostumeRel === 'function' && v2BoriCostumeRel()) || 'bori/down_0.png';
  const hIm = v2Img(hRel), bIm = withBori ? v2Img(bRel) : null;
  // 아직 프리로드 전이면 직접 PNG URL 반환 (옛날 도트 절대 안 나오게!)
  if (!hIm || (withBori && !bIm)) return v2Url(hRel);
  const key = `${j}|${withBori ? 1 : 0}`;
  if (V2_FIGHTER_CACHE[key]) return V2_FIGHTER_CACHE[key];
  const cw = withBori ? 168 : 112, ch = 120;
  const c = mkCanvas(cw, ch), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  // 발밑 부드러운 그림자
  g.fillStyle = 'rgba(59,37,24,0.22)';
  g.beginPath(); g.ellipse(withBori ? 60 : 56, ch - 8, 26, 6, 0, 0, Math.PI * 2); g.fill();
  const hh = 104, hw = Math.round(hh * hIm.naturalWidth / hIm.naturalHeight);
  g.drawImage(hIm, Math.round((withBori ? 60 : 56) - hw / 2), ch - 8 - hh, hw, hh);
  if (withBori && bIm) {
    // 아담한 포메라니안 보리 (희수 키의 ~46% 비율!)
    g.fillStyle = 'rgba(59,37,24,0.22)';
    g.beginPath(); g.ellipse(122, ch - 8, 16, 4.5, 0, 0, Math.PI * 2); g.fill();
    const bh = 48, bw = Math.round(bh * bIm.naturalWidth / bIm.naturalHeight);
    g.drawImage(bIm, Math.round(122 - bw / 2), ch - 8 - bh, bw, bh);
  }
  try {
    return (V2_FIGHTER_CACHE[key] = c.toDataURL());
  } catch (e) {
    return v2Url(hRel);
  }
}

/** 월드보스 · 보스 던전 · 보스 타워 · 로비 도전 시트 보스 초상화 (전 보스 16비트 V2 이미지 적용!) */
const V2_BOSS_MAP = {
  // 보스 던전 1~4 (에버랜드 · 돌돔 · 야구장 불펜 · 7단 웨딩케이크)
  evmaster: 'bosses/mascot.png', mascot: 'bosses/mascot.png', ev_boss: 'bosses/mascot.png',
  kingbream: 'bosses/kingbream.png', sea_boss: 'bosses/kingbream.png',
  bullpen: 'bosses/bullpen.png', ball_boss: 'bosses/bullpen.png',
  weddingcake: 'bosses/weddingcake.png', cake: 'bosses/weddingcake.png', wed_boss: 'bosses/weddingcake.png',
  // 1장 & 보스 타워 1~4층
  boss1: 'mons/balloon_0.png', balloon: 'mons/balloon_0.png',
  boss2: 'bosses/teacup.png', teacup: 'bosses/teacup.png',
  boss3: 'mons/bear_0.png', bear: 'mons/bear_0.png',
  boss4: 'bosses/mascot.png', clown: 'bosses/mascot.png',
  parade: 'bosses/parade.png',
  // 2장 & 보스 타워 5~8층
  truck: 'bosses/truck.png',
  breamking: 'bosses/bream.png', bream: 'bosses/bream.png',
  bassgen: 'bosses/kingbream.png', bass: 'bosses/kingbream.png',
  grouper: 'bosses/grouper.png',
  // 3장 & 보스 타워 9~12층
  cutking: 'bosses/cutking.png', cutter: 'bosses/cutking.png',
  chickboss: 'bosses/chickbox.png', chickbox: 'bosses/chickbox.png',
  cheerleader: 'bosses/leader.png', leader: 'bosses/leader.png',
  raincloud: 'bosses/raincloud.png', cloud: 'bosses/raincloud.png',
  // 4장 (웨딩 준비)
  feeking: 'bosses/gphone.png', addon: 'bosses/gphone.png',
  parrot: 'bosses/parrot.png',
  tuxboss: 'bosses/tux.png', tux: 'bosses/tux.png',
  gamelord: 'bosses/gphone.png', gphone: 'bosses/gphone.png',
  // 5장 (어린 시절 꿈)
  tagger: 'bosses/tux.png', shadowkid: 'bosses/tux.png',
  fishdream: 'bosses/ghostfish.png', ghostfish: 'bosses/ghostfish.png',
  bigbro: 'npcs/bro.png',
  snooze: 'bosses/clock.png', clock: 'bosses/clock.png',
  // 6장 (유럽 신혼여행)
  overweight: 'bosses/carrier.png', carrier: 'bosses/carrier.png',
  thamescod: 'bosses/bream.png', cod: 'bosses/bream.png',
  badshot: 'bosses/gphone.png', photo: 'bosses/gphone.png',
  stairboss: 'bosses/carrier.png', stairs: 'bosses/carrier.png',
  gladiator: 'bosses/gladiator.png'
};
const raidBossURL = boss => {
  const sprKey = (typeof MONS !== 'undefined' && MONS[boss] && MONS[boss].spr) || boss;
  const rel = V2_BOSS_MAP[boss] || V2_BOSS_MAP[sprKey];
  if (rel) return v2Url(rel);
  return __orig_raidBossURL(boss);
};

// ---------- 2. 희수 4방향 걷기·뒤돌기·다중 액션 모션(slash/jump/cast/hurt/atk × 전직 5종!) ----------
const V2_WALK_SEQ = [1, 0, 2, 0];
let V2_HEE_DUST = 0;

/** V2 플레이어 렌더러: 잔상 트레일 + 4단 콤보·스킬·전직·피격·대시 모션 통합 렌더링 */
function drawPlayer() {
  const P = G.P;
  if (typeof v2DrawGhosts === 'function') v2DrawGhosts();
  shadow(P.x, P.y, 14);
  if (G.pd && G.state !== 'dead') enhAura(P.x, P.y, topEnh(G.pd), G.time);
  // 커리어우먼 야근 모드 버프 중 이동 시 고속 잔상 자동 생성
  if (P.moving && P.buffs && P.buffs.overtime && typeof v2PushGhost === 'function' && (G.time - V2_ACT.lastGhostT > 0.11)) {
    V2_ACT.lastGhostT = G.time;
    const j = v2ActiveJob();
    const flip = P.dir === 'left';
    const frRel = P.dir === 'up' ? 'up_1' : (P.dir === 'down' ? 'down_1' : 'right_1');
    v2PushGhost(v2HeeRel(frRel, j), P.x, P.y, 34, flip, 0);
  }
  const phone = isOnPhone() || G.state === 'menu';
  const pose = P.atkAnim > 0 ? 'atk' : (P.moving ? 'walk' : (phone ? 'phone' : 'idle'));
  const blink = P.inv > 0 && P.flash <= 0 && Math.floor(G.time * 20) % 2 === 0;
  if (G.state === 'dead') {
    ctx.save();
    ctx.translate(Math.round(P.x), Math.round(P.y - 4));
    ctx.rotate(-Math.PI / 2);
    drawHeeAt(0, 10, 'hurt', 'down', 0, {});
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const a = G.time * 3 + i * 2.1;
      drawSpr(ispr('heart'), P.x + Math.cos(a) * 9, P.y - 10 + Math.sin(a) * 3);
    }
    return;
  }
  drawHeeAt(P.x, P.y, pose, P.dir, phone ? G.time : P.walkT, { white: P.flash > 0, alpha: blink ? 0.45 : 1 });
  if (P.shield > 0) {
    ctx.globalAlpha = 0.45 + 0.2 * Math.sin(G.time * 5);
    pRingE(P.x, P.y - 10, 12, 14, '#ffd1e6');
    pRingE(P.x, P.y - 10, 11, 13, '#ffffff');
    ctx.globalAlpha = 1;
  }
  if (P.taste > 0 && G.state === 'play') {
    const full = P.taste >= 100;
    fr(P.x - 9, P.y + 3, 18, 3, '#3b2518');
    fr(P.x - 8, P.y + 4, Math.round(16 * P.taste / 100), 1, full ? (Math.floor(G.time * 8) % 2 ? '#ffd84a' : '#ffffff') : '#7ec8ff');
  }
  if (G.ult && G.ult.t < 1.2) {
    for (let i = 0; i < 6; i++) {
      const a = G.time * 4 + i * 1.05;
      fr(P.x + Math.cos(a) * 11, P.y - 10 + Math.sin(a) * 6, 2, 2, i % 2 ? '#ff7ab8' : '#b45cff');
    }
  }
}

function drawHeeAt(x, y, pose, dir, t, o) {
  o = o || {};
  const isKid = o.kid != null ? o.kid : (typeof kidNow === 'function' && kidNow());
  if (isKid) return __orig_drawHeeAt(x, y, pose, dir, t, o);

  const job = o.job !== undefined ? o.job : v2ActiveJob();
  const d = dir || 'down';
  const isPlayer = G.state === 'play' && G.P && o.job === undefined && Math.abs(x - G.P.x) < 3 && Math.abs(y - G.P.y) < 3;

  // 1) 플레이어 본인 전용 다중 액션 상태 머신(4단 콤보·스킬·전직·대시·피격·궁극기!) 최우선 적용
  if (isPlayer && typeof v2ResolvePlayerMotion === 'function') {
    const act = v2ResolvePlayerMotion(G.P, G.time || 0, job);
    if (act) {
      const rel = v2HeeRel(act.frame, job);
      if (v2DrawPng(rel, x + act.lx, y + act.ly - act.jumpZ, act.h || 37, {
        flip: act.flip, white: o.white, alpha: o.alpha, rot: act.rot || 0, sx: act.sx || 1, sy: act.sy || 1
      })) {
        if (typeof v2DrawHeeAuraOn === 'function') {
          v2DrawHeeAuraOn(ctx, x + act.lx, y + act.ly - act.jumpZ, act.h || 37, G.time || 0);
        }
        return;
      }
    }
  }

  const attacking = pose === 'atk' || pose === 'slash' || pose === 'jump' || pose === 'cast' || (isPlayer && G.P.atkAnim > 0);
  let frame = 'down_0';
  let flip = false;
  let bob = 0;
  let lx = 0, ly = 0;
  let sx = 1, sy = 1;
  let rot = 0;

  if (pose === 'hurt') {
    frame = 'hurt_0';
    flip = d === 'left';
  } else if (pose === 'slash') {
    frame = 'slash_0';
    flip = d === 'left';
    bob = -1.5;
  } else if (pose === 'jump') {
    frame = 'jump_0';
    flip = d === 'left';
    bob = -5;
  } else if (pose === 'cast') {
    frame = 'cast_0';
    flip = d === 'left';
  } else if (attacking) {
    frame = (Math.floor((t || 0) * 3) % 2) ? 'slash_0' : 'atk_0';
    const fx = isPlayer ? (G.P.fx || 0) : (d === 'left' ? -1 : d === 'right' ? 1 : 0);
    const fy = isPlayer ? (G.P.fy || 0) : (d === 'up' ? -1 : d === 'down' ? 1 : 0);
    flip = d === 'left' || fx < -0.15;
    const p = isPlayer ? (1 - clamp(G.P.atkAnim / 0.28, 0, 1)) : 0.4;
    const lunge = Math.sin(p * Math.PI);
    lx = fx * lunge * 5.2;
    ly = fy * lunge * 3.2;
    bob = -lunge * 2.0;
    sx = 1 + lunge * 0.08;
    sy = 1 - lunge * 0.05;
  } else if (pose === 'walk') {
    const fi = Math.floor((t || 0) * 8.5) % 4;
    const f = V2_WALK_SEQ[fi];
    bob = (fi % 2) ? -1.5 : 0;
    if (d === 'up') frame = `up_${f}`;
    else if (d === 'right') frame = `right_${f}`;
    else if (d === 'left') { frame = `right_${f}`; flip = true; }
    else frame = `down_${f}`;
    if (isPlayer && G.time > V2_HEE_DUST) {
      V2_HEE_DUST = G.time + 0.2;
      G.parts.push({ x: x + (flip ? 5 : -5), y: y - 1, vx: (flip ? 14 : -14), vy: -8, life: 0.28, max: 0.28, col: '#f4e8d2', sz: 2.5, grav: -10 });
    }
  } else if (pose === 'phone' && G.state !== 'play') {
    frame = Math.floor((t || 0) * 1.1) % 5 === 0 ? 'win_0' : 'down_0';
    sy = 1 + Math.sin((t || 0) * 3.2) * 0.02;
  } else {
    if (d === 'up') frame = 'up_0';
    else if (d === 'right') frame = 'right_0';
    else if (d === 'left') { frame = 'right_0'; flip = true; }
    else frame = 'down_0';
    sy = 1 + Math.sin((G.time || 0) * 3.5) * 0.02;
  }

  const rel = v2HeeRel(frame, job);
  const h = attacking ? 37 : 34;
  if (!v2DrawPng(rel, x + lx, y + ly + bob, h, { flip, white: o.white, alpha: o.alpha, rot, sx, sy })) {
    return __orig_drawHeeAt(x, y, pose, dir, t, o);
  }
  if (o.job === undefined && typeof v2DrawHeeAuraOn === 'function') {
    v2DrawHeeAuraOn(ctx, x + lx, y + ly + bob, h, G.time || 0);
  }
}

/** PvP 상대 · 동료(Buddy) · 광장 다른 유저도 16비트 4방향 애니메이션 + 전직 스프라이트로! */
function drawRival(e) {
  const snap = e.snap || {};
  const job = (snap.job && V2_JOBS.includes(snap.job)) ? snap.job : v2JobFromEq(snap.vis || snap.eq);
  const d = dirOf(Math.cos(e.ang || 0), Math.sin(e.ang || 0));
  const pose = (e.mv > 8 && !e.cast) ? 'walk' : (e.atkAnim > 0 ? 'atk' : 'idle');
  shadow(e.x, e.y, 13);
  if (snap && !e.dead) enhAura(e.x, e.y, Math.max(snap.enh || 0, snap.tenh || 0), e.t || G.time);
  if (e.spawnT > 0) {
    const p = 1 - e.spawnT / 1.3;
    drawHeeAt(e.x, e.y - (1 - p) * 30, 'idle', d, e.t || G.time, { job, alpha: p, white: Math.floor(G.time * 12) % 2 === 0 });
    return;
  }
  drawHeeAt(e.x, e.y, pose, d, e.t || G.time, { job, white: e.flash > 0 || e.dead, alpha: e.dead ? e.deadT / 0.25 : 1 });
  if (e.stun > 0 && !e.dead) {
    for (let i = 0; i < 3; i++) { const a = G.time * 6 + i * 2.1; fr(e.x + Math.cos(a) * 6, e.y - 28 + Math.sin(a) * 2, 2, 2, '#ffd84a'); }
  }
}

// ---------- 3. 아담하고 귀여운 포메라니안 보리 (희수 키의 ~48%, 4방향 달리기·뒷모습·먼지 구름) ----------
let V2_BORI_PREV = { x: 0, y: 0, dir: 'right', dustT: 0 };

function drawBoriAt(x, y, pose, face, t, o) {
  o = o || {};
  const j = o.jump || 0;
  let dir = face < 0 ? 'left' : 'right';

  if (pose === 'run' && G.bori && Math.abs(x - G.bori.x) < 2) {
    const dx = x - V2_BORI_PREV.x, dy = y - V2_BORI_PREV.y;
    if (Math.hypot(dx, dy) > 0.25) {
      if (Math.abs(dy) > Math.abs(dx) * 1.15) dir = dy < 0 ? 'up' : 'down';
      else dir = dx < 0 ? 'left' : 'right';
      V2_BORI_PREV.dir = dir;
    } else {
      dir = V2_BORI_PREV.dir;
    }
    V2_BORI_PREV.x = x; V2_BORI_PREV.y = y;

    if (G.state === 'play' && G.time > V2_BORI_PREV.dustT) {
      V2_BORI_PREV.dustT = G.time + 0.14;
      const ox = dir === 'left' ? 7 : dir === 'right' ? -7 : 0;
      const oy = dir === 'up' ? 2 : dir === 'down' ? -2 : 0;
      G.parts.push({ x: x + ox, y: y - 1 + oy, vx: ox * 1.9, vy: -9, life: 0.34, max: 0.34, col: '#fff7e8', sz: 3, grav: -6 });
      G.parts.push({ x: x + ox * 0.5, y: y - 3 + oy, vx: ox * 1.1, vy: -6, life: 0.26, max: 0.26, col: '#e7d8be', sz: 2.5, grav: -4 });
    }
  }

  let rel = 'bori/down_0.png';
  let flip = false;
  let bob = 0;
  let rot = 0;
  let sx = 1, sy = 1;
  const costumeRel = typeof v2BoriCostumeRel === 'function' ? v2BoriCostumeRel() : null;

  if (costumeRel) {
    rel = costumeRel;
    flip = (pose === 'run' && (dir === 'left' || dir === 'right')) ? (dir === 'left') : (face < 0);
    if (j > 1) {
      sx = 0.94; sy = 1.08;
    } else if (pose === 'run') {
      const cyc = (t || 0) * 11;
      bob = -Math.abs(Math.sin(cyc)) * 2.4;
      rot = Math.sin(cyc) * 0.08 * (flip ? -1 : 1);
      sx = 1 + Math.abs(Math.sin(cyc)) * 0.06;
      sy = 1 - Math.abs(Math.sin(cyc)) * 0.05;
    } else if (o.pant) {
      bob = Math.sin((t || 0) * 4.5) * 0.6;
    }
  } else if (j > 1) {
    rel = 'bori/bark_0.png';
    flip = face < 0;
  } else if (pose === 'run') {
    const f = Math.floor((t || 0) * 11) % 3;
    bob = f === 1 ? -1.8 : 0;
    if (dir === 'up') rel = `bori/up_${f}.png`;
    else if (dir === 'down') rel = f === 1 ? 'bori/down_2.png' : 'bori/down_1.png';
    else { rel = `bori/run_${f}.png`; flip = dir === 'left'; }
  } else {
    rel = (o.pant && Math.floor((t || 0) * 3.5) % 2) ? 'bori/down_1.png' : 'bori/down_0.png';
  }

  const targetH = costumeRel ? 18 : 16.5;
  if (!v2DrawPng(rel, x, y - j + bob, targetH, { flip, alpha: o.alpha, rot, sx, sy })) {
    return __orig_drawBoriAt(x, y, pose, face, t, o);
  }
  if (G.state === 'play' && G.bori && G.bori.zoom && Math.abs(x - G.bori.x) < 2 && typeof v2PushGhost === 'function' && (G.time - V2_ACT.lastBoriGhostT > 0.055)) {
    V2_ACT.lastBoriGhostT = G.time;
    v2PushGhost(rel, x, y - j + bob, targetH, flip, rot);
  }
  if (typeof v2DrawBoriAccOn === 'function') {
    v2DrawBoriAccOn(ctx, x, y - j + bob, targetH, flip, G.time || 0, V2_DUCK.boriAcc, V2_DUCK.boriTag, true);
  }
}

// ---------- 4. 16비트 애니메이션 몬스터 & 전 보스(던전 1~4 · 타워 · 레이드 · 1~6장) ----------
const V2_MON_ANIM = {
  slime:   { frames: ['mons/slime_0.png', 'mons/slime_1.png'], h: 23, fps: 4.2, float: 2.2 },
  balloon: { framesA: ['mons/balloon_0.png', 'mons/balloon_1.png'], framesB: ['mons/balloonb_0.png', 'mons/balloonb_1.png'], h: 28, fps: 3.4, float: 3.2 },
  soldier: { frames: ['mons/soldier_0.png', 'mons/soldier_1.png'], h: 31, fps: 6.5, float: 0 },
  bear:    { frames: ['mons/bear_0.png', 'mons/bear_1.png'], h: 30, fps: 5.5, float: 0 },
  clown:   { frames: ['mons/clown_0.png'], h: 30, fps: 4.5, float: 1.5 },
  raccoon: { frames: ['mons/raccoon_0.png'], h: 27, fps: 6, float: 1.2 },
  mascot:  { frames: ['bosses/mascot.png'], h: 58, fps: 3, float: 0, boss: 1 },
  parade:  { frames: ['bosses/parade.png'], h: 60, fps: 3, float: 0, boss: 1 },
  raincloud: { frames: ['bosses/raincloud.png'], h: 54, fps: 3, float: 3, boss: 1 },
  cloud:   { frames: ['bosses/raincloud.png'], h: 54, fps: 3, float: 3, boss: 1 },
  kingbream: { frames: ['bosses/kingbream.png'], h: 58, fps: 3, float: 2.2, boss: 1 },
  bullpen: { frames: ['bosses/bullpen.png'], h: 60, fps: 3.6, float: 1.5, boss: 1 },
  weddingcake: { frames: ['bosses/weddingcake.png'], h: 64, fps: 3.2, float: 0, boss: 1 },
  teacup:  { frames: ['bosses/teacup.png'], h: 52, fps: 4, float: 1.5, boss: 1 },
  grouper: { frames: ['bosses/grouper.png'], h: 58, fps: 3.2, float: 2.5, boss: 1 },
  truck:   { frames: ['bosses/truck.png'], h: 56, fps: 4.5, float: 0, boss: 1 },
  leader:  { frames: ['bosses/leader.png'], h: 56, fps: 3.8, float: 0, boss: 1 },
  gphone:  { frames: ['bosses/gphone.png'], h: 60, fps: 3.5, float: 3.2, boss: 1 },
  parrot:  { frames: ['bosses/parrot.png'], h: 56, fps: 4.2, float: 3.5, boss: 1 },
  tux:     { frames: ['bosses/tux.png'], h: 56, fps: 3.5, float: 2.6, boss: 1 },
  clock:   { frames: ['bosses/clock.png'], h: 58, fps: 5, float: 1.2, boss: 1 },
  gladiator: { frames: ['bosses/gladiator.png'], h: 58, fps: 3.6, float: 0, boss: 1 },
  ghostfish: { frames: ['bosses/ghostfish.png'], h: 54, fps: 3.4, float: 3.4, boss: 1 }
};

/** 보스 전용 매핑 (일반 몹과 같은 spr을 쓰는 중간 보스도 보스 체격·전용 16비트 아트로 렌더링!) */
const V2_BOSS_ANIM = {
  boss1: { frames: ['mons/balloon_0.png', 'mons/balloon_1.png'], h: 54, fps: 3.4, float: 3.5, boss: 1 },
  boss2: { frames: ['bosses/teacup.png'], h: 52, fps: 4, float: 1.5, boss: 1 },
  boss3: { frames: ['mons/bear_0.png', 'mons/bear_1.png'], h: 56, fps: 4.5, float: 0, boss: 1 },
  boss4: { frames: ['bosses/mascot.png'], h: 58, fps: 3, float: 0, boss: 1 },
  breamking: { frames: ['bosses/bream.png'], h: 56, fps: 3.4, float: 2.2, boss: 1 },
  bream: { frames: ['bosses/bream.png'], h: 56, fps: 3.4, float: 2.2, boss: 1 },
  bassgen: { frames: ['bosses/kingbream.png'], h: 56, fps: 3.2, float: 2.2, boss: 1 },
  bass: { frames: ['bosses/kingbream.png'], h: 56, fps: 3.2, float: 2.2, boss: 1 },
  cutking: { frames: ['bosses/cutking.png'], h: 56, fps: 3.6, float: 0, boss: 1 },
  cutter: { frames: ['bosses/cutking.png'], h: 56, fps: 3.6, float: 0, boss: 1 },
  chickboss: { frames: ['bosses/chickbox.png'], h: 58, fps: 3.8, float: 1.2, boss: 1 },
  chickbox: { frames: ['bosses/chickbox.png'], h: 58, fps: 3.8, float: 1.2, boss: 1 },
  cheerleader: { frames: ['bosses/leader.png'], h: 56, fps: 3.8, float: 0, boss: 1 },
  feeking: { frames: ['bosses/gphone.png'], h: 56, fps: 3.5, float: 2.8, boss: 1 },
  addon: { frames: ['bosses/gphone.png'], h: 56, fps: 3.5, float: 2.8, boss: 1 },
  tagger: { frames: ['bosses/tux.png'], h: 56, fps: 3.5, float: 2.2, boss: 1 },
  shadowkid: { frames: ['bosses/tux.png'], h: 56, fps: 3.5, float: 2.2, boss: 1 },
  bigbro: { frames: ['npcs/bro.png'], h: 54, fps: 3.5, float: 0, boss: 1 },
  overweight: { frames: ['bosses/carrier.png'], h: 56, fps: 3.5, float: 0, boss: 1 },
  carrier: { frames: ['bosses/carrier.png'], h: 56, fps: 3.5, float: 0, boss: 1 },
  thamescod: { frames: ['bosses/bream.png'], h: 54, fps: 3.4, float: 2.5, boss: 1 },
  cod: { frames: ['bosses/bream.png'], h: 54, fps: 3.4, float: 2.5, boss: 1 },
  badshot: { frames: ['bosses/gphone.png'], h: 56, fps: 3.5, float: 2.5, boss: 1 },
  photo: { frames: ['bosses/gphone.png'], h: 56, fps: 3.5, float: 2.5, boss: 1 },
  stairboss: { frames: ['bosses/carrier.png'], h: 56, fps: 3.2, float: 0, boss: 1 },
  stairs: { frames: ['bosses/carrier.png'], h: 56, fps: 3.2, float: 0, boss: 1 }
};

function drawEnemy(e) {
  if (e.rival) return drawRival(e);
  const sprKey = e.m && e.m.spr;
  const eid = (typeof e.id === 'string' && e.id) ? e.id : '';
  const spec = (e.boss && (V2_BOSS_ANIM[eid] || V2_BOSS_ANIM[sprKey])) || V2_MON_ANIM[sprKey];
  if (!spec) return __orig_drawEnemy(e);

  const hy = Math.round(e.hopY || 0);
  const fl = spec.float ? Math.sin(G.time * spec.fps + (e.x * 0.13)) * spec.float : 0;
  shadow(e.x, e.y, Math.max(11, (spec.boss ? 28 : 13)));

  let frames = spec.frames;
  if (spec.framesA) {
    if (e._v2v == null) e._v2v = Math.random() < 0.5 ? 0 : 1;
    frames = e._v2v ? spec.framesB : spec.framesA;
  }
  const fi = Math.floor((G.time + (e.t || 0)) * spec.fps) % frames.length;
  const rel = frames[fi];

  let alpha = e.dead ? Math.max(0, e.deadT / 0.25) : (e.ghost != null ? e.ghost : 1);
  let yOff = -hy - fl;
  let white = e.flash > 0 || e.dead;
  if (e.spawnT > 0 && !e.boss) { alpha *= (1 - e.spawnT / 0.45); white = true; }
  if (e.spawnT > 0 && e.boss) { const p = 1 - e.spawnT / 1.3; alpha *= p; yOff -= (1 - p) * 40; white = Math.floor(G.time * 12) % 2 === 0; }
  if (e.dead) yOff += (1 - e.deadT / 0.25) * 4;

  const h = spec.boss ? spec.h : spec.h * (e.elite ? 1.2 : 1);
  const sy = frames.length === 1 ? (1 + Math.sin(G.time * 6 + e.x) * 0.04) : 1;
  if (e.elite && !e.dead) {
    ctx.globalAlpha = 0.45 + 0.25 * Math.sin(G.time * 6);
    pEll(ctx, Math.round(e.x), Math.round(e.y), Math.round(h * 0.35), 4, '#ffd84a');
    ctx.globalAlpha = 1;
  }
  if (!v2DrawPng(rel, e.x, e.y + yOff, h, { flip: e.face < 0, white, alpha, sy })) {
    return __orig_drawEnemy(e);
  }
  if (!e.boss && !e.dead && e.hp < e.maxHp) {
    const w = 18, bx = Math.round(e.x - w / 2), by = Math.round(e.y + yOff - h - 4);
    fr(bx - 1, by - 1, w + 2, 4, '#3b2518');
    fr(bx, by, w, 2, '#5a2030');
    fr(bx, by, Math.max(1, Math.round(w * e.hp / e.maxHp)), 2, '#ef4a58');
  }
  if (e.bug > 0 && !e.dead) {
    const by = Math.round(e.y + yOff - h - 9);
    for (let i = 0; i < e.bug; i++) { const bx = Math.round(e.x - 6 + i * 3); fr(bx - 1, by - 1, 3, 3, '#3b2518'); fr(bx, by, 1, 1, '#6fe0a0'); }
  }
  if (e.stun > 0 && !e.dead) {
    for (let i = 0; i < 3; i++) { const a = G.time * 6 + i * 2.1; fr(e.x + Math.cos(a) * 7, e.y + yOff - h - 2 + Math.sin(a) * 2, 2, 2, '#ffd84a'); }
  }
}

// ---------- 5. 반짝이는 16비트 황금 코인 드롭 + 황금 베기 궤적 + CRIT 별 ----------
function drawDrop(d) {
  if (d.kind === 'gold') {
    const bob = d.z > 0 ? d.z : Math.sin(d.t * 4.5 + d.x) * 1.4 + 1.4;
    shadow(d.x, d.y, 7);
    const sx = 0.72 + Math.abs(Math.cos(G.time * 5 + d.x)) * 0.28;
    if (v2DrawPng('ui/coin.png', d.x, d.y - bob, 11, { sx })) return;
  }
  return __orig_drawDrop(d);
}

function drawFx(f) {
  if (f.k === 'icon' && f.icon === 'phonePop') return;
  if (typeof v2DrawActionFx === 'function' && v2DrawActionFx(f)) return;
  if (f.k === 'swing') {
    const p = f.t / f.dur, O = f.ent || G.P;
    const e = 1 - Math.pow(1 - p, 2);
    const combo = f.v2Combo || 1;
    const pal = f.v2Pal || (typeof v2WeaponPalette === 'function' ? v2WeaponPalette(f.wpn) : { outer: '#ff8c14', mid: '#ffe04e', core: '#fffdf0', spark: '#ffd84a' });
    const arc = Math.max(1.85, (f.arc || 2.1) * (combo >= 3 ? 1.22 : 1.0));
    const aStart = f.side ? f.a - arc * 0.58 : f.a + arc * 0.58;
    const aCur = f.side ? aStart + arc * 1.18 * e : aStart - arc * 1.18 * e;
    const r = Math.max(17, (f.reach || 22) * (combo === 4 ? 1.16 : combo === 3 ? 1.06 : 0.96));
    const ox = O.x, oy = O.y - 13;
    ctx.save();
    ctx.lineCap = 'round';
    const ccw = !f.side;
    const a0 = f.side ? Math.max(aStart, aCur - 1.65) : Math.min(aStart, aCur + 1.65);
    const thick = combo >= 3 ? 1.24 : 1;
    // 무기 테마 3중 베기 아크 (콤보 단계별 두께·반경·별빛 확장!)
    ctx.globalAlpha = (1 - p) * 0.54;
    ctx.strokeStyle = pal.outer; ctx.lineWidth = 8.5 * thick;
    ctx.beginPath(); ctx.arc(ox, oy, r, a0, aCur, ccw); ctx.stroke();
    ctx.globalAlpha = (1 - p) * 0.96;
    ctx.strokeStyle = pal.mid; ctx.lineWidth = 4.6 * thick;
    ctx.beginPath(); ctx.arc(ox, oy, r, a0, aCur, ccw); ctx.stroke();
    ctx.globalAlpha = (1 - p);
    ctx.strokeStyle = pal.core; ctx.lineWidth = 2.0 * thick;
    ctx.beginPath(); ctx.arc(ox, oy, r + 0.6, a0, aCur, ccw); ctx.stroke();
    // 4각 반짝이 별
    const spCount = combo >= 3 ? 7 : 5;
    for (let i = 0; i < spCount; i++) {
      const spA = a0 + (aCur - a0) * (i / Math.max(1, spCount - 1));
      const sx = ox + Math.cos(spA) * (r + (i % 2 ? 5.5 : -4.5));
      const sy = oy + Math.sin(spA) * (r + (i % 2 ? 5.5 : -4.5));
      fr(sx - 2.5, sy, 6, 1.2, pal.core);
      fr(sx, sy - 2.5, 1.2, 6, pal.spark);
    }
    ctx.restore();
    return;
  }
  if (f.k === 'hus') {
    const p = f.t / f.dur;
    const a = p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1;
    const hx = f.x - (1 - Math.min(1, p * 4)) * 30;
    if (v2DrawPng('bosses/hus.png', hx, f.y, 35, { alpha: a })) return;
  }
  return __orig_drawFx(f);
}

// ---------- 6. 스크린 오버레이: "+12 CRIT" 황금 별 + 실시간 픽셀 미니맵 ----------
function renderScreen() {
  __orig_renderScreen();
  const U = S;
  const star = v2Img('ui/crit_star.png');
  for (const t of G.texts) {
    if (t.kind !== 'crit') continue;
    const p = t.t / t.dur;
    const [x, y0] = W2S(t.x, t.y);
    const y = y0 - p * 14 * U * 1.2;
    ctx.save();
    ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
    if (star) {
      const sz = Math.round(7.5 * U);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(star, Math.round(x - sz / 2), Math.round(y - U * 11 - sz / 2), sz, sz);
    }
    txt('CRIT', x, y + U * 6.2, U * 4.2, '#ffe875', '#3b2518');
    ctx.restore();
  }
  v2DrawMinimap();
}

// ---------- 7. 16비트 핸드페인팅 아레나 월드 (7대 챕터·보스던전 테마별 전용 16비트 아레나!) ----------
const V2_PARK_THEMES = { plaza: 1, garden: 1, parade: 1, castle: 1 };

/** 7대 아레나 맵별 중심 포컬(cx) · 분수 물방울 좌표(ftn) · 환경 파티클 색상 */
const V2_MAP_CFG = {
  'maps/park.jpg':    { cx: 0.625, ftn: [0.50, 0.36], part: '255,248,200' },
  'maps/garden.jpg':  { cx: 0.50,  ftn: [0.50, 0.49], part: '255,235,210' },
  'maps/europe.jpg':  { cx: 0.50,  ftn: [0.50, 0.58], part: '255,244,205' },
  'maps/sea.jpg':     { cx: 0.50,  part: '180,235,255' },
  'maps/stadium.jpg': { cx: 0.50,  part: '255,248,210' },
  'maps/wedding.jpg': { cx: 0.50,  part: '255,196,220' },
  'maps/alley.jpg':   { cx: 0.50,  part: '255,236,190' }
};

function v2MapRelForWorld(W) {
  const th = (W && W.theme) || '';
  if (th === 'lot') return (typeof G !== 'undefined' && G.zone >= 16) ? 'maps/alley.jpg' : 'maps/sea.jpg';
  if (/^(sea|dock|pier|beach|boat|water|fish|night|rock)$/i.test(th)) return 'maps/sea.jpg';
  if (/^(gate|food|stand|field|stadium)$/i.test(th)) return 'maps/stadium.jpg';
  if (/^(hall|dress|studio|select|wed|church)$/i.test(th)) return 'maps/wedding.jpg';
  if (/^(alley|woodshop|dusk|dream)$/i.test(th)) return 'maps/alley.jpg';
  if (/^(airport|london|paris|florence|rome|euro)$/i.test(th)) return 'maps/europe.jpg';
  if (/^(pastel|grass|garden)$/i.test(th)) return 'maps/garden.jpg';
  return 'maps/park.jpg';
}

/** 560x760 세로형 아레나와 미니맵이 1:1로 공유하는 단일 연속 커버 크롭 계산 (타일 반복·수평 절단선 0%) */
function v2WorldMapCrop(rel, W, im) {
  const WW = (W && W.W) || 560, WH = (W && W.H) || 760;
  const iw = im.naturalWidth, ih = im.naturalHeight;
  const cfg = V2_MAP_CFG[rel] || { cx: 0.5, part: '255,248,200' };
  const sw = Math.min(iw, Math.round(WW * (ih / WH) * 1.14));
  const cx = typeof cfg.cx === 'number' ? cfg.cx : 0.5;
  const sx = clamp(Math.round(iw * cx - sw / 2), 0, Math.max(0, iw - sw));
  return { sx, sy: 0, sw, sh: ih, cfg };
}

/** 1280x720 16비트 아레나 맵을 단 1회 연속 커버 크롭으로 전체 월드(560x760)에 이음새 0% 렌더링 */
function v2DrawPaintedWorld(W, T) {
  const rel = v2MapRelForWorld(W);
  const im = v2Img(rel);
  if (!im) return false;
  const WW = W.W, WH = W.H;
  const crop = v2WorldMapCrop(rel, W, im);
  const cfg = crop.cfg;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // 단일 연속 풀-월드 렌더링 (타일 이어붙이기·반전·수평 깨짐 원천 차단!)
  ctx.drawImage(im, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, WW, WH);

  // 밤·노을 스테이지 분위기 틴트 (2장 밤낚시·갯바위, 3장 우천 야간전, 5장 해질녘 골목 등)
  if (W.dark) {
    ctx.fillStyle = 'rgba(12, 22, 54, 0.30)';
    ctx.fillRect(0, 0, WW, WH);
  } else if (W.theme === 'dusk') {
    ctx.fillStyle = 'rgba(218, 96, 42, 0.16)';
    ctx.fillRect(0, 0, WW, WH);
  }

  // 살아 숨쉬는 분수 물방울 반짝임 (크롭 좌표와 정확히 일치)
  if (cfg.ftn) {
    const fx = WW * cfg.ftn[0];
    const fy = WH * cfg.ftn[1];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283 + T * 1.1;
      const r = 10 + ((T * 8 + i * 3.5) % 14);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.fillRect(fx + Math.cos(a) * r, fy + Math.sin(a) * r * 0.55, 2, 1.5);
    }
  }

  // 비 내리는 스테이지 전용 빗줄기 이펙트
  if (W.rain) {
    ctx.strokeStyle = 'rgba(204, 232, 255, 0.36)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const rx = ((i * 47 + T * 90) % (WW + 40)) - 20;
      const ry = ((i * 61 + T * 240) % (WH + 30)) - 15;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 16); ctx.stroke();
    }
  }

  // 테마별 은은한 환경 파티클
  const partCol = cfg.part || '255,248,200';
  for (let i = 0; i < 14; i++) {
    const mx = ((i * 83 + T * 7) % (WW - 20)) + 10;
    const my = ((i * 97 + Math.sin(T * 1.2 + i) * 18) % (WH - 20)) + 10;
    ctx.fillStyle = `rgba(${partCol},${0.25 + 0.25 * Math.sin(T * 2.5 + i)})`;
    ctx.fillRect(mx, my, 2, 2);
  }
  ctx.restore();
  return true;
}

/** 광장 보스 던전 포털 (에버랜드 · 돌돔 · 야구장 불펜 · 7단 웨딩케이크) — 16비트 황금 마법 아치 + 미니 보스 엠블럼! */
const V2_DOOR_BOSS = {
  ev: 'bosses/mascot.png',
  sea: 'bosses/kingbream.png',
  ball: 'bosses/bullpen.png',
  wed: 'bosses/weddingcake.png'
};
function drawDoor(D) {
  const t = (typeof G !== 'undefined' && G.time) || D.t || 0;
  const x = D.x, y = D.y;
  const bossRel = V2_DOOR_BOSS[D.boss] || V2_DOOR_BOSS[D.to] || null;
  shadow(x, y, 18);
  ctx.save();
  // 바깥 원목·황금 아치 프레임
  ctx.fillStyle = '#3b2518';
  ctx.beginPath(); ctx.ellipse(x, y - 22, 19, 25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2c249';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(x, y - 22, 17, 23, 0, 0, Math.PI * 2); ctx.stroke();
  // 안쪽 빛나는 소용돌이 포털
  const gr = ctx.createRadialGradient(x, y - 22, 2, x, y - 22, 20);
  gr.addColorStop(0, '#fff7d6');
  gr.addColorStop(0.55, D.col || '#d9822b');
  gr.addColorStop(1, '#2a160c');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.ellipse(x, y - 22, 15, 21, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.65 + i / 3) % 1);
    ctx.globalAlpha = 0.65 * (1 - k);
    ctx.strokeStyle = '#fff5cc';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(x, y - 22, 14 * k, 20 * k, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // 보스 던전 포털이면 위쪽에 둥둥 떠 있는 16비트 보스 엠블럼!
  if (bossRel) {
    const bob = Math.sin(t * 3.4 + x * 0.1) * 2.2;
    v2DrawPng(bossRel, x, y - 12 + bob, 20);
  }
}

function buildWorld(zi) {
  const W = __orig_buildWorld(zi);
  // 페인팅 아레나 위에 중복으로 겹쳐 보일 수 있는 구 프로시저럴 평면 소품 제거 (충돌체·게이트 로직은 유지!)
  W.decor = [];
  W.solids = [];
  W.mainGate = null;
  const rel = v2MapRelForWorld(W);
  const cfg = V2_MAP_CFG[rel];
  if (rel === 'maps/park.jpg' && cfg && cfg.ftn) {
    W.fountain = { x: Math.round(W.W * cfg.ftn[0]), y: Math.round(W.H * cfg.ftn[1]) };
    W.solids.push({ x: W.fountain.x, y: W.fountain.y + 4, r: 26 });
  } else {
    W.fountain = null;
  }
  return W;
}

/** 고해상도 V2 월드 렌더러 (1280x720 페인팅 아레나 + 선명한 나노바나나 캐릭터/몬스터 + 황금 베기) */
function renderGame() {
  const W = G.world; if (!W) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2d2118';
  ctx.fillRect(0, 0, cv.width, cv.height);
  let sx = 0, sy = 0; if (G.shake > 0) { sx = rand(-G.shake, G.shake); sy = rand(-G.shake, G.shake); }
  const cx = Math.round(G.cam.x + sx), cy = Math.round(G.cam.y + sy); G.rcx = cx; G.rcy = cy;
  ctx.setTransform(S, 0, 0, S, -cx * S, -cy * S);

  const T = G.time;
  if (!v2DrawPaintedWorld(W, T)) {
    const gx = clamp(cx, 0, W.W), gy = clamp(cy, 0, W.H), gw = Math.min(W.W - gx, Math.ceil(VW) + 2), gh = Math.min(W.H - gy, Math.ceil(VH) + 2);
    if (gw > 0 && gh > 0) ctx.drawImage(W.ground, gx, gy, gw, gh, gx, gy, gw, gh);
  }

  // 출구 오픈 시 상단 게이트에 황금빛 포털 링 연출
  if (G.exitOpen && W.gate) {
    const gx = W.gate.x, gy = W.gate.y + 8;
    const pu = 0.5 + 0.5 * Math.sin(T * 5);
    ctx.save();
    ctx.globalAlpha = 0.32 + pu * 0.22;
    pEll(ctx, gx, gy, 24 + pu * 4, 10 + pu * 2, '#ffe052');
    ctx.globalAlpha = 0.88;
    pRingE(gx, gy, 20 + pu * 3, 8 + pu * 1.5, '#fffbe0');
    ctx.restore();
  }

  // 바닥 텔레그래프 (보스 범위 경고 / 힐존)
  for (const f of G.fx) {
    const p = f.t / f.dur;
    if (f.k === 'circle') { ctx.fillStyle = `rgba(255,60,90,${0.14 + 0.12 * Math.sin(f.t * 20)})`; pEll(ctx, f.x, f.y, f.r, Math.round(f.r * 0.6), ctx.fillStyle); pEll(ctx, f.x, f.y, Math.max(1, Math.round(f.r * p)), Math.max(1, Math.round(f.r * 0.6 * p)), 'rgba(255,60,90,0.28)'); pRingE(f.x, f.y, f.r, f.r * 0.6, 'rgba(255,40,70,0.9)'); }
    else if (f.k === 'healzone') { const fade = Math.min(1, (f.dur - f.t) / 0.8), pu = 0.5 + 0.5 * Math.sin(f.t * 5); ctx.globalAlpha = fade; pEll(ctx, f.x, f.y, f.r, Math.round(f.r * 0.6), `rgba(255,170,215,${0.18 + 0.08 * pu})`); pRingE(f.x, f.y, f.r, f.r * 0.6, '#ff9fcf'); pRingE(f.x, f.y, f.r - 3, (f.r - 3) * 0.6, 'rgba(255,255,255,0.7)');
      for (let i = 0; i < 6; i++) { const k = (f.t * 0.7 + i / 6) % 1, a = i * 1.7; const hx = f.x + Math.cos(a) * f.r * 0.6, hy = f.y + Math.sin(a) * f.r * 0.35 - k * 18; ctx.globalAlpha = fade * (1 - k); fr(hx - 1, hy, 3, 1, '#7cf07c'); fr(hx, hy - 1, 1, 3, '#7cf07c'); } ctx.globalAlpha = 1; }
    else if (f.k === 'line') { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.fillStyle = `rgba(255,60,90,${0.12 + 0.18 * p})`; ctx.fillRect(0, -f.w / 2, f.len, f.w); ctx.fillStyle = 'rgba(255,40,70,0.85)'; ctx.fillRect(0, -f.w / 2, f.len * p, 1); ctx.fillRect(0, f.w / 2 - 1, f.len * p, 1); ctx.restore(); }
  }

  // Y-정렬 엔티티 레이어
  const L = [];
  for (const d of G.drops) L.push({ y: d.y, f: () => drawDrop(d) });
  for (const e of G.enemies) L.push({ y: e.y, f: () => drawEnemy(e) });
  if (G.bori && !G.bori.hidden) L.push({ y: G.bori.y, f: () => { shadow(G.bori.x, G.bori.y, 9); drawBoriAt(G.bori.x, G.bori.y, G.bori.run ? 'run' : 'sit', G.bori.face, G.bori.t + G.time, { pant: isOnPhone() || G.state === 'menu', jump: G.bori.jump > 0 ? Math.round(Math.sin(G.bori.jump * 12) * 3 + 3) : 0 }); } });
  if (G.evt && !G.evt.popped) L.push({ y: G.evt.sy, f: () => { const s = pspr('bush'); drawSpr(s, G.evt.sx + Math.round(Math.sin(G.time * 40) * (G.evt.t > 0.4 ? 1 : 0)), G.evt.sy, { scale: 1 }); } });
  if (G.buddy) L.push({ y: G.buddy.y, f: () => drawRival(G.buddy) });
  if (G.plaza) plazaDrawLayer(L);
  L.push({ y: G.P.y, f: drawPlayer });
  L.sort((a, b) => a.y - b.y);
  for (const o of L) o.f();

  for (const p of G.projs) drawProj(p);
  for (const f of G.fx) drawFx(f);
  for (const p of G.parts) { const a = clamp(p.life / p.max, 0, 1); ctx.globalAlpha = a; if (p.heart) drawSpr(ispr('heart'), p.x, p.y + 4); else fr(p.x, p.y, p.sz, p.sz, p.col); }
  ctx.globalAlpha = 1;
  renderScreen();
}

// ---------- 8. 로비 타이틀 화면 (1280x720 햇살 공원 아레나 풀배경 + 현재 전직 희수 + 아담한 보리) ----------
function drawPark(SW, SH, mid, gy, dark, withGate, T) {
  const im = v2Img('maps/park.jpg');
  if (im) {
    // 1:1 비율 cover-fit (모바일/와이드 어디서도 왜곡 없이 꽉 차는 16비트 햇살 공원!)
    const sc = Math.max(SW / im.naturalWidth, SH / im.naturalHeight);
    const dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
    const dx = clamp(SW / 2 - dw * 0.625, SW - dw, 0); // 핑크 아치 & 돌 분수가 중앙에 오도록!
    const dy = (SH - dh) * 0.32;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, dx, dy, dw, dh);
    if (dark > 0.05) {
      ctx.fillStyle = `rgba(26, 12, 42, ${Math.min(0.62, dark * 0.62)})`;
      ctx.fillRect(0, 0, SW, SH);
    }
    ctx.restore();
    // 떠다니는 파스텔 풍선
    if (dark <= 0.35) {
      v2DrawPng('mons/balloon_0.png', mid - 54, gy - 18 + Math.sin(T * 2.2) * 3.5, 20);
      v2DrawPng('mons/balloonb_1.png', mid + 56, gy - 22 + Math.sin(T * 2.5 + 1) * 3.5, 20);
    }
    return;
  }
  return __orig_drawPark(SW, SH, mid, gy, dark, withGate, T);
}

function renderTitle() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const CS = cutScale(), SW = cv.width / CS, SH = cv.height / CS;
  ctx.setTransform(CS, 0, 0, CS, 0, 0);
  const mid = Math.round(SW / 2), gy = Math.round(SH * 0.58), T = G.time;
  drawPark(SW, SH, mid, gy, 0, false, T);

  const k = 1.48;
  ctx.setTransform(CS * k, 0, 0, CS * k, CS * mid * (1 - k), CS * (gy + 16) * (1 - k));
  const petFx = typeof V2_PET_FX !== 'undefined' && (T - V2_PET_FX.t < V2_PET_FX.dur) ? V2_PET_FX.action : '';
  const stepPhase = Math.floor(T * 0.72) % 5;
  const heePose = petFx === 'hee' ? 'jump' : (stepPhase === 1 ? 'walk' : (stepPhase === 3 ? 'slash' : (stepPhase === 4 ? 'cast' : 'idle')));
  const heeDir = stepPhase === 1 && !petFx ? 'right' : 'down';
  shadow(mid - 10, gy + 16, 13);
  drawHeeAt(mid - 10, gy + 16, heePose, heeDir, T, {});

  let bX = mid + 14;
  let bPose = Math.sin(T * 1.4) > 0.3 ? 'run' : 'sit';
  let bFace = 1;
  let bJump = Math.max(0, Math.sin(T * 5.2)) * 2.0;
  if (petFx === 'pet' || petFx === 'treat') {
    bPose = 'run';
    bJump = Math.abs(Math.sin((T - V2_PET_FX.t) * 12)) * 6.5;
  } else if (petFx === 'play') {
    const p = clamp((T - V2_PET_FX.t) / V2_PET_FX.dur, 0, 1);
    bX = p < 0.5 ? mid + 14 + p * 44 : mid + 36 - (p - 0.5) * 44;
    bFace = p < 0.5 ? 1 : -1;
    bPose = 'run';
    bJump = Math.abs(Math.sin(p * Math.PI * 6)) * 3.5;
  }
  shadow(bX, gy + 17, 7);
  drawBoriAt(bX, gy + 17, bPose, bFace, T, { pant: true, jump: bJump });
  for (let i = 0; i < 3; i++) {
    const p = ((T * 0.45 + i / 3) % 1);
    ctx.globalAlpha = 1 - p;
    drawSpr(ispr('heart'), mid + 2 + Math.sin(p * 6 + i) * 5, gy - 16 - p * 18);
  }
  ctx.globalAlpha = 1;
  if (typeof v2RenderLobbyPetOverlay === 'function') v2RenderLobbyPetOverlay(mid, gy, T);
}

// ---------- 9. 메뉴 > 전직 탭 5대 전직 16비트 캐릭터 초상화 + 전신 미리보기 ----------
function jobHtml(pd) {
  let h = __orig_jobHtml(pd);
  for (const j of V2_JOBS) {
    const J = JOBS[j];
    if (!J) continue;
    // 각 전직 카드 헤더에는 깔끔한 16비트 전직 초상화만 표시 (서 있는 전신 이미지 제거)
    const oldSrc = iconURL('jb_' + j, ICONS[J.icon]);
    const v2Head = `<span class="v2jprev"><img class="v2jp" src="${v2Url(`jobs/${j}/portrait.png`)}" alt=""></span>`;
    h = h.replace(`<img src="${oldSrc}" alt="">`, v2Head);
  }
  return h;
}

// V2에서는 전직별 전용 16비트 의상을 사용하므로 구 '꾸미기(look)' 탭 완전 제거 + V2 전용 코디 스튜디오(studio) 등록
if (typeof MGROUPS !== 'undefined') {
  for (const g of MGROUPS) {
    const idx = g[2].indexOf('look');
    if (idx >= 0) g[2].splice(idx, 1);
  }
}
if (typeof TABS !== 'undefined') {
  const ti = TABS.findIndex(t => t[0] === 'look');
  if (ti >= 0) TABS.splice(ti, 1);
}
if (typeof MREN !== 'undefined') {
  MREN.studio = () => '';
}

function renderMenu(top) {
  if (typeof MTAB !== 'undefined' && MTAB === 'look' && typeof setMTab === 'function') setMTab('book');
  const mb = $('#mbody');
  const prevScroll = (!top && mb) ? mb.scrollTop : 0;
  __orig_renderMenu(top);
  if ($('#pfImg')) $('#pfImg').src = faceURL('hee');
  v2EnhanceMenuUI();
  if (!top && mb) mb.scrollTop = prevScroll;
}

/** V2 풀스크린 RPG 커맨드 센터: 상단 통합 히어로 바 + 좌측 1탭 원목 사이드바 + 우측 분할 워크스페이스 */
const V2_RAIL_TABS = [
  { id: 'equip',  ic: 'ui/sword.png',    ko: '장비',   en: 'Gear' },
  { id: 'bori',   ic: 'ui/paw.png',      ko: '보리',   en: 'Bori' },
  { id: 'studio', ic: 'ui/heart.png',    ko: '코디',   en: 'Dress-Up' },
  { id: 'skill',  ic: 'ui/bolt.png',     ko: '스킬',   en: 'Skills' },
  { id: 'job',    ic: 'ui/jobbadge.png', ko: '전직',   en: 'Jobs' },
  { id: 'story',  ic: 'ui/bubble.png',   ko: '이야기', en: 'Story' },
  { id: 'book',   ic: 'ui/chest.png',    ko: '도감',   en: 'Book' },
  { id: 'ach',    ic: 'ui/trophy.png',   ko: '칭호',   en: 'Titles' },
  { id: 'food',   ic: 'ui/gimbap.png',   ko: '음식',   en: 'Food', fieldOnly: true },
  { id: 'shop',   ic: 'ui/auc.png',      ko: '상점',   en: 'Shop' },
  { id: 'quest',  ic: 'ui/cal.png',      ko: '퀘스트', en: 'Quests' },
  { id: 'info',   ic: 'ui/gear.png',     ko: '정보',   en: 'Info' }
];

function v2EnhanceMenuUI() {
  const pd = G.pd;
  if (!pd) return;
  const panel = $('#menu .panel');
  const body = $('#mbody');
  if (!panel || !body) return;
  panel.classList.add('v2cmd');
  body.dataset.v2tab = typeof MTAB !== 'undefined' ? MTAB : '';

  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const realJ = v2RealJob(pd);
  const outfitJ = v2ActiveJob(pd);
  const nick = (typeof PV !== 'undefined' && PV.me && PV.me.nickname) || (isEn ? 'Heesu' : '희수');
  const jTag = realJ && typeof jobTag === 'function' ? jobTag(realJ) : '';
  const hasCodi = typeof V2_DUCK !== 'undefined' && V2_DUCK.outfit && V2_DUCK.outfit !== 'auto' && outfitJ !== realJ;
  const codiBadge = hasCodi ? `<span class="v2mh-codi" title="${isEn ? 'Cosmetic outfit override active' : '외형 코디 적용 중 (실제 스킬은 전직 기준)'}">🎀 ${isEn ? 'Look' : '코디'}</span>` : '';
  let pw = 0;
  try { pw = pvpSnap().power; } catch (e) { }

  // 1) 상단 통합 히어로 바 (#v2MenuHero) — 닫기 버튼까지 1줄로 깔끔 통합!
  let hero = $('#v2MenuHero');
  if (!hero) {
    hero = document.createElement('div');
    hero.id = 'v2MenuHero';
    panel.insertBefore(hero, panel.firstChild);
  }
  hero.innerHTML = `<img class="v2mh-pf" src="${faceURL('hee')}" alt="">`
    + `<div class="v2mh-info"><div class="v2mh-top"><b>${esc(nick)}</b>${jTag}${codiBadge}<span class="v2mh-lv">Lv.${pd.lv}${pd.aw ? ' ★' + pd.aw : ''}</span></div>`
    + `<div class="v2mh-sub">⚔ ${isEn ? 'Combat Power' : '전투력'} <b>${pw.toLocaleString()}</b></div></div>`
    + `<div class="v2mh-cur"><span><img src="${v2Url('ui/coin.png')}" alt="">${hudGold(pd.gold)}</span><span><img src="${v2Url('ui/stone.png')}" alt="">${(pd.stones || 0).toLocaleString()}</span></div>`
    + `<button class="v2mh-x" data-m="close" aria-label="Close">✕</button>`;

  // 2) 좌측 1탭 원목 아이콘 사이드바 (#v2SideRail) — 구 V1 2단 탭 완전 대체!
  let rail = $('#v2SideRail');
  if (!rail) {
    rail = document.createElement('nav');
    rail.id = 'v2SideRail';
    panel.insertBefore(rail, body);
  }
  const inLobby = G.state === 'lobbyMenu';
  const dots = {
    equip: !!pd.newItem,
    bori: !!pd.newBori,
    skill: (pd.sp || 0) > 0 || (pd.ap || 0) > 0,
    job: pd.lv >= JOB_LV && !JOBS[pd.job],
    ach: !!pd.achNew,
    quest: typeof questReady === 'function' && questReady(pd)
  };
  rail.innerHTML = V2_RAIL_TABS
    .filter(t => !(t.fieldOnly && inLobby))
    .map(t => {
      const on = typeof MTAB !== 'undefined' && MTAB === t.id ? ' on' : '';
      const dot = dots[t.id] ? '<em class="v2rdot"></em>' : '';
      return `<button class="v2rail-btn${on}" data-m="tab" data-v="${t.id}"><img src="${v2Url(t.ic)}" alt=""><span>${isEn ? t.en : t.ko}</span>${dot}</button>`;
    }).join('');

  // 3) 탭별 전용 스플릿/그리드 워크스페이스 구성
  if (MTAB === 'equip') {
    v2RenderMapleEquip();
  } else if (MTAB === 'studio' && typeof v2RenderStudioTab === 'function') {
    v2RenderStudioTab(body);
  } else if (MTAB === 'skill') {
    v2LayoutSkillSplit(body);
  } else if (MTAB === 'bori') {
    v2LayoutBoriSplit(body);
  }
}

/** 스킬 탭: 좌측 각성 패널 | 우측 2열 RPG 스킬 카드 그리드 */
function v2LayoutSkillSplit(body) {
  const awk = body.querySelector('.awk, .awkbox');
  const cards = [...body.querySelectorAll(':scope > .card')];
  if (!cards.length) return;
  const grid = document.createElement('div');
  grid.className = 'v2skill-grid';
  for (const c of cards) grid.appendChild(c);
  body.appendChild(grid);
  if (awk) awk.classList.add('v2awk-hero');
  if (typeof v2EnhanceSkillUltCard === 'function') v2EnhanceSkillUltCard(body);
}

/** 보리 탭: 좌측 햇살 초원 보리 스테이지 + 장착/강화 | 우측 보리 옷·장난감 그리드 + 클릭 시 상세스펙 */
function v2LayoutBoriSplit(body) {
  const pd = G.pd;
  const cards = [...body.querySelectorAll(':scope > .card')];
  if (cards.length) {
    const grid = document.createElement('div');
    grid.className = 'v2bori-grid';
    for (const c of cards) {
      // 보유 보리 장비 카드에 장비 키 매핑 (장착/판매/분해 버튼 data-v 또는 이름 역추적)
      const actBtn = c.querySelector('[data-m="equip"], [data-m="sell"], [data-m="dis"]');
      let key = actBtn ? actBtn.getAttribute('data-v') : null;
      if (!key && pd && pd.beq) {
        const nmEl = c.querySelector('.nm');
        const nmTxt = nmEl ? nmEl.textContent : '';
        for (const sl of BSLOTS) {
          const bk = pd.beq[sl];
          if (bk && ITEMS[bk] && nmTxt.includes(ITEMS[bk].name)) { key = bk; break; }
        }
      }
      if (key && ITEMS[key]) {
        c.setAttribute('data-v2bori-key', key);
        c.classList.add('v2spec-card');
      }
      grid.appendChild(c);
    }
    body.appendChild(grid);
  }
  v2BindMenuSpecClick(body);
}

// ---------- 9-b. 착용장비창 + 5열 그리드 인벤토리 (메뉴 > 성장 > 장비) ----------
let V2_INV_FILTER = 'all';
let V2_INV_SEL = null;
let V2_TIDY_OPEN = false;

function v2FullStatSummary(it) {
  if (!it) return '';
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const a = [];
  if (it.atk) a.push((isEn ? 'ATK' : '공격력') + ` +${it.atk}`);
  if (it.def) a.push((isEn ? 'DEF' : '방어력') + ` +${it.def}`);
  if (it.hp) a.push(`HP +${it.hp}`);
  if (it.mp) a.push(`MP +${it.mp}`);
  if (it.crit) a.push((isEn ? 'CRIT' : '치명타') + ` +${+(it.crit * 100).toFixed(1)}%`);
  if (it.cd) a.push((isEn ? 'CRIT DMG' : '치명 피해') + ` +${Math.round(it.cd * 100)}%`);
  if (it.spd) a.push((isEn ? 'SPD' : '이속') + ` +${Math.round(it.spd * 100)}%`);
  if (it.aspd) a.push((isEn ? 'ASPD' : '공속') + ` +${Math.round(it.aspd * 100)}%`);
  if (it.bdmg) a.push((isEn ? 'Bori ATK' : '보리 공격력') + ` +${Math.round(it.bdmg * 100)}%`);
  if (it.w) a.push((isEn ? `Range ${it.w.reach} · Rate ${it.w.rate}` : `사거리 ${it.w.reach} · 속도 ${it.w.rate}`));
  return a.join(' · ') || statStr(it);
}

function v2EqSlotBtn(pd, sl, curSel) {
  const id = pd.eq[sl], it = id && ITEMS[id], en = id ? ((pd.enh || {})[id] || 0) : 0;
  const img = !it ? '' : (id === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(id));
  const rar = it ? it.rar : 0;
  const sel = sl === curSel ? ' on' : '';
  const glow = en >= 25 ? ' g25' : (en >= 20 ? ' g20' : '');
  return `<button class="v2eq-slot r${rar}${sel}${glow}" data-m="enhSel" data-v="h:${sl}"${id ? ` data-v2eqid="${id}"` : ''} title="${it ? esc(it.name) : SLOTNAME[sl]}">`
    + `<span class="v2eq-lbl">${SLOTNAME[sl]}</span>`
    + (img ? `<img src="${img}" alt="">` : `<i class="v2eq-empty">—</i>`)
    + (en ? `<b class="v2eq-en">+${en}</b>` : '')
    + `</button>`;
}

function v2InvDetailHtml(pd, id) {
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const it = id && ITEMS[id];
  if (!it) {
    return `<div class="v2inv-detail empty">${isEn ? 'Select an item from the grid to inspect.' : '그리드에서 장비를 눌러 상세 스펙과 장착/판매/분해를 확인하세요.'}</div>`;
  }
  const eq = pd.eq[it.slot] === id;
  const en = (pd.enh || {})[id] || 0;
  const img = id === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(id);
  const specBtn = `<button class="btn wh sm" data-v2spec-open="${id}">🔍 ${isEn ? 'Details' : '상세 스펙'}</button>`;
  const acts = eq
    ? `<span class="v2eq-onbadge">✔ ${isEn ? 'Equipped' : '착용 중'}</span>`
      + specBtn
      + `<button class="btn sm" data-m="enhSel" data-v="h:${it.slot}">${isEn ? 'Enhance' : '강화 선택'}</button>`
    : `<button class="btn pk sm" data-m="equip" data-v="${id}">${isEn ? 'Equip' : '장착하기'}</button>`
      + specBtn
      + (it.start ? '' : `<button class="btn wh sm" data-m="sell" data-v="${id}">${isEn ? 'Sell' : '판매'} ${sellPrice(id).toLocaleString()}G</button>`)
      + (canDismantle(id) ? `<button class="btn wh sm" data-m="dis" data-v="${id}">${isEn ? 'Dismantle' : '분해'} +${stoneYield(id)}💎</button>` : '');
  return `<div class="v2inv-detail r${it.rar}">`
    + `<div class="v2id-top">`
    + `<div class="v2id-ic r${it.rar}"><img src="${img}" alt=""></div>`
    + `<div class="v2id-meta"><div class="v2id-nm"><span class="r${it.rar}">${esc(it.name)}${ilvTag(id)}${en ? ' +' + en : ''}</span><span class="tag">${RARITY[it.rar]}</span><span class="v2id-sl">${SLOTNAME[it.slot]}</span></div>`
    + `<div class="v2id-st">${v2FullStatSummary(it)}${ilvLine(id, eq)}${refLine(id)}</div>`
    + (it.desc ? `<div class="v2id-ds">${esc(it.desc)}</div>` : '')
    + `</div></div>`
    + `<div class="v2id-acts">${acts}</div></div>`;
}

function v2BuildInvHtml(pd) {
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const tidyInner = (typeof mergeListHtml === 'function' && typeof keepDupHtml === 'function')
    ? `<div class="v2tidy-in"><div class="gbar"><span>💎 ${(pd.stones || 0).toLocaleString()}</span></div>${mergeListHtml(pd, SLOTS)}${keepDupHtml(pd)}</div>`
    : '';

  const allOwned = Object.keys(pd.inv).filter(id => ITEMS[id] && SLOTS.includes(ITEMS[id].slot));
  if (V2_INV_FILTER !== 'all' && !SLOTS.includes(V2_INV_FILTER)) V2_INV_FILTER = 'all';
  const filtered = allOwned.filter(id => V2_INV_FILTER === 'all' || ITEMS[id].slot === V2_INV_FILTER).sort((a, b) => {
    const ea = pd.eq[ITEMS[a].slot] === a ? 1 : 0;
    const eb = pd.eq[ITEMS[b].slot] === b ? 1 : 0;
    if (ea !== eb) return eb - ea;
    const ra = ITEMS[a].rar || 0, rb = ITEMS[b].rar || 0;
    if (ra !== rb) return rb - ra;
    const ha = (pd.enh || {})[a] || 0, hb = (pd.enh || {})[b] || 0;
    if (ha !== hb) return hb - ha;
    return (ITEMS[b].tier || 0) - (ITEMS[a].tier || 0);
  });

  if (!V2_INV_SEL || !filtered.includes(V2_INV_SEL)) {
    V2_INV_SEL = filtered.find(id => pd.eq[ITEMS[id].slot] !== id) || filtered[0] || null;
  }

  const counts = { all: allOwned.length };
  for (const sl of SLOTS) counts[sl] = 0;
  for (const id of allOwned) counts[ITEMS[id].slot] = (counts[ITEMS[id].slot] || 0) + 1;
  const fTabs = `<button class="v2inv-tab${V2_INV_FILTER === 'all' ? ' on' : ''}" data-v2f="all">${isEn ? 'All' : '전체'}<b>${counts.all}</b></button>`
    + SLOTS.map(sl => `<button class="v2inv-tab${V2_INV_FILTER === sl ? ' on' : ''}" data-v2f="${sl}">${SLOTNAME[sl]}<b>${counts[sl] || 0}</b></button>`).join('');

  const minCells = Math.max(15, Math.ceil(filtered.length / 5) * 5);
  let cellsHtml = '';
  for (let i = 0; i < minCells; i++) {
    const id = filtered[i];
    if (!id) {
      cellsHtml += '<div class="v2inv-cell empty" aria-hidden="true"></div>';
      continue;
    }
    const it = ITEMS[id], eq = pd.eq[it.slot] === id, en = (pd.enh || {})[id] || 0, ilv = ilvOf(id);
    const img = id === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(id);
    const sel = id === V2_INV_SEL ? ' sel' : '';
    cellsHtml += `<button class="v2inv-cell r${it.rar}${eq ? ' eq' : ''}${sel}" data-v2id="${id}" title="${esc(it.name)}">`
      + `<img src="${img}" alt="">`
      + (eq ? '<i class="v2ic-e">E</i>' : '')
      + (en ? `<b class="v2ic-en">+${en}</b>` : '')
      + (ilv ? `<em class="v2ic-lv">L${ilv}</em>` : '')
      + `</button>`;
  }

  return `<div class="v2inv-wrap">`
    + `<div class="v2inv-hd"><b>🎒 ${isEn ? 'Inventory' : '장비 인벤토리'} <span>${allOwned.length}</span></b>`
    + `<button class="v2inv-tidy-btn${V2_TIDY_OPEN ? ' on' : ''}" data-v2tidy="1">⚙ ${isEn ? 'Merge / Tidy' : '합성 · 정리'}</button></div>`
    + (V2_TIDY_OPEN ? tidyInner : '')
    + `<div class="v2inv-tabs">${fTabs}</div>`
    + `<div class="v2inv-grid">${cellsHtml}</div>`
    + v2InvDetailHtml(pd, V2_INV_SEL)
    + `</div>`;
}

function v2BindMenuSpecClick(body) {
  if (!body || body.dataset.v2invBound) return;
  body.dataset.v2invBound = '1';
  body.addEventListener('click', (ev) => {
    const fBtn = ev.target.closest('[data-v2f]');
    if (fBtn) {
      const prevY = body.scrollTop;
      V2_INV_FILTER = fBtn.getAttribute('data-v2f') || 'all';
      V2_INV_SEL = null;
      if (typeof sfx === 'function') sfx('ui');
      const wrap = body.querySelector('.v2inv-wrap');
      if (wrap && G.pd) wrap.outerHTML = v2BuildInvHtml(G.pd);
      body.scrollTop = prevY;
      return;
    }
    const cBtn = ev.target.closest('[data-v2id]');
    if (cBtn) {
      const id = cBtn.getAttribute('data-v2id');
      V2_INV_SEL = id;
      if (typeof sfx === 'function') sfx('ui');
      for (const el of body.querySelectorAll('.v2inv-cell.sel')) el.classList.remove('sel');
      cBtn.classList.add('sel');
      const det = body.querySelector('.v2inv-detail');
      if (det && G.pd) det.outerHTML = v2InvDetailHtml(G.pd, V2_INV_SEL);
      if (id && G.pd) v2OpenOwnedSpec(G.pd, id, 'equip');
      return;
    }
    const eqSlot = ev.target.closest('.v2eq-slot[data-v2eqid]');
    if (eqSlot) {
      const id = eqSlot.getAttribute('data-v2eqid');
      if (id && G.pd) setTimeout(() => v2OpenOwnedSpec(G.pd, id, 'equip'), 0);
      return;
    }
    const specOpen = ev.target.closest('[data-v2spec-open]');
    if (specOpen) {
      const id = specOpen.getAttribute('data-v2spec-open');
      if (id && G.pd) v2OpenOwnedSpec(G.pd, id, 'equip');
      return;
    }
    const tBtn = ev.target.closest('[data-v2tidy]');
    if (tBtn) {
      const prevY = body.scrollTop;
      V2_TIDY_OPEN = !V2_TIDY_OPEN;
      if (typeof sfx === 'function') sfx('ui');
      const wrap = body.querySelector('.v2inv-wrap');
      if (wrap && G.pd) wrap.outerHTML = v2BuildInvHtml(G.pd);
      body.scrollTop = prevY;
      return;
    }
    // 보리 탭: 보리 착용 슬롯(.eqp) 및 보리 보유 장비 카드 클릭 시 상세스펙 팝업
    const boriSlot = ev.target.closest('.eqpick.b .eqp[data-m="enhSel"]');
    if (boriSlot && G.pd && G.pd.beq) {
      const sl = (boriSlot.getAttribute('data-v') || '').split(':')[1];
      const id = sl && G.pd.beq[sl];
      if (id && ITEMS[id]) setTimeout(() => v2OpenOwnedSpec(G.pd, id, 'bori'), 0);
      return;
    }
    const boriCard = ev.target.closest('[data-v2bori-key]');
    if (boriCard && !ev.target.closest('button, input, a') && G.pd) {
      const id = boriCard.getAttribute('data-v2bori-key');
      if (id && ITEMS[id]) v2OpenOwnedSpec(G.pd, id, 'bori');
    }
  });
}

function v2RenderMapleEquip() {
  const body = $('#mbody');
  const pd = G.pd, st = G.st;
  if (!body || !pd || !st) return;
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';

  const statsEl = body.querySelector('.stats');
  const eqdetEl = body.querySelector('.eqdet');
  const setEls = [...body.querySelectorAll('.eqset')];

  const curSel = (typeof ENH_SEL !== 'undefined' && SLOTS.includes(ENH_SEL.h)) ? ENH_SEL.h : SLOTS[0];
  const realJ = v2RealJob(pd);
  const outfitJ = v2ActiveJob(pd);
  const heeSrc = v2Url(v2HeeRel('down_0', outfitJ));
  const boriCostume = typeof v2BoriCostumeRel === 'function' ? v2BoriCostumeRel() : null;
  const boriSrc = pd.boriJoined ? v2Url(boriCostume || 'bori/down_1.png') : '';
  const jTag = realJ && typeof jobTag === 'function' ? jobTag(realJ) : '';
  const hasCodi = typeof V2_DUCK !== 'undefined' && V2_DUCK.outfit && V2_DUCK.outfit !== 'auto' && outfitJ !== realJ;
  const codiBadge = hasCodi ? `<span class="v2mh-codi">🎀 ${isEn ? 'Look' : '코디'}</span>` : '';

  const leftSlots = ['hat', 'armor', 'shoes'].filter(s => SLOTS.includes(s));
  const rightSlots = ['weapon', 'glove', 'bag', 'lens'].filter(s => SLOTS.includes(s));
  const dollHtml = `<div class="v2eq-doll">`
    + `<div class="v2eq-hd"><b>🛡 ${isEn ? 'Equipped Gear' : '착용 장비'}</b><small>${isEn ? 'Tap any slot for full stats & enhance' : '부위를 누르면 상세 스펙 · 강화 확인'}</small></div>`
    + `<div class="v2eq-stage">`
    + `<div class="v2eq-col">${leftSlots.map(s => v2EqSlotBtn(pd, s, curSel)).join('')}</div>`
    + `<div class="v2eq-center"><div class="v2eq-av"><img class="v2eq-hee" src="${heeSrc}" alt="">${boriSrc ? `<img class="v2eq-bori" src="${boriSrc}" alt="">` : ''}</div>${(jTag || codiBadge) ? `<div class="v2eq-jtag">${jTag}${codiBadge}</div>` : ''}</div>`
    + `<div class="v2eq-col">${rightSlots.map(s => v2EqSlotBtn(pd, s, curSel)).join('')}</div>`
    + `</div></div>`;

  body.innerHTML = `<div class="v2eq-split">`
    + `<div class="v2eq-left">`
    + dollHtml
    + (statsEl ? statsEl.outerHTML : '')
    + (eqdetEl ? eqdetEl.outerHTML : '')
    + setEls.map(e => e.outerHTML).join('')
    + `</div>`
    + `<div class="v2eq-right">`
    + v2BuildInvHtml(pd)
    + `</div>`
    + `</div>`;

  v2BindMenuSpecClick(body);
}

// ---------- 9-c. 공용 아이템 상세스펙 팝업 (경매장 · 장비창 · 보리 장비 공용) ----------
let V2_AUC_SPECS = [];
let V2_SPEC_CUR = null;

function v2ComputeItemSpecs(pd, def, enh, ilv) {
  const raw = ITEMS[def];
  if (!raw) return null;
  const sig = (typeof jobSigDef === 'function' && pd) ? jobSigDef(pd, def) : null;
  const it = sig || raw;
  const en = Math.max(0, Number(enh || 0));
  const lv = Math.max(0, Number(ilv || 0));
  const ilvBonus = typeof ILV_BONUS !== 'undefined' ? ILV_BONUS : 0.1;
  const enhMax = typeof ENH_MAX !== 'undefined' ? ENH_MAX : 25;
  const brkStep = typeof BRK_STEP !== 'undefined' ? BRK_STEP : 0.03;
  const ilvM = 1 + ilvBonus * lv;
  const brkM = 1 + brkStep * Math.max(0, en - enhMax);
  const mul = ilvM * brkM;
  const efx = (typeof ENH_FX !== 'undefined' && ENH_FX[it.slot]) || {};

  const mk = (base, enhPer) => {
    const b = base || 0;
    const scaled = b * mul;
    const multAdd = scaled - b;
    const enhAdd = (enhPer || 0) * en;
    const total = scaled + enhAdd;
    return { base: b, multAdd, enhAdd, total };
  };
  return {
    raw,
    it,
    isSig: !!sig,
    enh: en,
    ilv: lv,
    ilvPct: Math.round((ilvM - 1) * 100),
    brkPct: Math.round((brkM - 1) * 100),
    stats: {
      atk:  mk(it.atk,  efx.atk),
      def:  mk(it.def,  efx.def),
      hp:   mk(it.hp,   efx.hp),
      mp:   mk(it.mp,   efx.mp),
      crit: mk(it.crit, efx.crit),
      cd:   mk(it.cd,   0),
      spd:  mk(it.spd,  efx.spd),
      aspd: mk(it.aspd, 0),
      bdmg: mk(it.bdmg, efx.boriMul)
    }
  };
}

function v2FmtStatVal(key, val) {
  const pct = key === 'crit' || key === 'cd' || key === 'spd' || key === 'aspd' || key === 'bdmg';
  if (pct) {
    const p = val * 100;
    const r = Math.abs(p) < 10 && Math.abs(p - Math.round(p)) > 0.04 ? +p.toFixed(2) : +p.toFixed(1);
    return (r > 0 ? '+' : '') + r + '%';
  }
  const r = Math.abs(val - Math.round(val)) > 0.04 ? +val.toFixed(1) : Math.round(val);
  return (r > 0 ? '+' : '') + r.toLocaleString();
}

function v2EnsureSpecModal() {
  let m = $('#v2SpecModal');
  if (m) return m;
  m = document.createElement('div');
  m.id = 'v2SpecModal';
  m.className = 'ovl';
  m.hidden = true;
  m.innerHTML = `<div class="v2sp-box" role="dialog" aria-modal="true"><div id="v2SpecBody"></div></div>`;
  m.addEventListener('click', (ev) => {
    if (ev.target === m) { v2CloseItemSpec(); return; }
    const act = ev.target.closest('[data-v2sp]');
    if (!act) return;
    const cmd = act.getAttribute('data-v2sp');
    const val = act.getAttribute('data-v') || '';
    if (cmd === 'close') { v2CloseItemSpec(); return; }
    const runMenu = (mName, mVal) => {
      if (typeof menuClick === 'function') {
        menuClick({ target: { closest: () => ({ dataset: { m: mName, v: mVal }, disabled: false }) } });
      }
    };
    if (cmd === 'equip') {
      v2CloseItemSpec();
      runMenu('equip', val);
      return;
    }
    if (cmd === 'sell') {
      v2CloseItemSpec();
      runMenu('sell', val);
      return;
    }
    if (cmd === 'dis') {
      v2CloseItemSpec();
      runMenu('dis', val);
      return;
    }
    if (cmd === 'enhSel') {
      v2CloseItemSpec();
      runMenu('enhSel', val);
      const det = $('#mbody .eqdet');
      if (det) det.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (cmd === 'aucBid' && typeof AUC !== 'undefined') {
      v2CloseItemSpec();
      AUC.bidFor = val;
      aucRender();
      const inp = $('#aucAmt');
      if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
      return;
    }
    if (cmd === 'aucBuy') {
      v2CloseItemSpec();
      const btn = document.querySelector(`#aucBody [data-auc="buy"][data-v="${val}"]`);
      if (btn) btn.click();
      return;
    }
    if (cmd === 'aucSellSel' && typeof AUC !== 'undefined') {
      v2CloseItemSpec();
      AUC.sel = val;
      aucRender();
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && m && !m.hidden) v2CloseItemSpec();
  });
  document.body.appendChild(m);
  return m;
}

function v2CloseItemSpec() {
  const m = $('#v2SpecModal');
  if (m) m.hidden = true;
  V2_SPEC_CUR = null;
}

function v2OpenOwnedSpec(pd, key, source) {
  if (!pd || !key || !ITEMS[key]) return;
  const def = typeof defOf === 'function' ? defOf(key) : key;
  v2OpenItemSpec({
    def,
    key,
    rar: ITEMS[key].rar,
    enh: (pd.enh || {})[key] || 0,
    ilv: (pd.ilv || {})[key] || 0,
    iexp: (pd.iexp || {})[key] || 0,
    ref: typeof refOf === 'function' ? refOf(pd, key) : ((pd.ref || {})[key] || null),
    source: source || 'equip'
  });
}

function v2OpenItemSpec(spec) {
  if (!spec || !spec.def) return;
  const pd = G.pd || (typeof aucPd === 'function' ? aucPd() : null);
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const m = v2EnsureSpecModal();
  const body = $('#v2SpecBody');
  V2_SPEC_CUR = spec;
  if (typeof sfx === 'function') sfx('ui');

  // 1) 강화석 묶음 전용 뷰
  if (spec.def === 'stones') {
    const qty = Number(spec.qty || 0);
    const a = spec.auc;
    const per = a && qty ? Math.round((a.buyout || a.bid || a.start || 0) / qty) : 0;
    let aucHtml = '';
    if (a) {
      aucHtml = `<div class="v2sp-auc">`
        + (a.seller ? `<div><span>${isEn ? 'Seller' : '판매자'}</span><b>${esc(a.seller)}</b></div>` : '')
        + (a.bid ? `<div><span>${isEn ? 'Current Bid' : '현재가'}</span><b>${aucG(a.bid)} (${a.bids || 0}${isEn ? ' bids' : '건'})</b></div>`
          : (a.start ? `<div><span>${isEn ? 'Start Price' : '시작가'}</span><b>${aucG(a.start)}</b></div>` : ''))
        + (a.buyout ? `<div><span>${isEn ? 'Buyout' : '즉시 구매'}</span><b>${aucG(a.buyout)}</b></div>` : '')
        + (per ? `<div><span>${isEn ? 'Unit Price' : '개당 가격'}</span><b>${per.toLocaleString()}G</b></div>` : '')
        + (a.ends ? `<div><span>${isEn ? 'Time Left' : '남은 시간'}</span><b>${aucLeft(a.ends)}</b></div>` : '')
        + `</div>`;
    }
    body.innerHTML = `<div class="v2sp-head r3">`
      + `<div class="v2sp-ic r3"><img src="${v2Url('ui/stone.png')}" alt=""></div>`
      + `<div class="v2sp-title"><div class="v2sp-nm"><span class="r3">${isEn ? 'Enhance Stones' : '강화석'} × ${qty ? qty.toLocaleString() : ((pd && pd.stones) || 0).toLocaleString()}</span></div>`
      + `<div class="v2sp-tags"><span class="tag">${isEn ? 'Material' : '강화 재료'}</span></div></div>`
      + `<button class="v2sp-x" data-v2sp="close" aria-label="Close">✕</button></div>`
      + `<div class="v2sp-body">`
      + `<div class="v2sp-desc">${isEn ? 'Protects gear from destruction during enhancement and boosts success rate by +10%. Required for +26~+30 Limit Break.' : '장비 강화 시 파괴를 방지하고 성공률을 +10% 높여줍니다. +26~+30 한계 돌파의 핵심 재료입니다.'}</div>`
      + aucHtml + `</div>`
      + `<div class="v2sp-foot">${v2SpecFooterBtns(pd, spec, null, false)}</div>`;
    m.hidden = false;
    return;
  }

  const calc = v2ComputeItemSpecs(pd, spec.def, spec.enh, spec.ilv);
  if (!calc) return;
  const it = calc.it;
  const rar = spec.rar != null ? spec.rar : it.rar;
  const img = spec.def === 'fist' ? iconURL('sk_fist', ICONS.fist) : itemURL(spec.def);
  const curKey = pd ? (it.bori ? (pd.beq || {})[it.slot] : (pd.eq || {})[it.slot]) : null;
  const isSameEq = !!(spec.key && curKey && spec.key === curKey);
  const curCalc = (!isSameEq && curKey && ITEMS[curKey])
    ? v2ComputeItemSpecs(pd, defOf(curKey), (pd.enh || {})[curKey] || 0, (pd.ilv || {})[curKey] || 0)
    : null;

  const STAT_DEFS = [
    ['atk',  isEn ? 'ATK' : '공격력'],
    ['def',  isEn ? 'DEF' : '방어력'],
    ['hp',   isEn ? 'HP' : '체력 (HP)'],
    ['mp',   isEn ? 'MP' : '마나 (MP)'],
    ['crit', isEn ? 'Crit Rate' : '치명타'],
    ['cd',   isEn ? 'Crit DMG' : '치명 피해'],
    ['spd',  isEn ? 'Move SPD' : '이동 속도'],
    ['aspd', isEn ? 'Atk SPD' : '공격 속도'],
    ['bdmg', isEn ? 'Bori ATK' : '보리 공격력']
  ];

  const statRows = [];
  for (const [k, label] of STAT_DEFS) {
    const s = calc.stats[k];
    const cs = curCalc ? curCalc.stats[k] : null;
    if (Math.abs(s.total) < 1e-6 && (!cs || Math.abs(cs.total) < 1e-6)) continue;
    const parts = [];
    if (s.base) parts.push(`${isEn ? 'Base' : '기본'} ${v2FmtStatVal(k, s.base)}`);
    if (Math.abs(s.multAdd) >= 0.0005) parts.push(`${isEn ? 'Lv/Brk' : 'Lv·돌파'} ${v2FmtStatVal(k, s.multAdd)}`);
    if (Math.abs(s.enhAdd) >= 0.0005) parts.push(`${isEn ? 'Enh' : '강화'} ${v2FmtStatVal(k, s.enhAdd)}`);
    let deltaHtml = '';
    if (curCalc) {
      const diff = s.total - (cs ? cs.total : 0);
      if (Math.abs(diff) >= 0.0005) {
        const up = diff > 0;
        deltaHtml = `<em class="v2sp-d ${up ? 'up' : 'dn'}">${up ? '▲' : '▼'} ${v2FmtStatVal(k, Math.abs(diff))}</em>`;
      }
    }
    statRows.push(
      `<div class="v2sp-stat">`
      + `<div class="v2sp-st-top"><span>${label}</span><b>${Math.abs(s.total) < 1e-6 ? '0' : v2FmtStatVal(k, s.total)}</b>${deltaHtml}</div>`
      + (parts.length > 1 ? `<div class="v2sp-st-sub">${parts.join(' · ')}</div>` : '')
      + `</div>`
    );
  }
  if (it.w) {
    statRows.push(
      `<div class="v2sp-stat">`
      + `<div class="v2sp-st-top"><span>${isEn ? 'Weapon Motion' : '무기 판정'}</span><b>${isEn ? `Range ${it.w.reach}` : `사거리 ${it.w.reach}`}</b></div>`
      + `<div class="v2sp-st-sub">${isEn ? `Attack Speed ${it.w.rate}/s` : `공격 속도 초당 ${it.w.rate}회`}</div>`
      + `</div>`
    );
  }

  // 비교 기준 안내 바
  let cmpHtml = '';
  if (isSameEq) {
    cmpHtml = `<div class="v2sp-cmp on">✔ ${isEn ? 'Currently Equipped in this slot' : '현재 이 부위에 착용 중인 장비입니다'}</div>`;
  } else if (curCalc && curKey) {
    const curEn = (pd.enh || {})[curKey] || 0;
    const curLv = (pd.ilv || {})[curKey] || 0;
    cmpHtml = `<div class="v2sp-cmp">${isEn ? 'Compared vs equipped:' : '착용 중 장비와 비교:'} <b class="r${curCalc.raw.rar}">${esc(curCalc.raw.name)}${curEn ? ' +' + curEn : ''}${curLv ? ' Lv.' + curLv : ''}</b></div>`;
  }

  // 강화 · 레벨 · 돌파 메타 칩
  const metaChips = [];
  const topCap = typeof enhTop === 'function' ? enhTop(spec.key || spec.def) : 25;
  metaChips.push(`<span>${isEn ? 'Enhance' : '강화'} <b>+${calc.enh}</b> / +${topCap}</span>`);
  if (calc.ilv > 0 || (spec.iexp || 0) > 0) {
    const need = typeof ILV_NEED !== 'undefined' ? ILV_NEED : 5;
    metaChips.push(`<span>${isEn ? 'Gear Lv' : '장비 레벨'} <b>Lv.${calc.ilv}</b>${calc.ilvPct ? ` (+${calc.ilvPct}%)` : ''}${spec.key ? ` · ${spec.iexp || 0}/${need}` : ''}</span>`);
  }
  if (calc.brkPct > 0) {
    metaChips.push(`<span class="brk">⚡ ${isEn ? 'Limit Break' : '한계 돌파'} <b>+${calc.brkPct}%</b></span>`);
  }
  if (calc.isSig) {
    metaChips.push(`<span class="sig">★ ${isEn ? 'Job Signature Boost' : '직업 대표 장비 초월 보정'}</span>`);
  }

  // 재련 옵션
  const ref = spec.ref;
  let refHtml = '';
  if (ref && ref.lines && ref.lines.length) {
    refHtml = `<div class="v2sp-sec"><div class="v2sp-sh">✨ ${isEn ? 'Reforge Options' : '재련 추가 옵션'}</div>`
      + `<div class="v2sp-refs">${ref.lines.map(l => `<span class="v2sp-rchip g${l.g}">${refLineTxt(l)}</span>`).join('')}</div></div>`;
  } else if (!it.start) {
    refHtml = `<div class="v2sp-sec muted"><div class="v2sp-sh">✨ ${isEn ? 'Reforge Options' : '재련 추가 옵션'}</div>`
      + `<div class="v2sp-empty">${isEn ? 'No reforge options' : '부여된 재련 옵션이 없습니다'}</div></div>`;
  }

  // 소속 세트 효과
  let setHtml = '';
  if (typeof EQ_SETS !== 'undefined' && pd) {
    const mySets = EQ_SETS.filter(S => S.ids && S.ids.includes(spec.def));
    if (mySets.length) {
      setHtml = mySets.map(S => {
        const n = typeof eqSetN === 'function' ? eqSetN(pd, S) : 0;
        const lines = S.tiers
          ? S.tiers.map(([need], i) => `<div class="v2sp-stier${n >= need ? ' on' : ''}">${S.tierTxt[i]}</div>`).join('')
          : `<div class="v2sp-stier${n >= S.ids.length ? ' on' : ''}">${S.ids.length}${isEn ? 'pc' : '세트'}: ${S.txt}</div>`;
        return `<div class="v2sp-sec"><div class="v2sp-sh">🧩 ${esc(S.name)} <em>(${n}/${S.ids.length})</em></div>${lines}</div>`;
      }).join('');
    }
  }

  // 경매장 정보
  let aucHtml = '';
  if (spec.auc) {
    const a = spec.auc;
    aucHtml = `<div class="v2sp-auc">`
      + (a.seller ? `<div><span>${isEn ? 'Seller' : '판매자'}</span><b>${esc(a.seller)}</b></div>` : '')
      + (a.bid ? `<div><span>${isEn ? 'Current Bid' : '현재가'}</span><b>${aucG(a.bid)} (${a.bids || 0}${isEn ? ' bids' : '건'})</b></div>`
        : (a.start ? `<div><span>${isEn ? 'Start Price' : '시작가'}</span><b>${aucG(a.start)}</b></div>` : ''))
      + (a.buyout ? `<div><span>${isEn ? 'Buyout' : '즉시 구매'}</span><b>${aucG(a.buyout)}</b></div>` : '')
      + (a.ends ? `<div><span>${isEn ? 'Time Left' : '남은 시간'}</span><b>${aucLeft(a.ends)}</b></div>` : '')
      + `</div>`;
  }

  body.innerHTML = `<div class="v2sp-head r${rar}">`
    + `<div class="v2sp-ic r${rar}"><img src="${img}" alt=""></div>`
    + `<div class="v2sp-title">`
    + `<div class="v2sp-nm"><span class="r${rar}">${esc(it.name)}${calc.enh ? ' +' + calc.enh : ''}</span>${calc.ilv ? `<small class="v2sp-lv">Lv.${calc.ilv}</small>` : ''}</div>`
    + `<div class="v2sp-tags"><span class="tag r${rar}">${RARITY[rar] || ''}</span><span class="v2sp-sl">${SLOTNAME[it.slot] || ''}</span>${isSameEq ? `<span class="v2sp-eqb">✔ ${isEn ? 'Equipped' : '착용 중'}</span>` : ''}</div>`
    + `</div>`
    + `<button class="v2sp-x" data-v2sp="close" aria-label="Close">✕</button>`
    + `</div>`
    + `<div class="v2sp-body">`
    + cmpHtml
    + `<div class="v2sp-meta">${metaChips.join('')}</div>`
    + `<div class="v2sp-stats">${statRows.join('') || `<div class="v2sp-empty">${isEn ? 'No bonus stats' : '기본 능력치 없음'}</div>`}</div>`
    + refHtml
    + setHtml
    + (it.desc ? `<div class="v2sp-desc">💬 ${esc(it.desc)}</div>` : '')
    + aucHtml
    + `</div>`
    + `<div class="v2sp-foot">${v2SpecFooterBtns(pd, spec, it, isSameEq)}</div>`;

  m.hidden = false;
}

function v2SpecFooterBtns(pd, spec, it, isSameEq) {
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const closeBtn = `<button class="btn wh sm" data-v2sp="close">${isEn ? 'Close' : '닫기'}</button>`;
  if (spec.source === 'auc-browse' && spec.auc) {
    const a = spec.auc;
    if (a.mine) return `<span class="v2sp-tag">${isEn ? 'My Listing' : '내가 올린 물건'}</span>` + closeBtn;
    if (a.top) return `<span class="v2sp-tag top">${isEn ? 'Top Bidder' : '최고 입찰 중'}</span>` + closeBtn;
    const bidBtn = `<button class="btn pk sm" data-v2sp="aucBid" data-v="${a.id}">${isEn ? 'Bid' : '입찰'} (${aucG(a.min)})</button>`;
    const buyBtn = a.buyout ? `<button class="btn sm buy" data-v2sp="aucBuy" data-v="${a.id}">${isEn ? 'Buyout' : '즉시 구매'} (${aucG(a.buyout)})</button>` : '';
    return bidBtn + buyBtn + closeBtn;
  }
  if (spec.source === 'auc-sell' && spec.key) {
    return `<button class="btn pk sm" data-v2sp="aucSellSel" data-v="${spec.key}">${isEn ? 'List for Sale' : '판매 등록하기'}</button>` + closeBtn;
  }
  if ((spec.source === 'equip' || spec.source === 'bori') && spec.key && it && pd) {
    const grp = it.bori ? 'b' : 'h';
    if (isSameEq) {
      return `<button class="btn pk sm" data-v2sp="enhSel" data-v="${grp}:${it.slot}">🔨 ${isEn ? 'Enhance / Reforge' : '강화 · 재련하기'}</button>` + closeBtn;
    }
    let out = `<button class="btn pk sm" data-v2sp="equip" data-v="${spec.key}">${isEn ? 'Equip' : '장착하기'}</button>`;
    if (!it.start) out += `<button class="btn wh sm" data-v2sp="sell" data-v="${spec.key}">${isEn ? 'Sell' : '판매'} ${sellPrice(spec.key).toLocaleString()}G</button>`;
    if (typeof canDismantle === 'function' && canDismantle(spec.key)) {
      out += `<button class="btn wh sm" data-v2sp="dis" data-v="${spec.key}">${isEn ? 'Dismantle' : '분해'} +${stoneYield(spec.key)}💎</button>`;
    }
    return out + closeBtn;
  }
  return closeBtn;
}

/** 경매장 렌더링 훅: 모든 매물·판매·내 경매 카드에 클릭 시 상세스펙 팝업 연결 */
function aucRender() {
  __orig_aucRender();
  const body = $('#aucBody');
  if (!body || typeof AUC === 'undefined') return;
  const pd = typeof aucPd === 'function' ? aucPd() : G.pd;
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  V2_AUC_SPECS = [];

  const cards = [...body.querySelectorAll('.card.aucc')];
  let specs = [];
  if (AUC.tab === 'browse') {
    specs = (AUC.list || []).map(a => ({
      def: a.def, rar: a.rar, enh: a.enh || 0, ilv: a.ilv || 0, ref: a.ref || null, qty: a.qty || 0,
      source: 'auc-browse', auc: a
    }));
  } else if (AUC.tab === 'sell' && pd) {
    if (AUC.cat === 'enh') {
      specs = [{ def: 'stones', qty: pd.stones || 0, source: 'auc-sell' }];
    } else if (AUC.cat === 'gear') {
      const eqd = new Set([...Object.values(pd.eq || {}), ...Object.values(pd.beq || {})]);
      const keys = Object.keys(pd.inv || {})
        .filter(k => typeof tradableKey === 'function' && tradableKey(k) && !eqd.has(k))
        .sort((x, y) => ITEMS[y].rar - ITEMS[x].rar || ((pd.enh || {})[y] || 0) - ((pd.enh || {})[x] || 0));
      specs = keys.map(k => ({
        def: defOf(k), key: k, rar: ITEMS[k].rar,
        enh: (pd.enh || {})[k] || 0, ilv: (pd.ilv || {})[k] || 0, iexp: (pd.iexp || {})[k] || 0,
        ref: (pd.ref || {})[k] || null, source: 'auc-sell'
      }));
    }
  } else if (AUC.tab === 'mine') {
    const M = AUC.mine || {};
    const all = [...(M.selling || []), ...(M.bidding || []), ...(M.done || [])];
    specs = all.map(a => ({
      def: a.def, rar: a.rar, enh: a.enh || 0, ilv: a.ilv || 0, ref: a.ref || null, qty: a.qty || 0,
      source: 'auc-mine', auc: a
    }));
  }

  cards.forEach((card, idx) => {
    const sp = specs[idx];
    if (!sp) return;
    const regIdx = V2_AUC_SPECS.push(sp) - 1;
    card.setAttribute('data-v2auc-spec', String(regIdx));
    card.classList.add('v2auc-click');
    const nm = card.querySelector('.mid .nm');
    if (nm && !nm.querySelector('.v2auc-hint')) {
      const hint = document.createElement('span');
      hint.className = 'v2auc-hint';
      hint.textContent = isEn ? 'Inspect' : '스펙 보기';
      nm.appendChild(hint);
    }
  });

  if (!body.dataset.v2aucSpecBound) {
    body.dataset.v2aucSpecBound = '1';
    body.addEventListener('click', (ev) => {
      if (ev.target.closest('button, input, a, [data-auc]')) return;
      const card = ev.target.closest('.card.aucc[data-v2auc-spec]');
      if (!card) return;
      const sp = V2_AUC_SPECS[Number(card.getAttribute('data-v2auc-spec'))];
      if (sp) v2OpenItemSpec(sp);
    });
  }
}

// ---------- 10. 16비트 스토리북 일러스트 앨범 (메뉴 > 이야기) ----------
const V2_CH_THUMB = {
  1: { scenes: ['story/ch1_intro.jpg', 'story/ch1_end.jpg'], tag: '에버랜드', tagEn: 'Everland' },
  2: { scenes: ['story/ch2_day.jpg', 'story/ch2_day.jpg', 'story/ch2_night.jpg', 'story/ch2_night.jpg'], tag: '바다낚시터', tagEn: 'Sea Pier' },
  3: { scenes: ['story/ch3_day.jpg', 'story/ch3_day.jpg', 'story/ch3_day.jpg', 'story/ch3_night.jpg', 'story/ch3_night.jpg'], tag: '야구장', tagEn: 'Stadium' },
  4: { scenes: ['story/ch4_studio.jpg', 'story/ch4_studio.jpg', 'story/ch4_studio.jpg', 'story/ch4_wedding.jpg', 'story/ch4_wedding.jpg'], tag: '결혼식', tagEn: 'Wedding' },
  5: { scenes: ['story/ch5_shop.jpg', 'story/ch5_shop.jpg', 'story/ch5_shop.jpg', 'story/ch5_home.jpg', 'story/ch5_home.jpg'], tag: '꿈속', tagEn: 'Dream' },
  6: { scenes: ['story/ch6_paris.jpg', 'story/ch6_paris.jpg', 'story/ch6_paris.jpg', 'story/ch6_florence.jpg', 'story/ch6_florence.jpg', 'story/ch6_florence.jpg'], tag: '유럽여행', tagEn: 'Europe' }
};

function replayHtml(pd) {
  if (typeof REPLAY === 'undefined') return __orig_replayHtml(pd);
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  let totalOpen = 0, totalAll = 0;
  const sections = REPLAY.map(ch => {
    const open = ch.c === 1 || chOpen(pd, ch.c) || ch.list.some(it => it[2](pd));
    if (!open) return '';
    let got = 0;
    const th = V2_CH_THUMB[ch.c] || V2_CH_THUMB[1];
    const cards = ch.list.map((it, i) => {
      totalAll++;
      const ok = it[2](pd);
      if (ok) { got++; totalOpen++; }
      const kind = i === 0 ? 'PROLOGUE' : (i === ch.list.length - 1 ? 'ENDING' : `SCENE ${i}`);
      const pool = th.scenes;
      const imgRel = i === ch.list.length - 1 ? pool[pool.length - 1] : pool[Math.min(i, pool.length - 1)];
      const playTxt = isEn ? 'Watch Story' : '이야기 다시보기';
      const lockTxt = isEn ? 'Undiscovered Story' : '아직 만나지 못한 이야기';
      return `<button class="v2scard${ok ? '' : ' lock'}" data-m="replay" data-v="${ch.c}:${i}" ${ok ? '' : 'disabled'}>`
        + `<div class="v2sth"><img src="${v2Url(imgRel)}" alt=""><em>${kind}</em><i class="v2splay">${ok ? '▶' : '🔒'}</i></div>`
        + `<div class="v2sinfo"><b>${esc(it[0])}</b><small>${ok ? playTxt : lockTxt}</small></div></button>`;
    }).join('');
    const pct = Math.round(got / Math.max(1, ch.list.length) * 100);
    return `<div class="v2ssec"><div class="v2shd"><div><span class="v2stag">${isEn ? th.tagEn : th.tag}</span><b>${esc(ch.name)}</b></div><small>${got} / ${ch.list.length}</small></div>`
      + `<div class="v2sprog"><i style="width:${pct}%"></i></div><div class="v2sgrid">${cards}</div></div>`;
  }).join('');
  const hdTitle = isEn ? '📖 Heesu & Bori Story Album' : '📖 희수와 보리의 이야기 앨범';
  const hdSub = isEn ? 'Replay unlocked chapters with 16-bit storybook illustrations' : '모험의 명장면을 16비트 스토리북 일러스트와 함께 다시 감상하세요';
  return `<div class="v2salbum-hd"><div><b>${hdTitle}</b><small>${hdSub}</small></div><span>${totalOpen} / ${Math.max(1, totalAll)}</span></div>` + sections;
}

// ---------- 11. 자연스러운 컷신 연출 (억지 팝업 컷인 제거 · 상단 슬림 진행 바 + 16비트 초상화 대화창만 깔끔하게!) ----------
const V2_CUTIN = { active: false };

function v2EnsureCinemaDom() {
  if (!$('#v2CinemaTop')) {
    const top = document.createElement('div');
    top.id = 'v2CinemaTop';
    top.hidden = true;
    top.innerHTML = `<div class="v2ct-l"><span class="v2ct-badge">📖 STORY</span><b id="v2CinemaTitle">희수와 보리의 이야기</b></div><div id="v2CinemaDots" class="v2ct-dots"></div>`;
    document.body.appendChild(top);
  }
}

function v2SetCinema(on) {
  v2EnsureCinemaDom();
  const top = $('#v2CinemaTop');
  V2_CUTIN.active = !!on;
  if (top) top.hidden = !on;
  if (on) {
    const isEn = typeof LANG !== 'undefined' && LANG === 'en';
    if ($('#v2CinemaTitle')) $('#v2CinemaTitle').textContent = isEn ? "Heesu & Bori's Story" : '희수와 보리의 이야기';
    v2UpdateCinemaDots();
  }
}

function v2UpdateCinemaDots() {
  const dots = $('#v2CinemaDots');
  if (!dots) return;
  if (G.state === 'cut' && typeof CUT !== 'undefined' && CUT.steps) {
    const n = Math.min(10, CUT.steps.length);
    const cur = Math.min(n - 1, Math.max(0, CUT.i));
    dots.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i === cur ? 'on' : i < cur ? 'done' : ''}"></i>`).join('');
  } else {
    dots.innerHTML = '<i class="on"></i>';
  }
}

/** 이야기 컷신 36개 장면 전체 — 1280x720 고해상도 무인(캐릭터 중복 0%) 16비트 배경 + 포컬(cx) + 분위기 틴트/파티클 */
const V2_SCENE_CFG = {
  park:     { img: 'maps/park.jpg',      cx: 0.62, ko: '에버랜드 광장',      en: 'Everland Plaza',     fx: 'sun' },
  gate:     { img: 'maps/park.jpg',      cx: 0.62, ko: '에버랜드 정문',      en: 'Everland Gate',      tint: 'rgba(34,14,48,0.32)', fx: 'storm' },
  escape:   { img: 'maps/park.jpg',      cx: 0.56, ko: '에버랜드 탈출',      en: 'Everland Escape',    tint: 'rgba(255,146,72,0.20)', fx: 'warm' },
  home:     { img: 'story/ch1_home.jpg', cx: 0.50, ko: '희수네 집',          en: 'Heesu’s Home',       fx: 'warm' },
  ep2home:  { img: 'story/ch1_home.jpg', cx: 0.50, ko: '희수네 집',          en: 'Heesu’s Home',       fx: 'warm' },
  e2lake:   { img: 'maps/sea.jpg',       cx: 0.50, ko: '반짝이는 호수',      en: 'Sparkling Lake',     fx: 'water' },
  stars:    { img: 'maps/sea.jpg',       cx: 0.50, ko: '별빛 밤하늘',        en: 'Starry Night Sky',   tint: 'rgba(10,16,46,0.52)', fx: 'stars' },
  lot:      { img: 'maps/sea.jpg',       cx: 0.38, ko: '바다낚시터 주차장',  en: 'Pier Parking Lot',   fx: 'sun' },
  sea:      { img: 'maps/sea.jpg',       cx: 0.50, ko: '바다낚시터 부두',    en: 'Sea Fishing Pier',   fx: 'water' },
  seaS:     { img: 'maps/sea.jpg',       cx: 0.56, ko: '노을빛 바닷가',      en: 'Sunset Sea Pier',    tint: 'rgba(248,128,62,0.24)', fx: 'warm' },
  seaN:     { img: 'maps/sea.jpg',       cx: 0.50, ko: '밤바다 낚시터',      en: 'Night Sea Pier',     tint: 'rgba(12,22,58,0.42)', fx: 'stars' },
  rocks:    { img: 'maps/sea.jpg',       cx: 0.62, ko: '파도 치는 갯바위',   en: 'Rocky Shore',        tint: 'rgba(14,26,56,0.34)', fx: 'water' },
  pgate:    { img: 'maps/stadium.jpg',   cx: 0.50, ko: '야구장 매표소',      en: 'Stadium Gate',       fx: 'sun' },
  pfood:    { img: 'maps/stadium.jpg',   cx: 0.44, ko: '야구장 먹거리 존',   en: 'Stadium Food Zone',  tint: 'rgba(255,196,120,0.12)', fx: 'warm' },
  pstand:   { img: 'maps/stadium.jpg',   cx: 0.56, ko: '사직 야구장 관중석', en: 'Stadium Stands',     fx: 'sun' },
  prain:    { img: 'maps/stadium.jpg',   cx: 0.50, ko: '빗속의 야구장',      en: 'Rainy Ballpark',     tint: 'rgba(16,24,52,0.38)', fx: 'rain' },
  pwin:     { img: 'maps/stadium.jpg',   cx: 0.50, ko: '승리의 야구장',      en: 'Victory Stadium',    tint: 'rgba(24,18,52,0.26)', fx: 'confetti' },
  whall:    { img: 'maps/wedding.jpg',   cx: 0.50, ko: '웨딩홀 로비',        en: 'Wedding Hall',       fx: 'petals' },
  wdress:   { img: 'maps/wedding.jpg',   cx: 0.42, ko: '드레스 피팅룸',      en: 'Bridal Boutique',    tint: 'rgba(255,224,236,0.14)', fx: 'petals' },
  wstudio:  { img: 'maps/wedding.jpg',   cx: 0.58, ko: '웨딩 스튜디오',      en: 'Wedding Studio',     tint: 'rgba(255,240,210,0.12)', fx: 'warm' },
  wselect:  { img: 'maps/garden.jpg',    cx: 0.50, ko: '셀렉 스튜디오',      en: 'Photo Selection',    fx: 'petals' },
  wwed:     { img: 'maps/wedding.jpg',   cx: 0.50, ko: '화창한 결혼식장',    en: 'Wedding Ceremony',   fx: 'petals' },
  kroom:    { img: 'story/ch1_home.jpg', cx: 0.50, ko: '신혼여행 전날 밤',   en: 'Night Before Trip',  tint: 'rgba(18,16,46,0.38)', fx: 'stars' },
  kdream:   { img: 'maps/alley.jpg',     cx: 0.50, ko: '어린 시절의 꿈',     en: 'Childhood Dream',    tint: 'rgba(255,204,242,0.22)', fx: 'dream' },
  kalley:   { img: 'maps/alley.jpg',     cx: 0.46, ko: '추억의 동네 골목',   en: 'Old Neighborhood',   fx: 'warm' },
  kshop:    { img: 'maps/alley.jpg',     cx: 0.72, ko: '아빠의 목공소',      en: 'Dad’s Woodshop',     tint: 'rgba(255,210,148,0.12)', fx: 'warm' },
  klot:     { img: 'maps/alley.jpg',     cx: 0.48, ko: '동네 공터 놀이터',   en: 'Old Playground',     fx: 'warm' },
  kdusk:    { img: 'maps/alley.jpg',     cx: 0.54, ko: '해 질 녘 골목길',    en: 'Dusk Alley',         tint: 'rgba(220,96,48,0.26)', fx: 'warm' },
  kmorn:    { img: 'story/ch1_home.jpg', cx: 0.50, ko: '눈부신 아침',        en: 'Bright Morning',     tint: 'rgba(255,244,210,0.16)', fx: 'sun' },
  tairport: { img: 'maps/europe.jpg',    cx: 0.58, ko: '국제공항 출국장',    en: 'Departure Gate',     tint: 'rgba(190,224,255,0.14)', fx: 'sun' },
  tplane:   { img: 'maps/europe.jpg',    cx: 0.42, ko: '구름 위 비행기',     en: 'Above the Clouds',   tint: 'rgba(120,192,255,0.28)', fx: 'sun' },
  tlondon:  { img: 'maps/europe.jpg',    cx: 0.56, ko: '안개 낀 런던 거리',  en: 'London Streets',     tint: 'rgba(36,52,82,0.28)', fx: 'rain' },
  tparis:   { img: 'maps/garden.jpg',    cx: 0.50, ko: '낭만의 파리',        en: 'Romantic Paris',     tint: 'rgba(255,214,232,0.14)', fx: 'petals' },
  tflor:    { img: 'maps/europe.jpg',    cx: 0.58, ko: '노을빛 피렌체',      en: 'Sunset Florence',    tint: 'rgba(244,132,68,0.24)', fx: 'warm' },
  trome:    { img: 'maps/europe.jpg',    cx: 0.46, ko: '로마 콜로세움 광장', en: 'Rome Colosseum',     fx: 'sun' },
  thome:    { img: 'story/ch1_home.jpg', cx: 0.50, ko: '그리운 우리 집',     en: 'Sweet Home',         fx: 'warm' }
};

function v2DrawStoryBackdrop(SW, SH, gy, T, scene, A) {
  const cfg = V2_SCENE_CFG[scene];
  if (!cfg) return false;
  const im = v2Img(cfg.img);
  if (!im) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // 16:9 풀블리드 커버 렌더링 (장면별 포컬 cx 기준 왜곡 없이 꽉 채움)
  const ar = im.naturalWidth / im.naturalHeight;
  let dw = SW, dh = SW / ar;
  if (dh < SH) { dh = SH; dw = SH * ar; }
  const cx = typeof cfg.cx === 'number' ? cfg.cx : 0.5;
  const dx = clamp(SW / 2 - dw * cx, SW - dw, 0);
  const dy = (SH - dh) / 2;
  ctx.drawImage(im, dx, dy, dw, dh);

  // 장면별 분위기 틴트
  if (cfg.tint) {
    ctx.fillStyle = cfg.tint;
    ctx.fillRect(0, 0, SW, SH);
  }
  // 캐릭터 발밑 가독성·입체감을 위한 부드러운 하단 그라데이션 & 시네마틱 비네팅
  const fg = ctx.createLinearGradient(0, gy - 26, 0, SH);
  fg.addColorStop(0, 'rgba(32, 18, 10, 0)');
  fg.addColorStop(0.55, 'rgba(32, 18, 10, 0.16)');
  fg.addColorStop(1, 'rgba(24, 13, 6, 0.42)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, gy - 26, SW, SH - (gy - 26));

  // 장면별 살아있는 환경 파티클 (비·꽃잎·별빛·햇살·폭죽)
  if (cfg.fx === 'rain' || cfg.fx === 'storm') {
    ctx.strokeStyle = 'rgba(206, 232, 255, 0.45)';
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 24; i++) {
      const rx = ((i * 31 + T * 48) % (SW + 30)) - 15;
      const ry = ((i * 23 + T * 135) % (SH + 20)) - 10;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3.5, ry + 11); ctx.stroke();
    }
  } else if (cfg.fx === 'petals') {
    for (let i = 0; i < 14; i++) {
      const px = ((i * 29 + T * 12) % (SW + 20)) - 10;
      const py = ((i * 19 + T * 14) % SH);
      ctx.fillStyle = i % 2 ? 'rgba(255, 186, 214, 0.85)' : 'rgba(255, 232, 242, 0.85)';
      ctx.beginPath(); ctx.ellipse(px, py, 2.2, 1.1, T * 2 + i, 0, Math.PI * 2); ctx.fill();
    }
  } else if (cfg.fx === 'stars' || cfg.fx === 'dream') {
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 37) % 94) / 100 * SW + SW * 0.03;
      const sy = ((i * 17) % 45) / 100 * SH + SH * 0.05;
      const a = 0.35 + 0.55 * Math.sin(T * 3 + i * 1.7);
      ctx.fillStyle = cfg.fx === 'dream' ? `rgba(255,214,248,${a})` : `rgba(255,246,196,${a})`;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  } else if (cfg.fx === 'confetti') {
    const cols = ['#ff6b8b', '#ffd84a', '#6fe0a0', '#6fb8ff'];
    for (let i = 0; i < 18; i++) {
      const cx = ((i * 27 + Math.sin(T * 2 + i) * 12) % SW + SW) % SW;
      const cy = ((i * 17 + T * 22) % SH);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(cx, cy, 2, 1.5);
    }
  } else {
    for (let i = 0; i < 10; i++) {
      const mx = ((i * 41 + T * 5) % SW);
      const my = ((i * 23 + Math.sin(T * 1.4 + i) * 6) % (SH * 0.75));
      ctx.fillStyle = `rgba(255,248,214,${0.2 + 0.25 * Math.sin(T * 2.5 + i)})`;
      ctx.fillRect(mx, my, 1.6, 1.6);
    }
  }
  ctx.restore();
  return true;
}

function drawActors(A, mid, gy, T) {
  if (A.balloon) {
    v2DrawPng('mons/balloon_0.png', mid + A.balloon.x * CUTK, gy + A.balloon.y + 12, 22);
  }
  if (A.mons) {
    for (const m of A.mons) {
      const p = clamp((T - m.t0) * 4, 0, 1); if (p <= 0) continue;
      const spec = V2_MON_ANIM[m.type] || V2_BOSS_ANIM[m.type];
      const by = gy + m.y - Math.abs(Math.sin(T * 3 + m.x)) * 3 - (1 - p) * 10;
      shadow(mid + m.x * CUTK, gy + m.y, spec && spec.boss ? 22 : 10);
      if (spec) {
        const frames = spec.frames || spec.framesA;
        // 보스는 이미 54~64px 풀스케일이므로 V1 컷신 sc(2.2)를 중복 곱하지 않고 균형 잡힌 54~60px로 렌더!
        const drawH = spec.boss ? Math.min(62, spec.h * 0.96) : spec.h * (m.sc || 1);
        v2DrawPng(frames[Math.floor(T * 4) % frames.length], mid + m.x * CUTK, by, drawH, { alpha: p, white: p < 0.6 });
      } else {
        drawSpr(monSpr(m.type), mid + m.x * CUTK, by, { alpha: p, white: p < 0.6, scale: m.sc || 1 });
      }
    }
  }
  if (A.hus) {
    const hx = mid + A.hus.x * CUTK; shadow(hx, gy, 12);
    if (!v2DrawPng('bosses/hus.png', hx, gy, 32)) {
      drawSpr(A.hus.tux ? husTuxSpr() : husSpr(), hx, gy);
    }
  }
  if (A.bori && A.bori.x < 400) {
    const bx = mid + A.bori.x * CUTK, by = gy + (A.bori.y || 2); shadow(bx, by, 7);
    drawBoriAt(bx, by, A.bori.pose, A.bori.face || 1, T, { pant: A.bori.pant, jump: A.bori.jump ? Math.round(Math.abs(Math.sin(T * 9)) * 4) : 0 });
  }
  if (A.leash && A.hee && A.bori) pxLine(mid + A.hee.x * CUTK + 5, gy - 7, mid + A.bori.x * CUTK - 3, gy + (A.bori.y || 2) - 6, '#e8414f');
  if (A.hee) {
    const hx = mid + A.hee.x * CUTK + (A.hee.shake ? Math.round(Math.sin(T * 50)) : 0), hy = gy + (A.hee.y || 0);
    if (A.aura) { for (let i = 0; i < 10; i++) { const a = T * 2 + i * 0.63, r = 10 + Math.sin(T * 5 + i) * 2; fr(hx + Math.cos(a) * r, hy - 10 + Math.sin(a) * r * 0.9, 2, 2, i % 2 ? '#b45cff' : '#ff7ab8'); } }
    shadow(hx, hy, 12);
    drawHeeAt(hx, hy, A.hee.pose, A.hee.dir, T, { job: A.hee.wed ? 'bride' : v2ActiveJob(), kid: !!A.hee.kid });
    if (A.hee.sweat) { fr(hx + 7, hy - 24, 2, 3, '#7ec8ff'); fr(hx + 7, hy - 25, 1, 1, '#7ec8ff'); }
  }
}

function playCut(steps, onEnd) {
  if ($('#title')) $('#title').hidden = true;
  v2SetCinema(true);
  __orig_playCut(steps, onEnd);
}

function endCut() {
  v2SetCinema(false);
  __orig_endCut();
}

function renderCut() {
  const A = CUT.A;
  const sc = CUT.scene || 'park';
  const cfg = V2_SCENE_CFG[sc];
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  if (V2_CUTIN.active) {
    const ct = $('#v2CinemaTitle');
    const wantTitle = cfg ? (isEn ? cfg.en : cfg.ko) : (isEn ? "Heesu & Bori's Story" : '희수와 보리의 이야기');
    if (ct && ct.textContent !== wantTitle) ct.textContent = wantTitle;
    v2UpdateCinemaDots();
  }

  // V2 16비트 스토리 맵이 존재하면 V1 평면 사각형 배경 대신 풀블리드 16비트 일러스트 씬으로 렌더링!
  if (cfg && v2Img(cfg.img)) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const CS = cutScale(), SW = cv.width / CS, SH = cv.height / CS;
    ctx.setTransform(CS, 0, 0, CS, 0, 0);
    const mid = Math.round(SW / 2), gy = Math.round(SH * 0.62), T = G.time;
    setCUTK(clamp(SW / 220, 0.6, 1));
    v2DrawStoryBackdrop(SW, SH, gy, T, sc, A);
    drawActors(A, mid, gy, T);
    for (const ch of CHAPTERS) if (ch && ch.cut && ch.cut.actors) ch.cut.actors(A, mid, gy, T);
    if ((A.b2 || A.cat || A.fish) && typeof e2DrawActors === 'function') e2DrawActors(A, mid, gy, T);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cw = cv.width, ch = cv.height;
    if (A.dark) { ctx.fillStyle = `rgba(38,14,48,${A.dark * 0.28})`; ctx.fillRect(0, 0, cw, ch); }
    if (A.dim) { ctx.fillStyle = `rgba(8,10,30,${A.dim * 0.58})`; ctx.fillRect(0, 0, cw, ch); }
    if (A.dream) {
      const a = A.dream * (0.48 + Math.sin(G.time * 1.5) * 0.08);
      const vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.22, cw / 2, ch / 2, Math.max(cw, ch) * 0.65);
      vg.addColorStop(0, 'rgba(255,220,250,0)');
      vg.addColorStop(0.6, `rgba(230,170,240,${a * 0.32})`);
      vg.addColorStop(1, `rgba(255,210,245,${a})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
    }
    if (A.haze) { ctx.fillStyle = `rgba(255,246,255,${Math.min(1, A.haze)})`; ctx.fillRect(0, 0, cw, ch); }
    if (A.sign) { const x = (mid + 36 * CUTK) * CS, y = (gy + 6 - 54 + 5) * CS; txt(tt('story/story.1'), x, y, CS * 6, '#e8414f', '#ffffff'); }
    if (A.hee && A.hee.alert) { const x = (mid + A.hee.x * CUTK) * CS, y = (gy - 30) * CS; txt('!', x, y - Math.abs(Math.sin(G.time * 8)) * CS * 2, CS * 10, '#ff4d6d', '#ffffff'); }
    if (A.aura) {
      const a = 0.16 + Math.sin(G.time * 4) * 0.06;
      const vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
      vg.addColorStop(0, 'rgba(120,30,160,0)');
      vg.addColorStop(1, `rgba(120,30,160,${a + 0.2})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
    }
    if (CUT.light > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, CUT.light)})`; ctx.fillRect(0, 0, cw, ch); }
    return;
  }
  __orig_renderCut();
}

function dialog(lines, cb) {
  __orig_dialog(lines, cb);
}

function nextLine() {
  __orig_nextLine();
}

// ---------- 12. HUD & 로비 UI 패치 ----------
function v2EnsureDom() {
  v2EnsureCinemaDom();
  const bars = $('#hudL .bars');
  if (bars && !$('#v2SubSlots')) {
    const sub = document.createElement('div');
    sub.id = 'v2SubSlots';
    sub.innerHTML = `<span class="v2ms"><img id="v2WpnMini" src="${v2Url('ui/churro.png')}" alt=""></span><span class="v2gmini"><img src="${v2Url('ui/coin.png')}" alt=""><b id="v2GoldMini">0</b></span>`;
    bars.appendChild(sub);
  }
  if (!$('#v2MinimapWrap')) {
    const wrap = document.createElement('div');
    wrap.id = 'v2MinimapWrap';
    wrap.hidden = true;
    wrap.innerHTML = '<canvas id="v2Minimap" width="96" height="70"></canvas>';
    document.body.appendChild(wrap);
  }
}

function v2DrawMinimap() {
  const wrap = $('#v2MinimapWrap'), mc = $('#v2Minimap');
  if (!wrap || !mc || wrap.hidden || !G.world || !G.P) return;
  const W = G.world, g = mc.getContext('2d'), mw = mc.width, mh = mc.height;
  const sx = mw / W.W, sy = mh / W.H;
  const mapRel = v2MapRelForWorld(W);
  const mapIm = v2Img(mapRel);
  if (mapIm) {
    const crop = v2WorldMapCrop(mapRel, W, mapIm);
    g.imageSmoothingEnabled = true;
    g.drawImage(mapIm, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, mw, mh);
    g.fillStyle = W.dark ? 'rgba(14, 22, 52, 0.32)' : 'rgba(32, 20, 12, 0.14)';
    g.fillRect(0, 0, mw, mh);
  } else {
    g.imageSmoothingEnabled = false;
    g.fillStyle = V2_PARK_THEMES[W.theme] ? '#76b355' : '#4a684a';
    g.fillRect(0, 0, mw, mh);
    g.fillStyle = '#decba8';
    g.fillRect(Math.round((W.W / 2 - 56) * sx), 3, Math.round(112 * sx), mh - 6);
    g.fillRect(3, Math.round((W.H * 0.44 - 38) * sy), mw - 6, Math.round(76 * sy));
  }
  g.imageSmoothingEnabled = false;
  if (W.gate) {
    g.fillStyle = G.exitOpen ? '#ffd84a' : '#ff9bc0';
    g.fillRect(Math.round(W.gate.x * sx) - 4, Math.max(1, Math.round(W.gate.y * sy) - 2), 8, 4);
  }
  for (const e of G.enemies) {
    if (e.dead) continue;
    g.fillStyle = '#3b2518';
    const sz = e.boss ? 6 : 3;
    g.fillRect(Math.round(e.x * sx - sz / 2) - 1, Math.round(e.y * sy - sz / 2) - 1, sz + 2, sz + 2);
    g.fillStyle = e.boss ? '#ff3355' : '#ff7ab2';
    g.fillRect(Math.round(e.x * sx - sz / 2), Math.round(e.y * sy - sz / 2), sz, sz);
  }
  if (G.bori && !G.bori.hidden) {
    g.fillStyle = '#3b2518'; g.fillRect(Math.round(G.bori.x * sx) - 2, Math.round(G.bori.y * sy) - 2, 5, 5);
    g.fillStyle = '#f2b05e'; g.fillRect(Math.round(G.bori.x * sx) - 1, Math.round(G.bori.y * sy) - 1, 3, 3);
  }
  const px = Math.round(G.P.x * sx), py = Math.round(G.P.y * sy);
  g.fillStyle = '#3b2518'; g.fillRect(px - 3, py - 3, 7, 7);
  g.fillStyle = '#ffd84a'; g.fillRect(px - 2, py - 2, 5, 5);
  g.fillStyle = '#ffffff'; g.fillRect(px - 1, py - 1, 2, 2);
}

function showHUD(on) {
  v2EnsureDom();
  if (typeof v2EnsureDashControls === 'function') v2EnsureDashControls();
  __orig_showHUD(on);
  const mw = $('#v2MinimapWrap'); if (mw) mw.hidden = !on;
}

/** 직업 스킬 버튼(#bJob)이 실제 전직(jobOf)과 항상 100% 일치하도록 보정 (코디 오버라이드와 완전 분리!) */
function v2SyncJobSkillBtn(pd) {
  const src = pd || (typeof G !== 'undefined' ? G.pd : null);
  const bJob = $('#bJob');
  if (!bJob || !src || typeof jobOf !== 'function' || typeof JOBS === 'undefined' || typeof JOB_SK === 'undefined') return;
  const rj = jobOf(src);
  if (!rj || !JOBS[rj] || !JOB_SK[rj]) return;
  const wantSm = JOB_SK[rj].short;
  const sm = bJob.querySelector('small');
  if (sm && sm.textContent !== wantSm) sm.textContent = wantSm;
  const im = bJob.querySelector('img');
  const wantSrc = v2Url(`jobs/${rj}/portrait.png`);
  if (im && im.getAttribute('src') !== wantSrc) im.src = wantSrc;
  bJob.style.setProperty('--jc', JOBS[rj].color);
}

/** 인게임 보스 체력바(#bossBar)에 16비트 보스 초상화 메달리온 + HP% 표시 주입 */
let V2_LAST_BOSS_KEY = '';
function v2SyncBossBar() {
  const bar = $('#bossBar');
  if (!bar || bar.hidden) return;
  const b = (typeof G !== 'undefined' && G.boss && !G.boss.dead) ? G.boss : null;
  if (!b) return;
  let wrap = bar.querySelector('.v2bb-row');
  if (!wrap) {
    const nm = $('#bossName');
    const bb = bar.querySelector('.bb');
    wrap = document.createElement('div');
    wrap.className = 'v2bb-row';
    wrap.innerHTML = `<div class="v2bb-av"><img id="v2BossThumb" alt=""></div><div class="v2bb-col"><div class="v2bb-top"><span class="v2bb-crown">👑</span><span class="v2bb-nm-slot"></span><span id="v2BossPct">100%</span></div><div class="v2bb-bar-slot"></div></div>`;
    bar.innerHTML = '';
    bar.appendChild(wrap);
    if (nm) wrap.querySelector('.v2bb-nm-slot').appendChild(nm);
    if (bb) wrap.querySelector('.v2bb-bar-slot').appendChild(bb);
  }
  const spr = b.m && b.m.spr;
  const key = (typeof b.id === 'string' && b.id) ? b.id : (spr || 'boss4');
  const th = $('#v2BossThumb');
  if (th && (key !== V2_LAST_BOSS_KEY || !th.getAttribute('src'))) {
    V2_LAST_BOSS_KEY = key;
    th.src = raidBossURL(key);
  }
  const pctEl = $('#v2BossPct');
  if (pctEl) {
    const pct = b.raidDone ? 'CLEAR!' : (b.maxHp > 0 ? Math.max(0, Math.ceil(b.hp / b.maxHp * 100)) + '%' : '0%');
    if (pctEl.textContent !== pct) pctEl.textContent = pct;
  }
}

function setHudImages() {
  v2EnsureDom();
  __orig_setHudImages();
  if ($('#pfImg')) $('#pfImg').src = faceURL('hee');
  if ($('#boriImg')) $('#boriImg').src = faceURL('bori');
  if ($('#atkImg')) $('#atkImg').src = v2Url('ui/sword.png');
  const s1 = $('#bS1 img'); if (s1) s1.src = v2Url('ui/dash.png');
  const s2 = $('#bS2 img'); if (s2) s2.src = v2Url('ui/paw.png');
  const s3 = $('#bS3 img'); if (s3) s3.src = v2Url('ui/churro.png');
  if (typeof v2SyncUltBtn === 'function') v2SyncUltBtn(G.pd);
  else { const ult = $('#bULT img'); if (ult) ult.src = v2Url('ui/magic.png'); }
  const wm = $('#v2WpnMini');
  if (wm && G.pd) {
    const w = G.pd.eq && G.pd.eq.weapon;
    wm.src = (!w || w === 'fist' || w === 'churros') ? v2Url('ui/churro.png') : itemURL(w);
  }
  v2SyncJobSkillBtn(G.pd);
}

function updateHUD() {
  __orig_updateHUD();
  const gm = $('#v2GoldMini');
  if (gm && G.pd) gm.textContent = hudGold(G.pd.gold);
  const hpi = $('#bHP img'); if (hpi && !hpi.src.includes('hp_pot.png')) hpi.src = v2Url('ui/hp_pot.png');
  const mpi = $('#bMP img'); if (mpi && !mpi.src.includes('mp_pot.png')) mpi.src = v2Url('ui/mp_pot.png');
  v2SyncJobSkillBtn(G.pd);
  if (typeof v2SyncUltBtn === 'function') v2SyncUltBtn(G.pd);
  v2SyncBossBar();
  if (typeof v2UpdateDashHud === 'function') v2UpdateDashHud();
}

/** V2 로비는 자체 비대칭 게임 레이아웃을 쓰므로 V1의 titleLayout 간섭을 비활성화 */
function titleLayout() {
  const R0 = $('#tsideR');
  if (R0) { R0.style.transform = ''; R0.style.top = ''; R0.classList.remove('tight'); }
  const h1 = $('.ttl h1');
  if (h1) h1.style.fontSize = '';
}

function showTitle() {
  v2EnsureDom();
  v2SetCinema(false);
  __orig_showTitle();
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const pImg = $('.tprof img');
  if (pImg) pImg.src = faceURL('hee');
  const prof = $('.tprof');
  if (prof) prof.onclick = () => { if (typeof audioInit === 'function') audioInit(); if (typeof sfx === 'function') sfx('select'); lobbyMenu('equip'); };
  const h1 = $('.ttl h1');
  if (h1 && !$('#v2Badge')) {
    const b = document.createElement('span');
    b.id = 'v2Badge';
    b.textContent = 'V2';
    h1.appendChild(b);
  }
  const tcur = $('#tbar .tcur');
  if (tcur && !$('#v2SwitchV1')) {
    const a = document.createElement('a');
    a.id = 'v2SwitchV1';
    a.href = '../';
    a.textContent = '← V1';
    tcur.appendChild(a);
  } else if (!$('#v2SwitchV1') && $('#tbar')) {
    const a = document.createElement('a');
    a.id = 'v2SwitchV1';
    a.href = '../';
    a.textContent = '← V1';
    $('#tbar').appendChild(a);
  }

  // 센터 모달형 모드 보드(#tsheet) 각 헤더에 닫기(✕) 버튼 추가
  for (const hd of document.querySelectorAll('#tsheet .tsh')) {
    if (!hd.querySelector('.v2sh-x')) {
      const xb = document.createElement('button');
      xb.className = 'v2sh-x';
      xb.type = 'button';
      xb.textContent = '✕';
      xb.onclick = () => { if (typeof sfx === 'function') sfx('select'); sheetShow(''); };
      hd.appendChild(xb);
    }
  }

  // 로비 좌측 원탭 퀵-숏컷 리본 (#v2LobbyLeft) — 랭킹 · 광장 · 이야기 · 출석 바로가기!
  const titleEl = $('#title');
  let leftRail = $('#v2LobbyLeft');
  const saved = hasSave() ? loadGame() : null;
  if (titleEl && saved) {
    if (!leftRail) {
      leftRail = document.createElement('div');
      leftRail.id = 'v2LobbyLeft';
      titleEl.appendChild(leftRail);
    }
    const dn = typeof dailyClaimable === 'function' ? dailyClaimable(saved) : 0;
    leftRail.innerHTML = `<button class="v2lq" data-lq="rank"><img src="${v2Url('ui/trophy.png')}" alt=""><span>${isEn ? 'Rank' : '랭킹'}</span></button>`
      + `<button class="v2lq" data-lq="plaza"><img src="${v2Url('ui/chat.png')}" alt=""><span>${isEn ? 'Plaza' : '광장'}</span></button>`
      + `<button class="v2lq" data-lq="story"><img src="${v2Url('ui/bubble.png')}" alt=""><span>${isEn ? 'Story' : '이야기'}</span></button>`
      + `<button class="v2lq" data-lq="daily"><img src="${v2Url('ui/cal.png')}" alt=""><span>${isEn ? 'Daily' : '출석'}</span>${dn ? `<em class="v2rdot"></em>` : ''}</button>`
      + `<button class="v2lq" data-lq="studio"><img src="${v2Url('ui/heart.png')}" alt=""><span>${isEn ? 'Dress-Up' : '코디'}</span></button>`;
    leftRail.onclick = (ev) => {
      const b = ev.target.closest('[data-lq]');
      if (!b) return;
      if (typeof audioInit === 'function') audioInit();
      if (typeof sfx === 'function') sfx('select');
      const k = b.dataset.lq;
      if (k === 'rank' && typeof rankOpen === 'function') rankOpen('title');
      else if (k === 'plaza' && typeof plazaOpen === 'function') plazaOpen();
      else if (k === 'story') lobbyMenu('story');
      else if (k === 'daily' && typeof dailyOpen === 'function') dailyOpen();
      else if (k === 'studio') lobbyMenu('studio');
    };
  } else if (leftRail) {
    leftRail.remove();
  }
  if (typeof v2SyncPetBar === 'function') v2SyncPetBar();
}
