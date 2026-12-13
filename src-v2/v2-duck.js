// ===================== 희수와 보리 V2 전용 덕질 시스템 (코디 · 오라 · 보리 돌보기 · 폴라로이드 스튜디오) =====================
// - V1 세이브 스키마(heesu_bori_save_v1) 및 Supabase DB를 전혀 건드리지 않고 V2 전용 로컬 키(hb_v2_duck_v1)에 영구 저장
// - 희수 외형 코디(스탯 유지 룩 오버라이드) + 5종 실시간 오라 파티클 + 보리 소품 5종 + 보리 애칭 이름표
// - 로비 인터랙티브 보리 돌보기(쓰다듬기 · 간식 · 공놀이 · 친밀도 Lv) + 16비트 폴라로이드 포토카드 PNG 촬영/저장

const V2_DUCK_KEY = 'hb_v2_duck_v1';

const V2_DUCK_OUTFITS = [
  { id: 'auto',   ko: '내 전직 자동', en: 'Auto (Job)',  img: 'portraits/hee.png' },
  { id: 'base',   ko: '기본 희수',    en: 'Classic',     img: 'portraits/hee.png' },
  { id: 'career', ko: '커리어우먼',   en: 'Career',      img: 'jobs/career/portrait.png' },
  { id: 'dev',    ko: '개발자',       en: 'Developer',   img: 'jobs/dev/portrait.png' },
  { id: 'cheer',  ko: '응원단장',     en: 'Cheerleader', img: 'jobs/cheer/portrait.png' },
  { id: 'bride',  ko: '새신부',       en: 'Bride',       img: 'jobs/bride/portrait.png' },
  { id: 'fish',   ko: '낚시왕',       en: 'Angler',      img: 'jobs/fish/portrait.png' }
];

const V2_DUCK_AURAS = [
  { id: 'none',     ic: '✕',  ko: '없음',     en: 'None' },
  { id: 'sakura',   ic: '🌸', ko: '벚꽃 잎',  en: 'Sakura' },
  { id: 'hearts',   ic: '💖', ko: '하트 뿜뿜', en: 'Hearts' },
  { id: 'sparkles', ic: '✨', ko: '별가루',   en: 'Sparkles' },
  { id: 'bubbles',  ic: '🫧', ko: '비눗방울', en: 'Bubbles' },
  { id: 'crown',    ic: '👑', ko: '황금 왕관', en: 'Crown' }
];

const V2_BORI_ACCS = [
  { id: 'none',     ic: '🐾', ko: '기본 포메', en: 'Natural' },
  { id: 'ribbon',   ic: '🎀', ko: '빨간 리본', en: 'Ribbon' },
  { id: 'sunglass', ic: '🕶', ko: '선글라스',  en: 'Shades' },
  { id: 'crown',    ic: '👑', ko: '미니 티아라', en: 'Tiara' },
  { id: 'scarf',    ic: '🧣', ko: '체크 머플러', en: 'Scarf' },
  { id: 'angel',    ic: '😇', ko: '천사 링',   en: 'Halo' }
];

const V2_STUDIO_BGS = [
  { id: 'maps/park.jpg',   ko: '햇살 공원',     en: 'Sunny Park' },
  { id: 'maps/sea.jpg',    ko: '바다 부두',     en: 'Sea Pier' },
  { id: 'maps/garden.jpg', ko: '꽃 정원',       en: 'Flower Garden' },
  { id: 'proc:sakura',     ko: '벚꽃 피크닉',   en: 'Sakura Picnic',  grad: ['#ffd6e8', '#ffeef5', '#a8e090'] },
  { id: 'proc:sunset',     ko: '노을빛 산책로', en: 'Golden Sunset',  grad: ['#ff9a6c', '#ffd384', '#c98a5b'] },
  { id: 'proc:starry',     ko: '별빛 야경',     en: 'Starry Night',   grad: ['#1c1f4a', '#4a3f7a', '#2b2548'] },
  { id: 'proc:wedding',    ko: '웨딩 아치',     en: 'Wedding Arch',   grad: ['#fff2f8', '#fde4ef', '#f5e2c8'] },
  { id: 'proc:pastel',     ko: '하트 스튜디오', en: 'Heart Studio',   grad: ['#d9f2ff', '#ffe6f3', '#fff5d9'] }
];

const V2_PHOTO_FRAMES = [
  { id: 'cream', ko: '크림', en: 'Cream', bg: '#fffaf0', border: '#4a2e1a', accent: '#c97a32', text: '#3b2518' },
  { id: 'pink',  ko: '벚꽃', en: 'Pink',  bg: '#fff0f6', border: '#6e2849', accent: '#e0528c', text: '#4a1b32' },
  { id: 'gold',  ko: '골드', en: 'Gold',  bg: '#fff7dd', border: '#5c3c0e', accent: '#d9931a', text: '#422908' },
  { id: 'mint',  ko: '민트', en: 'Mint',  bg: '#ecfaf5', border: '#1d4d41', accent: '#2da683', text: '#163d33' }
];

const V2_BOND_TITLES = [
  { lv: 1, need: 0,   ko: '아기 솜뭉치',     en: 'Fluffy Pup' },
  { lv: 2, need: 10,  ko: '산책 단짝',       en: 'Walk Buddy' },
  { lv: 3, need: 25,  ko: '츄러스 요정',     en: 'Churro Fairy' },
  { lv: 4, need: 50,  ko: '하트 뿜뿜 포메',  en: 'Heart Pom' },
  { lv: 5, need: 90,  ko: '영혼의 파트너',   en: 'Soul Partner' }
];

const V2_BORI_LINES = {
  pet:   ['멍! 언니 손 따뜻해♡', '배 긁어줘~ 🐾', '꼬리 프로펠러 가동! 멍!', '보리가 제일 귀엽지? 멍멍!', '헤헤 기분 최고야♡'],
  treat: ['냠냠! 세상에서 제일 맛있어!', '간식이다!! 멍멍!! 🍖', '하나만 더 주면 안 돼? 🥺', '바삭바삭 최고야♡'],
  play:  ['공 잡아올게!! 우다다다! 🎾', '멍멍! 또 던져줘!!', '보리 스피드 보여줄게! 💨', '잡았다!! 칭찬해줘 멍!'],
  hee:   ['보리야 이리 와~♡', '오늘도 우리 둘이 접수하자!', '보리 털 빗겨줄 시간이다~', '사진 한 장 찍을까 보리야? 📸', '에버랜드 최강 콤비 출동!']
};

function v2LoadDuck() {
  const def = {
    outfit: 'auto',
    aura: 'none',
    boriAcc: 'none',
    boriTag: '',
    bond: 0,
    pets: 0,
    treats: 0,
    plays: 0,
    bg: 'maps/park.jpg',
    pose: 'happy',
    frame: 'cream',
    caption: '희수와 보리의 오늘도 대모험 ♥'
  };
  try {
    const raw = localStorage.getItem(V2_DUCK_KEY);
    if (raw) return Object.assign(def, JSON.parse(raw));
  } catch (e) {}
  return def;
}

const V2_DUCK = v2LoadDuck();

function v2SaveDuck() {
  try { localStorage.setItem(V2_DUCK_KEY, JSON.stringify(V2_DUCK)); } catch (e) {}
  // 초상화·로비 HUD 즉시 동기화
  if (typeof V2_FIGHTER_CACHE === 'object') {
    for (const k in V2_FIGHTER_CACHE) delete V2_FIGHTER_CACHE[k];
  }
  const tp = document.querySelector('.tprof img');
  if (tp && typeof faceURL === 'function') tp.src = faceURL('hee');
  const pf = document.querySelector('#pfImg');
  if (pf && typeof faceURL === 'function') pf.src = faceURL('hee');
  const mh = document.querySelector('#v2MenuHero .v2mh-pf');
  if (mh && typeof faceURL === 'function') mh.src = faceURL('hee');
  v2SyncPetBar();
}

function v2BondInfo() {
  const b = Math.max(0, Number(V2_DUCK.bond || 0));
  let cur = V2_BOND_TITLES[0], next = V2_BOND_TITLES[1];
  for (let i = 0; i < V2_BOND_TITLES.length; i++) {
    if (b >= V2_BOND_TITLES[i].need) {
      cur = V2_BOND_TITLES[i];
      next = V2_BOND_TITLES[i + 1] || null;
    }
  }
  const pct = next ? Math.min(100, Math.round((b - cur.need) / Math.max(1, next.need - cur.need) * 100)) : 100;
  return { bond: b, lv: cur.lv, ko: cur.ko, en: cur.en, pct, nextNeed: next ? next.need : cur.need };
}

// ---------- 로비 라이브 인터랙션 상태 (쓰다듬기 · 간식 · 공놀이 · 말풍선) ----------
const V2_PET_FX = {
  action: '',
  t: 0,
  dur: 0,
  bubbleWho: '',
  bubbleTxt: '',
  bubbleT: 0,
  hearts: [],
  ballX: 0,
  ballY: 0
};

function v2TriggerPetAction(kind) {
  if (typeof audioInit === 'function') audioInit();
  const prevLv = v2BondInfo().lv;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const now = (typeof G !== 'undefined' && G.time) || 0;

  if (kind === 'pet') {
    V2_DUCK.bond = (V2_DUCK.bond || 0) + 2;
    V2_DUCK.pets = (V2_DUCK.pets || 0) + 1;
    V2_PET_FX.action = 'pet'; V2_PET_FX.t = now; V2_PET_FX.dur = 1.25;
    V2_PET_FX.bubbleWho = 'bori'; V2_PET_FX.bubbleTxt = pick(V2_BORI_LINES.pet); V2_PET_FX.bubbleT = now + 2.4;
    if (typeof sfx === 'function') sfx('bark');
    v2SpawnLobbyHearts(14, 0, 7, '#ff6fa8');
  } else if (kind === 'treat') {
    V2_DUCK.bond = (V2_DUCK.bond || 0) + 4;
    V2_DUCK.treats = (V2_DUCK.treats || 0) + 1;
    V2_PET_FX.action = 'treat'; V2_PET_FX.t = now; V2_PET_FX.dur = 1.65;
    V2_PET_FX.bubbleWho = 'bori'; V2_PET_FX.bubbleTxt = pick(V2_BORI_LINES.treat); V2_PET_FX.bubbleT = now + 2.6;
    if (typeof sfx === 'function') sfx('eat');
    v2SpawnLobbyHearts(14, -4, 9, '#ffb84d');
  } else if (kind === 'play') {
    V2_DUCK.bond = (V2_DUCK.bond || 0) + 3;
    V2_DUCK.plays = (V2_DUCK.plays || 0) + 1;
    V2_PET_FX.action = 'play'; V2_PET_FX.t = now; V2_PET_FX.dur = 2.0;
    V2_PET_FX.bubbleWho = 'bori'; V2_PET_FX.bubbleTxt = pick(V2_BORI_LINES.play); V2_PET_FX.bubbleT = now + 2.6;
    if (typeof sfx === 'function') { sfx('pop'); setTimeout(() => sfx('bark'), 220); }
    v2SpawnLobbyHearts(22, -2, 7, '#7cd96a');
  } else if (kind === 'hee') {
    V2_DUCK.bond = (V2_DUCK.bond || 0) + 1;
    V2_PET_FX.action = 'hee'; V2_PET_FX.t = now; V2_PET_FX.dur = 1.1;
    V2_PET_FX.bubbleWho = 'hee'; V2_PET_FX.bubbleTxt = pick(V2_BORI_LINES.hee); V2_PET_FX.bubbleT = now + 2.4;
    if (typeof sfx === 'function') sfx('ding');
    v2SpawnLobbyHearts(-10, -10, 6, '#ff85b3');
  }

  v2SaveDuck();
  const newInfo = v2BondInfo();
  if (newInfo.lv > prevLv) {
    if (typeof sfx === 'function') sfx('lvl');
    if (typeof toast === 'function') toast(`🐾 보리 친밀도 Lv.${newInfo.lv} 「${newInfo.ko}」 달성!`, 'lvl');
  }
  // 스튜디오가 열려 있으면 친밀도 수치 갱신
  const stBond = document.querySelector('#v2StBond');
  if (stBond) stBond.innerHTML = v2StudioBondInner();
}

function v2SpawnLobbyHearts(ox, oy, count, col) {
  for (let i = 0; i < count; i++) {
    V2_PET_FX.hearts.push({
      x: ox + (Math.random() - 0.5) * 18,
      y: oy - 10 + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 14,
      vy: -16 - Math.random() * 14,
      born: (typeof G !== 'undefined' && G.time) || 0,
      life: 0.9 + Math.random() * 0.5,
      col: col || '#ff6fa8',
      sz: 2.2 + Math.random() * 1.4
    });
  }
}

// ---------- 실시간 캔버스 오라 (희수) & 소품/이름표 (보리) 렌더러 ----------
function v2DrawMiniHeart(g, x, y, s, col) {
  g.save();
  g.translate(x, y);
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(0, s * 0.4);
  g.bezierCurveTo(-s, -s * 0.4, -s * 0.55, -s * 1.15, 0, -s * 0.45);
  g.bezierCurveTo(s * 0.55, -s * 1.15, s, -s * 0.4, 0, s * 0.4);
  g.fill();
  g.restore();
}

function v2DrawStar4(g, x, y, r, col) {
  g.save();
  g.translate(x, y);
  g.fillStyle = col;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.36;
    const a = (i * Math.PI) / 4;
    if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  g.closePath();
  g.fill();
  g.restore();
}

/** 희수 오라 5종 (주어진 컨텍스트 g, 발밑 x, y, 키 h 기준) */
function v2DrawHeeAuraOn(g, x, y, h, T, auraId) {
  const aura = auraId !== undefined ? auraId : V2_DUCK.aura;
  if (!aura || aura === 'none') return;
  const sc = h / 34;
  g.save();
  if (aura === 'sakura') {
    for (let i = 0; i < 6; i++) {
      const p = ((T * 0.42 + i / 6) % 1);
      const px = x + Math.sin(T * 1.8 + i * 1.7) * 14 * sc + (p - 0.5) * 10 * sc;
      const py = y - h * 1.08 + p * h * 1.05;
      g.save();
      g.globalAlpha = Math.sin(p * Math.PI) * 0.92;
      g.translate(px, py);
      g.rotate(T * 2.2 + i);
      g.fillStyle = i % 2 ? '#ffb3d1' : '#ffd6e8';
      g.beginPath();
      g.ellipse(0, 0, 2.8 * sc, 1.5 * sc, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  } else if (aura === 'hearts') {
    for (let i = 0; i < 5; i++) {
      const p = ((T * 0.5 + i / 5) % 1);
      const px = x + Math.cos(i * 2.1 + T * 1.6) * 13 * sc;
      const py = y - 6 * sc - p * h * 1.05;
      g.globalAlpha = Math.sin(p * Math.PI) * 0.92;
      v2DrawMiniHeart(g, px, py, (2.6 + (i % 2) * 0.8) * sc, i % 2 ? '#ff6fa8' : '#ff99c2');
    }
  } else if (aura === 'sparkles') {
    for (let i = 0; i < 7; i++) {
      const a = T * 1.9 + (i * Math.PI * 2) / 7;
      const tw = 0.55 + 0.45 * Math.sin(T * 6 + i * 1.9);
      const px = x + Math.cos(a) * 14 * sc;
      const py = y - h * 0.52 + Math.sin(a * 1.5) * 11 * sc;
      g.globalAlpha = tw;
      v2DrawStar4(g, px, py, (2.4 + (i % 2) * 1.1) * sc * tw, i % 2 ? '#ffe56b' : '#b8f0ff');
    }
  } else if (aura === 'bubbles') {
    for (let i = 0; i < 5; i++) {
      const p = ((T * 0.36 + i / 5) % 1);
      const r = (2.3 + (i % 3) * 0.75) * sc;
      const px = x + Math.sin(T * 2 + i * 2.3) * 13 * sc;
      const py = y - 4 * sc - p * h * 1.1;
      g.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      g.strokeStyle = i % 2 ? '#a8e6ff' : '#ffd4f4';
      g.lineWidth = Math.max(1, 0.9 * sc);
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(px - r * 0.32, py - r * 0.32, r * 0.28, 0, Math.PI * 2); g.fill();
    }
  } else if (aura === 'crown') {
    const cy = y - h - 2.5 * sc + Math.sin(T * 3.4) * 1.4 * sc;
    g.fillStyle = 'rgba(255, 224, 96, 0.24)';
    g.beginPath(); g.ellipse(x, cy - 1 * sc, 7.5 * sc, 3.5 * sc, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd84a';
    g.strokeStyle = '#5c380e';
    g.lineWidth = Math.max(0.9, 0.85 * sc);
    g.beginPath();
    g.moveTo(x - 5 * sc, cy + 1 * sc);
    g.lineTo(x - 6 * sc, cy - 4 * sc);
    g.lineTo(x - 2 * sc, cy - 1.5 * sc);
    g.lineTo(x, cy - 5.5 * sc);
    g.lineTo(x + 2 * sc, cy - 1.5 * sc);
    g.lineTo(x + 6 * sc, cy - 4 * sc);
    g.lineTo(x + 5 * sc, cy + 1 * sc);
    g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = '#ff5478';
    g.beginPath(); g.arc(x, cy - 1.2 * sc, 1.1 * sc, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

/** 보리 소품 5종 + 친밀도 Lv.3+ 반짝이 + 커스텀 애칭 이름표 */
function v2DrawBoriAccOn(g, x, y, h, flip, T, accId, tagTxt, showBondFx) {
  const acc = accId !== undefined ? accId : V2_DUCK.boriAcc;
  const tag = tagTxt !== undefined ? tagTxt : V2_DUCK.boriTag;
  const sc = h / 16.5;
  const dirX = flip ? -1 : 1;
  g.save();

  if (acc === 'ribbon') {
    const rx = x + dirX * 2.8 * sc, ry = y - 13.8 * sc;
    g.fillStyle = '#ff4b72';
    g.strokeStyle = '#5c1427';
    g.lineWidth = Math.max(0.7, 0.65 * sc);
    g.beginPath(); g.ellipse(rx - 2.3 * sc, ry, 2.3 * sc, 1.5 * sc, -0.35, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(rx + 2.3 * sc, ry, 2.3 * sc, 1.5 * sc, 0.35, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#fff0f4';
    g.beginPath(); g.arc(rx, ry, 1.15 * sc, 0, Math.PI * 2); g.fill(); g.stroke();
  } else if (acc === 'sunglass') {
    const sx = x + dirX * 1.1 * sc, sy = y - 10.6 * sc;
    g.fillStyle = '#241a29';
    g.strokeStyle = '#ffd84a';
    g.lineWidth = Math.max(0.65, 0.6 * sc);
    g.fillRect(sx - 4.4 * sc, sy - 1.3 * sc, 3.8 * sc, 2.6 * sc);
    g.strokeRect(sx - 4.4 * sc, sy - 1.3 * sc, 3.8 * sc, 2.6 * sc);
    g.fillRect(sx + 0.6 * sc, sy - 1.3 * sc, 3.8 * sc, 2.6 * sc);
    g.strokeRect(sx + 0.6 * sc, sy - 1.3 * sc, 3.8 * sc, 2.6 * sc);
    g.fillStyle = '#ffd84a';
    g.fillRect(sx - 0.7 * sc, sy - 0.5 * sc, 1.4 * sc, 0.8 * sc);
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.fillRect(sx - 3.6 * sc, sy - 0.8 * sc, 1.4 * sc, 0.7 * sc);
    g.fillRect(sx + 1.4 * sc, sy - 0.8 * sc, 1.4 * sc, 0.7 * sc);
  } else if (acc === 'crown') {
    const cx = x, cy = y - 15.6 * sc;
    g.fillStyle = '#ffd84a';
    g.strokeStyle = '#5c380e';
    g.lineWidth = Math.max(0.7, 0.65 * sc);
    g.beginPath();
    g.moveTo(cx - 3.6 * sc, cy + 0.6 * sc);
    g.lineTo(cx - 4.2 * sc, cy - 3.0 * sc);
    g.lineTo(cx - 1.4 * sc, cy - 1.0 * sc);
    g.lineTo(cx, cy - 4.0 * sc);
    g.lineTo(cx + 1.4 * sc, cy - 1.0 * sc);
    g.lineTo(cx + 4.2 * sc, cy - 3.0 * sc);
    g.lineTo(cx + 3.6 * sc, cy + 0.6 * sc);
    g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = '#ff5478';
    g.beginPath(); g.arc(cx, cy - 1.0 * sc, 0.85 * sc, 0, Math.PI * 2); g.fill();
  } else if (acc === 'scarf') {
    const sy = y - 6.8 * sc;
    g.fillStyle = '#e84855';
    g.strokeStyle = '#5c141d';
    g.lineWidth = Math.max(0.65, 0.6 * sc);
    g.beginPath();
    g.roundRect(x - 4.8 * sc, sy - 1.1 * sc, 9.6 * sc, 2.5 * sc, 1.2 * sc);
    g.fill(); g.stroke();
    g.fillStyle = '#ffe066';
    g.fillRect(x - 2.6 * sc, sy - 0.9 * sc, 1.1 * sc, 2.1 * sc);
    g.fillRect(x + 1.4 * sc, sy - 0.9 * sc, 1.1 * sc, 2.1 * sc);
    // 머플러 꼬리
    g.fillStyle = '#e84855';
    g.beginPath();
    g.roundRect(x + dirX * 2.5 * sc, sy + 0.8 * sc, 2.4 * sc, 3.6 * sc, 0.8 * sc);
    g.fill(); g.stroke();
  } else if (acc === 'angel') {
    const hy = y - 18.2 * sc + Math.sin(T * 4) * 0.9 * sc;
    g.strokeStyle = '#ffe56b';
    g.lineWidth = Math.max(1.2, 1.35 * sc);
    g.beginPath(); g.ellipse(x, hy, 4.4 * sc, 1.5 * sc, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = Math.max(0.6, 0.55 * sc);
    g.beginPath(); g.ellipse(x, hy, 4.4 * sc, 1.5 * sc, 0, 0, Math.PI * 2); g.stroke();
  }

  // 친밀도 Lv.3 이상이면 보리 옆에 은은한 애정 반짝이
  if (showBondFx && v2BondInfo().lv >= 3) {
    const p = (T * 0.7) % 1;
    g.globalAlpha = Math.sin(p * Math.PI) * 0.85;
    v2DrawMiniHeart(g, x + Math.sin(T * 2.6) * 7 * sc, y - 15 * sc - p * 8 * sc, 1.9 * sc, '#ff7cb4');
    g.globalAlpha = 1;
  }

  // 보리 커스텀 애칭 이름표
  if (tag && String(tag).trim()) {
    const txt = String(tag).trim().slice(0, 10);
    const fs = Math.max(4.6, 4.8 * sc);
    g.font = `800 ${fs}px "V2Game", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const tw = g.measureText(txt).width + 5 * sc;
    const th = fs + 2.8 * sc;
    const ny = y - (acc === 'angel' ? 23.5 : 21) * sc;
    g.fillStyle = 'rgba(59, 37, 24, 0.78)';
    g.strokeStyle = '#ffe39e';
    g.lineWidth = Math.max(0.6, 0.55 * sc);
    g.beginPath();
    g.roundRect(x - tw / 2, ny - th / 2, tw, th, th / 2);
    g.fill(); g.stroke();
    g.fillStyle = '#fff8e2';
    g.fillText(txt, x, ny + 0.3 * sc);
  }
  g.restore();
}

/** 로비 말풍선 + 날아오는 간식/공/하트 파티클 렌더링 */
function v2RenderLobbyPetOverlay(mid, gy, T) {
  // 1) 간식 날아오기 연출
  if (V2_PET_FX.action === 'treat' && T - V2_PET_FX.t < V2_PET_FX.dur) {
    const p = clamp((T - V2_PET_FX.t) / 0.55, 0, 1);
    if (p < 1) {
      const tx = (mid - 6) + (mid + 14 - (mid - 6)) * p;
      const ty = (gy + 2) - Math.sin(p * Math.PI) * 20;
      v2DrawPng('ui/tbone.png', tx, ty, 11);
    }
  }
  // 2) 공놀이 공 튕기기 연출
  if (V2_PET_FX.action === 'play' && T - V2_PET_FX.t < V2_PET_FX.dur) {
    const p = clamp((T - V2_PET_FX.t) / V2_PET_FX.dur, 0, 1);
    const bx = p < 0.5 ? mid + 14 + p * 46 : mid + 37 - (p - 0.5) * 46;
    const by = gy + 14 - Math.abs(Math.sin(p * Math.PI * 5)) * 12;
    ctx.save();
    ctx.fillStyle = '#b9f23a';
    ctx.strokeStyle = '#3b2518';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // 3) 팡팡 터지는 하트 파티클
  for (let i = V2_PET_FX.hearts.length - 1; i >= 0; i--) {
    const h = V2_PET_FX.hearts[i];
    const age = T - h.born;
    if (age < 0 || age > h.life) { V2_PET_FX.hearts.splice(i, 1); continue; }
    const p = age / h.life;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    v2DrawMiniHeart(ctx, mid + h.x + h.vx * age, gy + 16 + h.y + h.vy * age, h.sz, h.col);
    ctx.restore();
  }
  // 4) 아담하고 깔끔한 말풍선 (희수 얼굴 가리지 않도록!)
  if (V2_PET_FX.bubbleTxt && T < V2_PET_FX.bubbleT) {
    const bx = V2_PET_FX.bubbleWho === 'hee' ? mid - 12 : mid + 18;
    const by = V2_PET_FX.bubbleWho === 'hee' ? gy - 25 : gy - 12;
    ctx.save();
    ctx.font = '800 3.7px "V2Game", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(V2_PET_FX.bubbleTxt).width + 6.5;
    const th = 7.6;
    ctx.fillStyle = 'rgba(255, 250, 238, 0.96)';
    ctx.strokeStyle = '#3b2518';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.roundRect(bx - tw / 2, by - th / 2, tw, th, 3.2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3b2518';
    ctx.fillText(V2_PET_FX.bubbleTxt, bx, by + 0.25);
    ctx.restore();
  }
}

/** 로비 하단 「🐾 보리 돌보기」 미니 인터랙션 바 생성/동기화 */
function v2SyncPetBar() {
  const titleEl = $('#title');
  if (!titleEl) return;
  const saved = typeof hasSave === 'function' && hasSave();
  let bar = $('#v2PetBar');
  if (!saved) {
    if (bar) bar.remove();
    return;
  }
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const bi = v2BondInfo();
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'v2PetBar';
    titleEl.appendChild(bar);
    bar.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-v2pet]');
      if (!btn) return;
      const act = btn.getAttribute('data-v2pet');
      if (act === 'studio') {
        if (typeof audioInit === 'function') audioInit();
        if (typeof sfx === 'function') sfx('select');
        lobbyMenu('studio');
        return;
      }
      v2TriggerPetAction(act);
    });
  }
  bar.innerHTML = `<div class="v2pb-bond" title="${isEn ? 'Bori Bond Level' : '보리 친밀도'}">`
    + `<span class="v2pb-lv">♥ Lv.${bi.lv}</span>`
    + `<span class="v2pb-nm">${isEn ? bi.en : bi.ko}</span>`
    + `<i class="v2pb-bar"><b style="width:${bi.pct}%"></b></i>`
    + `</div>`
    + `<div class="v2pb-acts">`
    + `<button type="button" data-v2pet="pet" title="${isEn ? 'Pet Bori' : '쓰다듬기'}">✋<span>${isEn ? 'Pet' : '쓰다듬기'}</span></button>`
    + `<button type="button" data-v2pet="treat" title="${isEn ? 'Give Treat' : '간식 주기'}">🍖<span>${isEn ? 'Treat' : '간식'}</span></button>`
    + `<button type="button" data-v2pet="play" title="${isEn ? 'Play Fetch' : '공놀이'}">🎾<span>${isEn ? 'Fetch' : '공놀이'}</span></button>`
    + `<button type="button" class="st" data-v2pet="studio" title="${isEn ? 'Dress-up & Photo Studio' : '덕질 코디·스튜디오'}">🎀<span>${isEn ? 'Studio' : '덕질'}</span></button>`
    + `</div>`;

  // 로비 중앙 희수/보리 직접 터치 영역 (투명 클릭존)
  if (!titleEl.dataset.v2TapBound) {
    titleEl.dataset.v2TapBound = '1';
    titleEl.addEventListener('click', (ev) => {
      if (ev.target !== titleEl) return;
      const r = titleEl.getBoundingClientRect();
      const rx = (ev.clientX - r.left) / Math.max(1, r.width);
      const ry = (ev.clientY - r.top) / Math.max(1, r.height);
      if (ry > 0.34 && ry < 0.78 && rx > 0.32 && rx < 0.68) {
        v2TriggerPetAction(rx >= 0.5 ? 'pet' : 'hee');
      }
    });
  }
}

// ---------- 메뉴 > 「🎀 덕질」 스튜디오 탭 (라이브 프리뷰 · 코디 · 보리 소품 · 폴라로이드 촬영) ----------
let V2_STUDIO_RAF = 0;

function v2StudioBondInner() {
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const bi = v2BondInfo();
  return `<div class="v2st-btop"><b>🐾 ${isEn ? 'Bori Bond' : '보리 친밀도'} <span>Lv.${bi.lv} · ${isEn ? bi.en : bi.ko}</span></b><em>♥ ${bi.bond}</em></div>`
    + `<div class="v2st-bbar"><i style="width:${bi.pct}%"></i></div>`
    + `<div class="v2st-bstat"><span>✋ ${V2_DUCK.pets || 0}</span><span>🍖 ${V2_DUCK.treats || 0}</span><span>🎾 ${V2_DUCK.plays || 0}</span>`
    + `<button type="button" class="btn pk sm" data-v2st-pet="pet">✋ ${isEn ? 'Pet' : '쓰다듬기'}</button>`
    + `<button type="button" class="btn sm" data-v2st-pet="treat">🍖 ${isEn ? 'Treat' : '간식'}</button></div>`;
}

function v2RenderStudioTab(body) {
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  // 스튜디오 배경 이미지 프리로드 보장
  for (const bg of V2_STUDIO_BGS) if (!bg.id.startsWith('proc:')) v2Img(bg.id);

  const outfitHtml = V2_DUCK_OUTFITS.map(o =>
    `<button type="button" class="v2st-chip${V2_DUCK.outfit === o.id ? ' on' : ''}" data-v2st="outfit" data-v="${o.id}">`
    + `<img src="${v2Url(o.img)}" alt=""><span>${isEn ? o.en : o.ko}</span></button>`
  ).join('');

  const auraHtml = V2_DUCK_AURAS.map(a =>
    `<button type="button" class="v2st-pill${V2_DUCK.aura === a.id ? ' on' : ''}" data-v2st="aura" data-v="${a.id}">${a.ic} ${isEn ? a.en : a.ko}</button>`
  ).join('');

  const accHtml = V2_BORI_ACCS.map(a =>
    `<button type="button" class="v2st-pill${V2_DUCK.boriAcc === a.id ? ' on' : ''}" data-v2st="boriAcc" data-v="${a.id}">${a.ic} ${isEn ? a.en : a.ko}</button>`
  ).join('');

  const bgHtml = V2_STUDIO_BGS.map(b => {
    const media = b.grad
      ? `<i class="v2st-pbg" style="background:linear-gradient(180deg,${b.grad[0]} 0%,${b.grad[1]} 64%,${b.grad[2]} 100%)"></i>`
      : `<img src="${v2Url(b.id)}" alt="">`;
    return `<button type="button" class="v2st-bg${V2_DUCK.bg === b.id ? ' on' : ''}" data-v2st="bg" data-v="${b.id}">${media}<span>${isEn ? b.en : b.ko}</span></button>`;
  }).join('');

  const poses = [
    ['happy', isEn ? 'Happy' : '방긋'],
    ['walk',  isEn ? 'Walk' : '산책'],
    ['atk',   isEn ? 'Action' : '포즈!'],
    ['hug',   isEn ? 'Close' : '딱붙기']
  ];
  const poseHtml = poses.map(([id, lb]) =>
    `<button type="button" class="v2st-sm${V2_DUCK.pose === id ? ' on' : ''}" data-v2st="pose" data-v="${id}">${lb}</button>`
  ).join('');

  const frameHtml = V2_PHOTO_FRAMES.map(f =>
    `<button type="button" class="v2st-sm${V2_DUCK.frame === f.id ? ' on' : ''}" data-v2st="frame" data-v="${f.id}">${isEn ? f.en : f.ko}</button>`
  ).join('');

  const tagPresets = ['보리 ♥', '솜뭉치', '우리집 막내', '에버랜드 짱'];

  const jobNoteHtml = () => {
    const rj = typeof v2RealJob === 'function' ? v2RealJob() : '';
    const oj = typeof v2ActiveJob === 'function' ? v2ActiveJob() : '';
    if (!rj || V2_DUCK.outfit === 'auto' || oj === rj || typeof JOBS === 'undefined' || !JOBS[rj]) return '';
    const skNm = typeof JOB_SK !== 'undefined' && JOB_SK[rj] ? JOB_SK[rj].short : '';
    return `<div class="v2st-jobnote"><span>🎀 ${isEn ? `Cosmetic look active · Actual job & skill: <b>${JOBS[rj].name}${skNm ? ` (${skNm})` : ''}</b>` : `외형 코디만 적용 중 · 실제 전직/스킬은 <b>${JOBS[rj].name}${skNm ? `(${skNm})` : ''}</b> 기준`}</span><button type="button" class="btn wh sm" data-v2st="outfit" data-v="auto">${isEn ? 'Match Job' : '전직 의상 복구'}</button></div>`;
  };

  body.innerHTML = `<div class="v2st-wrap">`
    + `<div class="v2st-left">`
    + `<div class="v2st-stage-card">`
    + `<div class="v2st-shd"><b>🎀 ${isEn ? 'Heesu & Bori Live Studio' : '희수 & 보리 덕질 스튜디오'}</b><small>${isEn ? 'Applies live to Lobby & Field!' : '로비 · 사냥 필드 실시간 반영!'}</small></div>`
    + `<canvas id="v2StudioCv" width="440" height="300"></canvas>`
    + `<div class="v2st-posebar"><div class="v2st-grp"><em>${isEn ? 'Pose' : '포즈'}</em>${poseHtml}</div><div class="v2st-grp"><em>${isEn ? 'Frame' : '프레임'}</em>${frameHtml}</div></div>`
    + `<div class="v2st-caprow"><input id="v2StCap" type="text" maxlength="28" value="${esc(V2_DUCK.caption || '')}" placeholder="${isEn ? 'Polaroid caption...' : '폴라로이드 한 줄 코멘트...'}"><button type="button" class="btn pk sm" id="v2SnapBtn">📸 ${isEn ? 'Polaroid' : '포토카드 찍기'}</button></div>`
    + `</div>`
    + `<div class="v2st-bond" id="v2StBond">${v2StudioBondInner()}</div>`
    + `</div>`
    + `<div class="v2st-right">`
    + `<div class="v2st-sec"><div class="v2st-ttl">👗 ${isEn ? 'Heesu Outfit Look' : '희수 외형 코디'} <small>${isEn ? 'Visual only · keeps job & skill' : '외형만 변경 · 실제 직업/스킬은 유지'}</small></div><div id="v2StJobNote">${jobNoteHtml()}</div><div class="v2st-grid">${outfitHtml}</div></div>`
    + `<div class="v2st-sec"><div class="v2st-ttl">✨ ${isEn ? 'Heesu Aura Effect' : '희수 오라 이펙트'}</div><div class="v2st-pills">${auraHtml}</div></div>`
    + `<div class="v2st-sec"><div class="v2st-ttl">🐾 ${isEn ? 'Bori Accessories' : '보리 소품 꾸미기'}</div><div class="v2st-pills">${accHtml}</div></div>`
    + `<div class="v2st-sec"><div class="v2st-ttl">🏷 ${isEn ? 'Bori Name Tag' : '보리 애칭 이름표'}</div>`
    + `<div class="v2st-tagrow"><input id="v2BoriTagIn" type="text" maxlength="10" value="${esc(V2_DUCK.boriTag || '')}" placeholder="${isEn ? 'e.g. Bori ♥' : '예: 보리 ♥ (비우면 숨김)'}">`
    + `<button type="button" class="btn wh sm" data-v2st-tag="">${isEn ? 'Clear' : '지우기'}</button></div>`
    + `<div class="v2st-pills mini">${tagPresets.map(t => `<button type="button" class="v2st-sm" data-v2st-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`
    + `<div class="v2st-sec"><div class="v2st-ttl">🖼 ${isEn ? 'Photo Background' : '스튜디오 · 포토카드 배경'}</div><div class="v2st-bgs">${bgHtml}</div></div>`
    + `</div></div>`;

  // 이벤트 바인딩
  const wrap = body.querySelector('.v2st-wrap');
  if (wrap) {
    wrap.addEventListener('click', (ev) => {
      const opt = ev.target.closest('[data-v2st]');
      if (opt) {
        const k = opt.getAttribute('data-v2st'), v = opt.getAttribute('data-v');
        V2_DUCK[k] = v;
        v2SaveDuck();
        if (typeof sfx === 'function') sfx('ui');
        for (const el of wrap.querySelectorAll(`.v2st-grid [data-v2st="${k}"], .v2st-pills [data-v2st="${k}"], .v2st-bgs [data-v2st="${k}"], .v2st-posebar [data-v2st="${k}"]`)) {
          el.classList.toggle('on', el.getAttribute('data-v') === v);
        }
        if (k === 'outfit') {
          const jn = $('#v2StJobNote');
          if (jn) jn.innerHTML = jobNoteHtml();
          if (typeof v2EnhanceMenuUI === 'function' && G.pd) {
            const heroCodi = document.querySelector('#v2MenuHero .v2mh-top');
            if (heroCodi) {
              const oldC = heroCodi.querySelector('.v2mh-codi');
              const rj = typeof v2RealJob === 'function' ? v2RealJob(G.pd) : '';
              const oj = typeof v2ActiveJob === 'function' ? v2ActiveJob(G.pd) : '';
              const want = V2_DUCK.outfit !== 'auto' && oj !== rj;
              if (want && !oldC) {
                const sp = document.createElement('span');
                sp.className = 'v2mh-codi';
                sp.textContent = isEn ? '🎀 Look' : '🎀 코디';
                const lv = heroCodi.querySelector('.v2mh-lv');
                heroCodi.insertBefore(sp, lv || null);
              } else if (!want && oldC) oldC.remove();
            }
          }
        }
        return;
      }
      const petBtn = ev.target.closest('[data-v2st-pet]');
      if (petBtn) {
        v2TriggerPetAction(petBtn.getAttribute('data-v2st-pet'));
        return;
      }
      const tagBtn = ev.target.closest('[data-v2st-tag]');
      if (tagBtn) {
        const val = tagBtn.getAttribute('data-v2st-tag') || '';
        V2_DUCK.boriTag = val;
        const inp = $('#v2BoriTagIn');
        if (inp) inp.value = val;
        v2SaveDuck();
        if (typeof sfx === 'function') sfx('ui');
        return;
      }
      if (ev.target.closest('#v2SnapBtn')) {
        v2OpenPolaroidModal();
      }
    });
    const capIn = $('#v2StCap');
    if (capIn) capIn.addEventListener('input', () => { V2_DUCK.caption = capIn.value; v2SaveDuck(); });
    const tagIn = $('#v2BoriTagIn');
    if (tagIn) tagIn.addEventListener('input', () => { V2_DUCK.boriTag = tagIn.value.slice(0, 10); v2SaveDuck(); });
  }

  v2StartStudioLoop();
}

function v2DrawStudioScene(g, W, H, T) {
  g.clearRect(0, 0, W, H);
  // 1) 배경 (순수 아레나 이미지 또는 프로시저럴 스튜디오 테마)
  const bgKey = V2_DUCK.bg || 'maps/park.jpg';
  const procBg = bgKey.startsWith('proc:') ? V2_STUDIO_BGS.find(b => b.id === bgKey) : null;
  if (procBg && procBg.grad) {
    const lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, procBg.grad[0]);
    lg.addColorStop(0.68, procBg.grad[1]);
    lg.addColorStop(1, procBg.grad[2]);
    g.fillStyle = lg;
    g.fillRect(0, 0, W, H);
    // 바닥 언덕
    g.fillStyle = procBg.grad[2];
    g.beginPath();
    g.ellipse(W * 0.5, H * 0.98, W * 0.72, H * 0.28, 0, 0, Math.PI * 2);
    g.fill();
    // 테마별 포인트 장식
    if (bgKey === 'proc:starry') {
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 73) % 100) / 100 * W;
        const sy = ((i * 37) % 58) / 100 * H;
        const tw = 0.4 + 0.6 * Math.sin(T * 3 + i);
        g.globalAlpha = tw;
        v2DrawStar4(g, sx, sy, 3 + (i % 3) * 1.6, i % 3 ? '#fff3a8' : '#b8e8ff');
      }
      g.globalAlpha = 1;
      g.fillStyle = '#fff5b8';
      g.beginPath(); g.arc(W * 0.82, H * 0.2, H * 0.09, 0, Math.PI * 2); g.fill();
    } else if (bgKey === 'proc:wedding') {
      g.strokeStyle = '#e8b698';
      g.lineWidth = H * 0.032;
      g.beginPath(); g.arc(W * 0.5, H * 0.72, H * 0.52, Math.PI, 0); g.stroke();
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        g.fillStyle = i % 2 ? '#ff99be' : '#fff7d6';
        g.beginPath(); g.arc(W * 0.5 + Math.cos(a) * H * 0.52, H * 0.72 + Math.sin(a) * H * 0.52, H * 0.035, 0, Math.PI * 2); g.fill();
      }
    } else if (bgKey === 'proc:sakura' || bgKey === 'proc:pastel') {
      for (let i = 0; i < 12; i++) {
        const px = ((i * 89 + T * 18) % (W + 40)) - 20;
        const py = ((i * 47 + T * 24) % (H * 0.85));
        g.globalAlpha = 0.65;
        if (bgKey === 'proc:pastel') v2DrawMiniHeart(g, px, py, H * 0.025, i % 2 ? '#ff85b3' : '#9ad9ff');
        else {
          g.fillStyle = i % 2 ? '#ff9ec4' : '#ffd1e3';
          g.beginPath(); g.ellipse(px, py, H * 0.022, H * 0.011, T + i, 0, Math.PI * 2); g.fill();
        }
      }
      g.globalAlpha = 1;
    } else if (bgKey === 'proc:sunset') {
      g.fillStyle = 'rgba(255, 240, 170, 0.78)';
      g.beginPath(); g.arc(W * 0.5, H * 0.48, H * 0.16, 0, Math.PI * 2); g.fill();
    }
  } else {
    const bgIm = v2Img(bgKey) || v2Img('maps/park.jpg');
    if (bgIm) {
      const ar = bgIm.naturalWidth / bgIm.naturalHeight;
      let dw = W, dh = W / ar;
      if (dh < H) { dh = H; dw = H * ar; }
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(bgIm, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      g.fillStyle = '#c9ebff'; g.fillRect(0, 0, W, H);
    }
  }
  // 따뜻한 햇살 비네팅
  const gr = g.createRadialGradient(W * 0.5, H * 0.42, W * 0.1, W * 0.5, H * 0.55, W * 0.72);
  gr.addColorStop(0, 'rgba(255, 250, 232, 0.12)');
  gr.addColorStop(1, 'rgba(42, 22, 10, 0.24)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);

  const groundY = H * 0.84;
  const close = V2_DUCK.pose === 'hug';
  const hx = W * (close ? 0.44 : 0.40);
  const bx = W * (close ? 0.59 : 0.63);
  const hh = H * 0.46;
  const bh = H * 0.23;

  // 발밑 그림자
  g.fillStyle = 'rgba(42, 24, 12, 0.32)';
  g.beginPath(); g.ellipse(hx, groundY + 2, hh * 0.34, hh * 0.08, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(bx, groundY + 2, bh * 0.45, bh * 0.12, 0, 0, Math.PI * 2); g.fill();

  // 희수 프레임 선택
  const job = typeof v2ActiveJob === 'function' ? v2ActiveJob() : '';
  let hFrame = 'down_0';
  let hBob = Math.sin(T * 3.2) * 2;
  if (V2_DUCK.pose === 'walk') {
    const seq = [1, 0, 2, 0];
    const fi = Math.floor(T * 6) % 4;
    hFrame = `down_${seq[fi]}`;
    hBob = fi % 2 ? -5 : 0;
  } else if (V2_DUCK.pose === 'atk') {
    hFrame = Math.floor(T * 1.8) % 2 === 0 ? 'slash_0' : 'jump_0';
    hBob = -Math.abs(Math.sin(T * 4)) * 7;
  } else if (V2_DUCK.pose === 'happy') {
    hFrame = Math.floor(T * 1.4) % 3 === 0 ? 'win_0' : 'down_0';
    hBob = -Math.abs(Math.sin(T * 3.5)) * 4;
  }

  const hIm = v2Img(v2HeeRel(hFrame, job)) || v2Img('heesu/down_0.png');
  if (hIm) {
    const hw = hh * (hIm.naturalWidth / hIm.naturalHeight);
    g.drawImage(hIm, hx - hw / 2, groundY - hh + hBob, hw, hh);
  }
  v2DrawHeeAuraOn(g, hx, groundY + hBob, hh, T, V2_DUCK.aura);

  // 보리 프레임
  const bJump = V2_DUCK.pose === 'happy' || V2_DUCK.pose === 'atk' ? Math.max(0, Math.sin(T * 5)) * 7 : 0;
  const bFrame = bJump > 3 ? 'bori/bark_0.png' : (V2_DUCK.pose === 'walk' ? `bori/run_${Math.floor(T * 8) % 3}.png` : (Math.floor(T * 3) % 2 ? 'bori/down_1.png' : 'bori/down_0.png'));
  const bIm = v2Img(bFrame) || v2Img('bori/down_0.png');
  if (bIm) {
    const bw = bh * (bIm.naturalWidth / bIm.naturalHeight);
    g.drawImage(bIm, bx - bw / 2, groundY - bh - bJump, bw, bh);
  }
  v2DrawBoriAccOn(g, bx, groundY - bJump, bh, false, T, V2_DUCK.boriAcc, V2_DUCK.boriTag, true);

  // 딱붙기 포즈일 때 가운데 핑크 하트
  if (close) {
    const p = (T * 0.7) % 1;
    g.save();
    g.globalAlpha = 0.85 * Math.sin(p * Math.PI);
    v2DrawMiniHeart(g, (hx + bx) / 2, groundY - hh * 0.68 - p * 26, 11, '#ff5c93');
    g.restore();
  }
}

function v2StartStudioLoop() {
  if (V2_STUDIO_RAF) cancelAnimationFrame(V2_STUDIO_RAF);
  const tick = () => {
    const cvEl = $('#v2StudioCv');
    const menuEl = $('#menu');
    if (!cvEl || !menuEl || menuEl.hidden || (typeof MTAB !== 'undefined' && MTAB !== 'studio')) {
      V2_STUDIO_RAF = 0;
      return;
    }
    const g = cvEl.getContext('2d');
    if (g) v2DrawStudioScene(g, cvEl.width, cvEl.height, performance.now() / 1000);
    V2_STUDIO_RAF = requestAnimationFrame(tick);
  };
  V2_STUDIO_RAF = requestAnimationFrame(tick);
}

/** 900×1120 고해상도 폴라로이드 포토카드 생성 & 미리보기 모달 */
function v2OpenPolaroidModal() {
  if (typeof sfx === 'function') sfx('flash');
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const fr = V2_PHOTO_FRAMES.find(f => f.id === V2_DUCK.frame) || V2_PHOTO_FRAMES[0];
  const pd = G.pd || (typeof loadGame === 'function' ? loadGame() : null);
  const nick = (typeof PV !== 'undefined' && PV.me && PV.me.nickname) || (isEn ? 'Heesu' : '희수');
  const bi = v2BondInfo();

  const W = 900, H = 1120;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // 외곽 폴라로이드 종이
  g.fillStyle = fr.bg;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = fr.border;
  g.lineWidth = 14;
  g.strokeRect(18, 18, W - 36, H - 36);

  // 상단 리본 바
  g.fillStyle = fr.accent;
  g.font = '800 26px "V2Game", sans-serif';
  g.textAlign = 'left';
  g.fillText('★ HEESU & BORI STUDIO V2', 56, 74);
  const d = new Date();
  const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  g.textAlign = 'right';
  g.fillText(dateStr, W - 56, 74);

  // 사진 프레임 영역 (788 × 680)
  const px = 56, py = 102, pw = W - 112, ph = 690;
  g.save();
  g.beginPath();
  g.roundRect(px, py, pw, ph, 18);
  g.clip();
  g.translate(px, py);
  v2DrawStudioScene(g, pw, ph, performance.now() / 1000);
  g.restore();

  g.strokeStyle = fr.border;
  g.lineWidth = 6;
  g.beginPath(); g.roundRect(px, py, pw, ph, 18); g.stroke();

  // 하단 폴라로이드 손글씨 코멘트 + 스탯 배지
  const cap = (V2_DUCK.caption || (isEn ? 'Heesu & Bori Adventure ♥' : '희수와 보리의 오늘도 대모험 ♥')).trim();
  g.fillStyle = fr.text;
  g.font = '700 44px "V2Title", "V2Game", sans-serif';
  g.textAlign = 'center';
  g.fillText(cap, W / 2, 882);

  g.fillStyle = fr.accent;
  g.font = '800 25px "V2Game", sans-serif';
  const lvTxt = pd ? `Lv.${pd.lv}` : 'Lv.1';
  const subTxt = `${nick} (${lvTxt})  ·  🐾 ${isEn ? bi.en : bi.ko} Lv.${bi.lv} (♥ ${bi.bond})`;
  g.fillText(subTxt, W / 2, 948);

  // 하단 미니 하트 장식
  v2DrawMiniHeart(g, W / 2 - 120, 1020, 14, fr.accent);
  v2DrawMiniHeart(g, W / 2, 1020, 18, '#ff5c93');
  v2DrawMiniHeart(g, W / 2 + 120, 1020, 14, fr.accent);

  let dataUrl = '';
  try { dataUrl = c.toDataURL('image/png'); } catch (e) { dataUrl = ''; }

  let m = $('#v2PhotoModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'v2PhotoModal';
    m.className = 'ovl';
    m.hidden = true;
    m.innerHTML = `<div class="v2ph-box"><div class="v2ph-hd"><b>📸 ${isEn ? 'Polaroid Photocard' : '희수 & 보리 폴라로이드'}</b><button type="button" class="v2sp-x" data-v2ph="close">✕</button></div><div class="v2ph-img" id="v2PhotoWrap"></div><div class="v2ph-foot"><a id="v2PhotoDl" class="btn pk sm" download="heesoo_bori_polaroid.png">💾 ${isEn ? 'Save PNG' : 'PNG 저장하기'}</a><button type="button" class="btn wh sm" data-v2ph="close">${isEn ? 'Close' : '닫기'}</button></div></div>`;
    m.addEventListener('click', (ev) => {
      if (ev.target === m || ev.target.closest('[data-v2ph="close"]')) m.hidden = true;
    });
    document.body.appendChild(m);
  }
  const wrap = $('#v2PhotoWrap');
  const dl = $('#v2PhotoDl');
  wrap.innerHTML = '';
  if (dataUrl) {
    const im = document.createElement('img');
    im.id = 'v2PhotoImg';
    im.alt = 'Polaroid';
    im.src = dataUrl;
    wrap.appendChild(im);
    dl.href = dataUrl;
    dl.hidden = false;
  } else {
    c.id = 'v2PhotoImg';
    c.className = 'v2ph-cv';
    wrap.appendChild(c);
    dl.hidden = true;
  }
  m.hidden = false;
}
