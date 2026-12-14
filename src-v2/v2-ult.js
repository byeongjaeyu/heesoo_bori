// ===================== 희수와 보리의 대모험 V2 전직별 전용 필살기 & 4컷 애니메이션 컷인 =====================
// - 기존 V1 스킬 밸런스·데미지·쿨타임·DB 전투력은 100% 그대로 유지 (공정성 유지)
// - V2에서는 전직(새신부·응원단장·낚시왕·커리어우먼·개발자)마다 필살기 이름·버튼·효과음·4컷 애니메이션 컷인·배틀 연출 완전 차별화!
// - 새신부 & 응원단장: 나노바나나 프로 전용 4프레임 시네마틱 컷인 시퀀스 재생
// - 낚시왕 · 커리어우먼 · 개발자 · 기본 희수: 고해상도 16비트 초상화·시전·베기·승리 4단계 시퀀스 + 전용 시그니처 이펙트 컷인

const V2_ULT_SPECS = {
  bride: {
    short: '부케폭풍', shortEn: 'Bouquet',
    title: '웨딩 피날레 · 부케 블로썸!', titleEn: 'WEDDING FINALE · BOUQUET!',
    evoTitle: '영원의 서약 · 로즈 블로썸!!', evoTitleEn: 'ETERNAL VOW · ROSE BLOSSOM!!',
    sub: '♥ WEDDING FINALE ♥',
    badge: '💍 새신부 필살기', badgeEn: '💍 Bride Ultimate',
    desc: '장미 꽃잎 폭풍과 황금 성당 빛기둥이 전장을 감싸 모든 적에게 강력한 빛 피해를 입힙니다.',
    descEn: 'Unleashes a swirling rose-petal storm and golden cathedral rays across the battlefield.',
    col1: '#ff82b8', col2: '#ffd966', bg: '#331024',
    bubBg: '#fff3f8', bubBd: '#e26a9c', bubTxt: '#8c2050',
    frames: ['ults/bride_0.jpg', 'ults/bride_1.jpg', 'ults/bride_2.jpg', 'ults/bride_3.jpg'],
    icon: 'jobs/bride/portrait.png',
    fx: 'petals',
    lines: ['부케 받아라~♥', '오늘의 주인공은 나야!', '꽃길만 걸을래♥', '축복의 빛이여!', '영원히 행복하게!', '웨딩 벨 울려라!', '장미 폭풍 발사!', '우리 결혼해요♥'],
    linesEn: ['Catch the bouquet! ♥', 'Star of the day!', 'Walk on flower paths!', 'Blessing of light!', 'Happily ever after!', 'Ring the wedding bells!', 'Rose storm burst!', 'Forever together ♥']
  },
  cheer: {
    short: '만루홈런', shortEn: 'Home Run',
    title: '9회말 끝내기 만루홈런!!', titleEn: '9TH-INNING GRAND SLAM!!',
    evoTitle: '한국시리즈 끝내기 그랜드슬램!!', evoTitleEn: 'CHAMPIONSHIP WALK-OFF SLAM!!',
    sub: '★ WALK-OFF GRAND SLAM ★',
    badge: '📣 응원단장 필살기', badgeEn: '📣 Cheerleader Ultimate',
    desc: '구장 서치라이트 아래 불꽃 배트 풀스윙! 끝내기 만루홈런과 폭죽이 전장을 뒤흔듭니다.',
    descEn: 'Ignites a blazing bat under stadium lights for a walk-off grand slam with fireworks.',
    col1: '#ff4e42', col2: '#ffd84a', bg: '#2b0b10',
    bubBg: '#fff5ec', bubBd: '#e04238', bubTxt: '#8e1b14',
    frames: ['ults/cheer_0.jpg', 'ults/cheer_1.jpg', 'ults/cheer_2.jpg', 'ults/cheer_3.jpg'],
    icon: 'jobs/cheer/portrait.png',
    fx: 'fireworks',
    lines: ['9회말 2아웃 만루!', '담장 넘겨버려!!', '안타~ 홈런~!!', '불꽃 풀스윙!!', '사직이 들썩인다!', '끝내기 역전승!!', '응원가 다 같이!!', '승리는 우리 것!!'],
    linesEn: ['Bottom of the 9th!', 'Out of the park!!', 'GRAND SLAM!!', 'Blazing full swing!!', 'Crowd goes wild!', 'Walk-off victory!!', 'Sing it loud!!', 'Victory is ours!!']
  },
  fish: {
    short: '해일챔질', shortEn: 'Tidal Hook',
    title: '전설의 대어 · 해일 챔질!!', titleEn: 'LEGENDARY TIDAL CATCH!!',
    evoTitle: '심해 제왕 · 초거대 해일!!', evoTitleEn: 'ABYSSAL KING · MEGA TIDAL!!',
    sub: '★ LEGENDARY TIDAL CATCH ★',
    badge: '🎣 낚시왕 필살기', badgeEn: '🎣 Fisher Ultimate',
    desc: '황금 낚싯대를 힘껏 채 올려 거대한 푸른 해일 파도를 소환해 전장의 적을 쓸어버립니다.',
    descEn: 'Yanks the golden rod skyward to summon a towering turquoise tidal wave across the arena.',
    col1: '#3dc4ff', col2: '#ffe169', bg: '#082038',
    bubBg: '#eefaff', bubBd: '#1f88c9', bubTxt: '#0f4c75',
    stageArt: { map: 'maps/sea.jpg', portrait: 'jobs/fish/portrait.png', charge: 'jobs/fish/cast_0.png', impact: 'jobs/fish/slash_0.png', finish: 'jobs/fish/win_0.png' },
    icon: 'jobs/fish/portrait.png',
    fx: 'tidal',
    lines: ['입질 왔다!! 꽉 잡아!', '이건 100cm 대물이다!', '전속력 릴링!!', '바다를 가르는 챔질!', '대왕 돌돔 나와라!!', '월척 중의 월척!!', '파도야 솟구쳐라!', '오늘 저녁은 회 파티!'],
    linesEn: ['Big bite! Hold tight!', 'A 100cm monster catch!', 'Full-speed reeling!!', 'Ocean-splitting hook!', 'Summon the Giant Bream!', 'Catch of the century!', 'Rise, tidal wave!', 'Sashimi party tonight!']
  },
  career: {
    short: '칼퇴승인', shortEn: 'Approved!',
    title: '전결 승인 · 칼퇴의 일격!!', titleEn: 'EXECUTIVE OVERRIDE · CLOCK OUT!!',
    evoTitle: '임원 전결 · 야근 영구 금지령!!', evoTitleEn: 'BOARD DECREE · NO OVERTIME!!',
    sub: '★ EXECUTIVE APPROVAL ★',
    badge: '💼 커리어우먼 필살기', badgeEn: '💼 Career Pro Ultimate',
    desc: '거대한 붉은 『칼퇴 승인』 결재 도장을 강하게 내리찍어 모든 적의 업무를 즉시 종결시킵니다.',
    descEn: 'Slams a giant crimson Executive Approval stamp to terminate all foes on the spot.',
    col1: '#ff5247', col2: '#ffd45c', bg: '#1b1d34',
    bubBg: '#fff8ee', bubBd: '#c9382b', bubTxt: '#6e1d16',
    stageArt: { map: 'maps/europe.jpg', portrait: 'jobs/career/portrait.png', charge: 'jobs/career/cast_0.png', impact: 'jobs/career/slash_0.png', finish: 'jobs/career/win_0.png' },
    icon: 'jobs/career/portrait.png',
    fx: 'stamp',
    lines: ['전결 승인 완료!', '야근? 반려합니다!', '오늘 정시 칼퇴!!', '결재선 전부 통과!', '프로의 일격을 봐라!', '회의 5분 만에 종료!', '보고서 완벽 처리!', '퇴근 도장 쾅!!'],
    linesEn: ['Executive approved!', 'Overtime? Rejected!', 'Clocking out on time!', 'All sign-offs cleared!', 'Witness pro efficiency!', 'Meeting over in 5 min!', 'Report flawless!', 'STAMP OF FREEDOM!']
  },
  dev: {
    short: '긴급배포', shortEn: 'Deploy!',
    title: '긴급 배포 · DEPLOY ALL!!', titleEn: 'HOTFIX · DEPLOY ALL!!',
    evoTitle: '프로덕션 강제 푸시 · rm -rf /BUGS!!', evoTitleEn: 'FORCE PUSH · rm -rf /BUGS!!',
    sub: '>>> PRODUCTION DEPLOY <<<',
    badge: '💻 개발자 필살기', badgeEn: '💻 Developer Ultimate',
    desc: '초고속 타이핑 후 엔터를 내리쳐 홀로그램 코드 폭풍과 함께 전장의 모든 적을 삭제 배포합니다.',
    descEn: 'Smashes Enter at lightspeed to unleash a neon Matrix code storm that deletes every foe.',
    col1: '#36f5a7', col2: '#5ad4ff', bg: '#061a1e',
    bubBg: '#ecfff7', bubBd: '#14a870', bubTxt: '#095238',
    stageArt: { map: 'maps/alley.jpg', portrait: 'jobs/dev/portrait.png', charge: 'jobs/dev/cast_0.png', impact: 'jobs/dev/slash_0.png', finish: 'jobs/dev/win_0.png' },
    icon: 'jobs/dev/portrait.png',
    fx: 'matrix',
    lines: ['git push --force!!', '버그 전부 삭제!!', 'CI/CD 100% 통과!', '핫픽스 즉시 배포!', '서버 풀파워 가동!', 'rm -rf /monsters!', '빌드 성공 · 무중단!', '야근 없이 배포 완료!'],
    linesEn: ['git push --force!!', 'Deleting all bugs!!', 'CI/CD 100% GREEN!', 'Hotfix deployed!', 'Full server power!', 'rm -rf /monsters!', 'Zero-downtime build!', 'Shipped on time!']
  },
  base: {
    short: '멘헤라', shortEn: 'Menhera',
    title: '멘헤라 어택!!', titleEn: 'MENHERA ATTACK!!',
    evoTitle: '흑화 멘헤라!!', evoTitleEn: 'DARK MENHERA!!',
    sub: '♥ MENHERA ATTACK ♥',
    evoSub: '♥ DARK MENHERA ♥',
    badge: '💜 기본 필살기', badgeEn: '💜 Base Ultimate',
    desc: '희수의 감정이 폭발하며 화면 전체에 강력한 정신 공격을 퍼붓습니다.',
    descEn: 'Heesu unleashes an overwhelming emotional shockwave across the entire screen.',
    col1: '#ff7ab8', col2: '#c07bff', bg: '#260636',
    bubBg: '#fff0f7', bubBd: '#7a2fc0', bubTxt: '#8a1f6a',
    stageArt: { map: 'maps/park.jpg', portrait: 'portraits/hee.png', charge: 'heesu/cast_0.png', impact: 'heesu/slash_0.png', finish: 'heesu/win_0.png' },
    icon: 'ui/magic.png',
    fx: 'menhera',
    lines: null,
    linesEn: null
  }
};

function v2UltSpec(pd) {
  const rj = typeof v2RealJob === 'function' ? v2RealJob(pd) : '';
  return V2_ULT_SPECS[rj] || V2_ULT_SPECS.base;
}

/** #bULT 버튼을 현재 실제 전직의 필살기 이름·아이콘·테마 색상으로 자동 동기화 */
function v2SyncUltBtn(pd) {
  const bUlt = $('#bULT');
  if (!bUlt) return;
  const spec = v2UltSpec(pd);
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const sm = bUlt.querySelector('small');
  const wantSm = isEn ? spec.shortEn : spec.short;
  if (sm && sm.textContent !== wantSm) sm.textContent = wantSm;
  const im = bUlt.querySelector('img');
  const wantSrc = v2Url(spec.icon || 'ui/magic.png');
  if (im && im.getAttribute('src') !== wantSrc) im.src = wantSrc;
  bUlt.style.setProperty('--ult-c', spec.col1);
  bUlt.style.setProperty('--ult-c2', spec.col2);
  bUlt.dataset.v2UltJob = (typeof v2RealJob === 'function' ? v2RealJob(pd) : '') || 'base';
}

/** 메뉴 > 스킬 탭의 필살기(menhera) 카드를 현재 전직 전용 필살기 이름·배지·설명·미리보기 버튼으로 업그레이드 */
function v2EnhanceSkillUltCard(body) {
  if (!body || typeof G === 'undefined' || !G.pd) return;
  const rj = typeof v2RealJob === 'function' ? v2RealJob(G.pd) : '';
  const spec = v2UltSpec(G.pd);
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const cards = body.querySelectorAll('.card');
  for (const card of cards) {
    const btn = card.querySelector('[onclick*="menhera"], button[data-sk="menhera"]');
    const isUltTag = !!card.querySelector('.tag.ult');
    if (!btn && !isUltTag) continue;
    const h = card.querySelector('.ct, b');
    if (h && rj) {
      const wantName = isEn ? spec.titleEn : spec.title;
      if (!h.dataset.v2UltPatched) {
        h.dataset.v2UltPatched = '1';
        h.textContent = wantName.replace(/!+$/, '');
      }
    }
    const ic = card.querySelector('img');
    if (ic) ic.src = v2Url(spec.icon || 'ui/magic.png');
    if (!card.querySelector('.v2ult-meta')) {
      const meta = document.createElement('div');
      meta.className = 'v2ult-meta';
      meta.innerHTML = `<span class="v2ult-badge" style="--uc1:${spec.col1};--uc2:${spec.col2}">${isEn ? spec.badgeEn : spec.badge}</span>`
        + `<small>${isEn ? spec.descEn : spec.desc}</small>`
        + `<button type="button" class="btn pk sm v2ult-prev-btn">${isEn ? '🎬 Preview Cut-In' : '🎬 컷인 미리보기'}</button>`;
      meta.querySelector('.v2ult-prev-btn').addEventListener('click', (ev) => {
        ev.stopPropagation();
        v2PreviewUltCutIn(rj || 'base');
      });
      card.appendChild(meta);
    }
    break;
  }
}

/** 스킬 탭에서 언제든 현재 직업의 4컷 필살기 애니메이션을 감상할 수 있는 안전 미리보기 모달 */
let V2_ULT_PREV_RAF = 0;
function v2PreviewUltCutIn(jobId) {
  if (typeof audioInit === 'function') audioInit();
  if (typeof sfx === 'function') sfx('ult');
  let m = $('#v2UltPrevModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'v2UltPrevModal';
    m.className = 'ovl';
    m.innerHTML = `<div class="v2up-box">`
      + `<canvas id="v2UltPrevCv" width="640" height="380"></canvas>`
      + `<button type="button" class="v2up-x" aria-label="Close">✕</button>`
      + `</div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (ev) => {
      if (ev.target === m || ev.target.closest('.v2up-x')) {
        if (V2_ULT_PREV_RAF) { cancelAnimationFrame(V2_ULT_PREV_RAF); V2_ULT_PREV_RAF = 0; }
        m.hidden = true;
      }
    });
  }
  m.hidden = false;
  const pcv = $('#v2UltPrevCv');
  const pg = pcv.getContext('2d');
  const spec = V2_ULT_SPECS[jobId] || V2_ULT_SPECS.base;
  const t0 = performance.now();
  const fakeU = { t: 0, dur: 2.8, evo: false, _v2Job: jobId || 'base', _v2Spec: spec, lines: [] };
  if (V2_ULT_PREV_RAF) cancelAnimationFrame(V2_ULT_PREV_RAF);
  const step = (now) => {
    if (m.hidden) return;
    fakeU.t = (now - t0) / 1000;
    if (fakeU.t > fakeU.dur) {
      m.hidden = true;
      V2_ULT_PREV_RAF = 0;
      return;
    }
    v2RenderUltOn(pg, pcv.width, pcv.height, fakeU, true);
    V2_ULT_PREV_RAF = requestAnimationFrame(step);
  };
  V2_ULT_PREV_RAF = requestAnimationFrame(step);
}

// ---------- 4컷 시네마틱 필살기 캔버스 렌더러 ----------
function v2EaseOutBack(x) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function v2DrawSpeedLines(g, cx, cy, cw, ch, col, alpha, t, count) {
  g.save();
  g.globalAlpha = alpha;
  g.strokeStyle = col;
  const maxR = Math.hypot(cw, ch) * 0.65;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.sin(i * 3.1) * 0.08 + t * 0.5;
    const r0 = maxR * (0.28 + ((i * 37 + Math.floor(t * 24) * 13) % 30) / 100);
    g.lineWidth = (i % 3 === 0 ? 3.5 : 1.6);
    g.beginPath();
    g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    g.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
    g.stroke();
  }
  g.restore();
}

function v2DrawCoverInRect(g, im, rx, ry, rw, rh, zoom, panX, panY) {
  const ar = im.naturalWidth / im.naturalHeight;
  let dw = rw * zoom, dh = dw / ar;
  if (dh < rh * zoom) { dh = rh * zoom; dw = dh * ar; }
  const dx = rx + (rw - dw) / 2 + (panX || 0);
  const dy = ry + (rh - dh) / 2 + (panY || 0);
  g.drawImage(im, dx, dy, dw, dh);
}

/** 낚시왕 · 커리어우먼 · 개발자 · 기본 희수용 4단계 시네마틱 컷인 합성 (고해상도 16비트 캐릭터 4단계 + 시그니처 이펙트) */
function v2DrawComposedCutIn(g, rx, ry, rw, rh, spec, stageIdx, stP, t, isEvo) {
  const art = spec.stageArt;
  // 1) 테마 배경 (패닝 + 색조 그라데이션)
  const bgIm = art && v2Img(art.map);
  if (bgIm) {
    v2DrawCoverInRect(g, bgIm, rx, ry, rw, rh, 1.18 + stageIdx * 0.05, (stP - 0.5) * -28, 0);
  }
  const bgGr = g.createLinearGradient(rx, ry, rx + rw, ry + rh);
  bgGr.addColorStop(0, spec.bg + 'd8');
  bgGr.addColorStop(0.5, spec.bg + '88');
  bgGr.addColorStop(1, spec.bg + 'e0');
  g.fillStyle = bgGr;
  g.fillRect(rx, ry, rw, rh);

  // 2) 애니메이션 스피드라인
  v2DrawSpeedLines(g, rx + rw * 0.52, ry + rh * 0.5, rw, rh, spec.col2, 0.36 + stageIdx * 0.08, t, 28);

  // 3) 직업별 배경 시그니처 이펙트 (파도 / 서류 / 매트릭스 코드 / 다크 하트)
  if (spec.fx === 'tidal') {
    for (let w = 0; w < 3; w++) {
      g.fillStyle = w === 0 ? 'rgba(30,144,230,0.48)' : (w === 1 ? 'rgba(72,208,255,0.42)' : 'rgba(210,248,255,0.34)');
      g.beginPath();
      const baseY = ry + rh * (0.72 + w * 0.08) - stageIdx * rh * 0.06;
      g.moveTo(rx, ry + rh);
      for (let x = 0; x <= rw + 20; x += 24) {
        const wy = baseY + Math.sin(x * 0.025 + t * (7 + w * 2) + w) * (14 + stageIdx * 6);
        g.lineTo(rx + x, wy);
      }
      g.lineTo(rx + rw, ry + rh);
      g.closePath();
      g.fill();
    }
  } else if (spec.fx === 'matrix') {
    const glyphs = ['0', '1', '{', '}', ';', '>', '/', '$', 'OK', 'PR'];
    g.font = `900 ${Math.max(11, Math.round(rh * 0.065))}px monospace`;
    for (let c = 0; c < 18; c++) {
      const cx = rx + (c + 0.5) * (rw / 18);
      for (let r = 0; r < 6; r++) {
        const cy = ry + ((r * 48 + t * (190 + (c % 4) * 55) + c * 29) % (rh + 30)) - 15;
        g.fillStyle = r === 0 ? '#d8fff0' : `rgba(54,245,167,${0.25 + (r % 3) * 0.22})`;
        g.fillText(glyphs[(c + r + Math.floor(t * 10)) % glyphs.length], cx, cy);
      }
    }
  } else if (spec.fx === 'stamp') {
    // 흩날리는 황금 결재 서류
    for (let i = 0; i < 12; i++) {
      const px = rx + ((i * 97 + t * 240) % (rw + 60)) - 30;
      const py = ry + ((i * 53 + Math.sin(t * 5 + i) * 28) % rh);
      g.save();
      g.translate(px, py);
      g.rotate(t * 3.5 + i);
      g.fillStyle = i % 3 === 0 ? '#ffe79e' : '#fffdf4';
      g.fillRect(-10, -13, 20, 26);
      g.fillStyle = '#c8a878';
      g.fillRect(-6, -7, 12, 2);
      g.fillRect(-6, -2, 10, 2);
      g.fillRect(-6, 3, 12, 2);
      g.restore();
    }
  } else if (spec.fx === 'menhera') {
    // 보라/분홍 감정의 번개 파동
    g.strokeStyle = isEvo ? '#ff3a6a' : '#ff7ab8';
    g.lineWidth = 2.4;
    for (let b = 0; b < 5; b++) {
      g.beginPath();
      let bx = rx + (b * 0.22 + 0.08) * rw, by = ry;
      g.moveTo(bx, by);
      for (let k = 0; k < 5; k++) {
        bx += Math.sin(t * 25 + b * 4 + k * 2) * 22;
        by += rh / 5;
        g.lineTo(bx, by);
      }
      g.stroke();
    }
  }

  // 4) 4단계 캐릭터 프레임 (0: 초상화 클로즈업 → 1: 시전 차징 → 2: 필살기 임팩트 → 3: 피니시 승리!)
  const stageRel = stageIdx === 0 ? art.portrait : (stageIdx === 1 ? art.charge : (stageIdx === 2 ? art.impact : art.finish));
  const chIm = v2Img(stageRel) || v2Img(art.portrait);
  if (chIm) {
    const enter = Math.min(1, stP * 3.2);
    const slideX = stageIdx === 0 ? (1 - enter) * -rw * 0.22 : (stageIdx === 2 ? (1 - enter) * rw * 0.16 : 0);
    const scaleK = stageIdx === 0 ? 1.06 + stP * 0.08 : (stageIdx === 2 ? 1.18 + Math.sin(stP * Math.PI) * 0.14 : 1.04 + stP * 0.06);
    const drawH = rh * (stageIdx === 0 ? 0.98 : 0.92) * scaleK;
    const drawW = drawH * (chIm.naturalWidth / chIm.naturalHeight);
    const cx = rx + rw * (stageIdx === 2 ? 0.42 : 0.50) + slideX;
    const cy = ry + rh * (stageIdx === 0 ? 0.54 : 0.56);

    // 캐릭터 뒤 강렬한 광채 후광
    const aura = g.createRadialGradient(cx, cy, drawH * 0.08, cx, cy, drawH * 0.65);
    aura.addColorStop(0, spec.col2 + 'cc');
    aura.addColorStop(0.5, spec.col1 + '66');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = aura;
    g.fillRect(cx - drawH * 0.7, cy - drawH * 0.7, drawH * 1.4, drawH * 1.4);

    g.save();
    g.shadowColor = spec.col1;
    g.shadowBlur = 18;
    g.drawImage(chIm, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    g.restore();
  }

  // 5) 3단계(임팩트) 전용 시그니처 오버레이!
  if (stageIdx >= 2) {
    const impP = stageIdx === 2 ? stP : 1;
    if (spec.fx === 'stamp') {
      // 커리어우먼: 거대 붉은 『칼퇴 승인』 결재 도장 쾅!!
      const stSc = stageIdx === 2 ? Math.max(1, 2.8 - impP * 2.2) : 1.0;
      const sx = rx + rw * 0.74, sy = ry + rh * 0.50;
      const r = Math.min(rw, rh) * 0.28;
      g.save();
      g.translate(sx, sy);
      g.rotate(-0.18);
      g.scale(stSc, stSc);
      g.fillStyle = 'rgba(235, 36, 42, 0.22)';
      g.strokeStyle = '#ff363c';
      g.lineWidth = Math.max(4, r * 0.11);
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.lineWidth = Math.max(2, r * 0.04);
      g.beginPath(); g.arc(0, 0, r * 0.82, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ff363c';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `900 ${Math.round(r * 0.44)}px "V2Title", "V2Game", sans-serif`;
      g.fillText('칼퇴', 0, -r * 0.22);
      g.fillText('승인', 0, r * 0.24);
      g.restore();
    } else if (spec.fx === 'matrix') {
      // 개발자: 홀로그램 배포 터미널 창 (DEPLOY ALL 100%)
      const tw = rw * 0.40, th = rh * 0.46;
      const tx = rx + rw * 0.55, ty = ry + rh * 0.26;
      g.save();
      g.fillStyle = 'rgba(4, 24, 28, 0.88)';
      g.strokeStyle = '#36f5a7';
      g.lineWidth = 2.5;
      g.beginPath(); g.roundRect(tx, ty, tw, th, 10); g.fill(); g.stroke();
      g.fillStyle = '#36f5a7';
      g.font = `900 ${Math.max(11, Math.round(th * 0.14))}px monospace`;
      g.textAlign = 'left';
      g.fillText('$ deploy --prod --force', tx + 12, ty + th * 0.26);
      g.fillStyle = '#5ad4ff';
      g.fillText('> rm -rf /bugs [OK]', tx + 12, ty + th * 0.48);
      const pct = Math.min(100, Math.round(impP * 125));
      g.fillStyle = '#133d38';
      g.fillRect(tx + 12, ty + th * 0.62, tw - 24, th * 0.16);
      g.fillStyle = '#36f5a7';
      g.fillRect(tx + 12, ty + th * 0.62, (tw - 24) * (pct / 100), th * 0.16);
      g.fillStyle = '#ffffff';
      g.fillText(`DEPLOYED ${pct}%`, tx + 12, ty + th * 0.92);
      g.restore();
    } else if (spec.fx === 'tidal') {
      // 낚시왕: 거대 황금빛 해일 물보라 아크!
      g.save();
      const cx = rx + rw * 0.64, cy = ry + rh * 0.52;
      const r = Math.min(rw, rh) * (0.28 + impP * 0.22);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 5;
      g.beginPath(); g.arc(cx, cy, r, -Math.PI * 0.85, Math.PI * 0.35); g.stroke();
      g.strokeStyle = '#ffe169';
      g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, r * 0.78, -Math.PI * 0.65, Math.PI * 0.45); g.stroke();
      g.restore();
    }
  }
}

/** 필살기 직후 전장 전체를 채우는 직업별 테마 파티클 */
function v2DrawUltWorldFx(g, cw, ch, spec, t, dur, isEvo) {
  const fade = Math.min(1, Math.max(0, (dur - t) / 0.55));
  if (fade <= 0) return;
  g.save();
  g.globalAlpha = fade;
  if (spec.fx === 'petals') {
    for (let i = 0; i < 34; i++) {
      const px = ((i * 113 + t * (95 + (i % 4) * 35)) % (cw + 40)) - 20;
      const py = ((i * 79 + t * (120 + (i % 3) * 40)) % (ch + 40)) - 20;
      g.save();
      g.translate(px, py);
      g.rotate(t * 3 + i);
      g.fillStyle = i % 3 === 0 ? '#ffd966' : (i % 2 ? '#ff82b8' : '#ffd1e6');
      g.beginPath(); g.ellipse(0, 0, 7, 3.6, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  } else if (spec.fx === 'fireworks') {
    const cols = ['#ff5252', '#ffd84a', '#5cd6ff', '#ff82c4', '#72f08a'];
    for (let b = 0; b < 5; b++) {
      const bt = ((t - 0.85 + b * 0.32) % 1.2);
      if (bt < 0) continue;
      const bx = cw * (0.18 + (b * 0.17) % 0.68);
      const by = ch * (0.18 + ((b * 23) % 34) / 100);
      const br = bt * Math.min(cw, ch) * 0.22;
      g.fillStyle = cols[b % cols.length];
      g.globalAlpha = fade * Math.max(0, 1 - bt / 1.15);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + b;
        g.beginPath();
        g.arc(bx + Math.cos(a) * br, by + Math.sin(a) * br + bt * bt * 26, 3.4, 0, Math.PI * 2);
        g.fill();
      }
    }
  } else if (spec.fx === 'tidal') {
    for (let i = 0; i < 32; i++) {
      const px = ((i * 97 + t * 140) % (cw + 30)) - 15;
      const py = ch - ((i * 67 + t * 240) % (ch + 40));
      g.fillStyle = i % 3 === 0 ? '#ffffff' : (i % 2 ? '#48d0ff' : '#ffe169');
      g.beginPath(); g.arc(px, py, 3 + (i % 4), 0, Math.PI * 2); g.fill();
    }
  } else if (spec.fx === 'stamp') {
    for (let i = 0; i < 20; i++) {
      const px = ((i * 127 + t * 150) % (cw + 40)) - 20;
      const py = ((i * 89 + t * 110) % (ch + 40)) - 20;
      g.save();
      g.translate(px, py);
      g.rotate(t * 2.5 + i);
      g.fillStyle = i % 4 === 0 ? '#ff5247' : '#fff8e2';
      g.fillRect(-8, -10, 16, 20);
      g.restore();
    }
  } else if (spec.fx === 'matrix') {
    const chs = ['0', '1', 'OK', '>', '$', '#'];
    g.font = `900 ${Math.round(Math.min(cw, ch) * 0.032)}px monospace`;
    for (let i = 0; i < 28; i++) {
      const px = (i / 28) * cw;
      const py = ((i * 71 + t * 280) % (ch + 30)) - 15;
      g.fillStyle = i % 3 === 0 ? '#5ad4ff' : '#36f5a7';
      g.fillText(chs[(i + Math.floor(t * 12)) % chs.length], px, py);
    }
  } else {
    // 기본 멘헤라: 하트 & 번개 스파크
    for (let i = 0; i < 22; i++) {
      const px = ((i * 101 + Math.sin(t * 2 + i) * 30) % cw + cw) % cw;
      const py = ((i * 83 + t * 130) % (ch + 30)) - 15;
      g.fillStyle = isEvo ? (i % 2 ? '#ff3a6a' : '#c07bff') : (i % 2 ? '#ff7ab8' : '#d89bff');
      g.beginPath(); g.arc(px, py, 4, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}

function v2RenderUltOn(g, cw, ch, U, isPreview) {
  const t = U.t, dur = U.dur || 3.0;
  const spec = U._v2Spec || v2UltSpec();
  const isEn = typeof LANG !== 'undefined' && LANG === 'en';
  const base = Math.min(cw, ch);

  if (isPreview) {
    g.clearRect(0, 0, cw, ch);
    g.fillStyle = spec.bg;
    g.fillRect(0, 0, cw, ch);
  }

  // 1) 배경 암전 비네팅
  const darkA = t < 0.95
    ? Math.min(0.76, (t / 0.35) * 0.76)
    : Math.max(0, 0.76 * (1 - (t - 0.95) / (dur - 0.95)));
  g.save();
  g.fillStyle = spec.bg;
  g.globalAlpha = darkA;
  g.fillRect(0, 0, cw, ch);
  g.restore();

  // 2) 전장 테마 파티클 (임팩트 이후 화면 전체에 흩날림)
  if (t >= 0.85) v2DrawUltWorldFx(g, cw, ch, spec, t, dur, !!U.evo);

  // 3) 4컷 시네마틱 애니메이션 컷인 밴드 (0.00s ~ 1.52s)
  const cutEnd = isPreview ? 2.45 : 1.52;
  if (t < cutEnd) {
    const inP = Math.min(1, t / 0.14);
    const outP = t > cutEnd - 0.22 ? Math.max(0, (cutEnd - t) / 0.22) : 1;
    const bandVis = inP * outP;
    const bandH = isPreview ? ch * 0.68 : Math.min(ch * 0.44, cw * 0.62);
    const bandY = (ch - bandH) * (isPreview ? 0.38 : 0.46);
    const curH = bandH * bandVis;
    const curY = bandY + (bandH - curH) / 2;

    // 4프레임 타임라인 (0: 0.00~0.28, 1: 0.28~0.58, 2: 0.58~0.96, 3: 0.96~cutEnd)
    const segs = isPreview ? [0, 0.55, 1.15, 1.75, cutEnd] : [0, 0.28, 0.58, 0.96, cutEnd];
    let stageIdx = 0;
    for (let i = 0; i < 4; i++) if (t >= segs[i]) stageIdx = i;
    const stDur = Math.max(0.05, segs[stageIdx + 1] - segs[stageIdx]);
    const stP = clamp((t - segs[stageIdx]) / stDur, 0, 1);

    g.save();
    g.beginPath();
    g.rect(0, curY, cw, curH);
    g.clip();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';

    const frameRel = spec.frames && spec.frames[stageIdx];
    const frameIm = frameRel ? v2Img(frameRel) : null;
    if (frameIm) {
      // 나노바나나 프로 전용 4프레임 애니메이션 (얼굴·모자 상단 여백 보존 + Ken Burns 줌 + 임팩트 흔들림!)
      const zoom = 1.02 + stP * 0.06 + (stageIdx === 2 ? 0.04 : 0);
      const shk = stageIdx === 2 ? Math.sin(t * 70) * 4 : 0;
      const ar = frameIm.naturalWidth / frameIm.naturalHeight;
      let dw = cw * zoom, dh = dw / ar;
      if (dh < bandH * zoom) { dh = bandH * zoom; dw = dh * ar; }
      const dx = (cw - dw) / 2 + shk;
      const dy = bandY + (bandH - dh) * 0.26 + shk * 0.4;
      g.drawImage(frameIm, dx, dy, dw, dh);
      // 컷 전환 순간의 날카로운 백색 플래시
      if (stP < 0.16 && stageIdx > 0) {
        g.fillStyle = `rgba(255,255,255,${(1 - stP / 0.16) * 0.55})`;
        g.fillRect(0, bandY, cw, bandH);
      }
      // 스피드라인 살짝 덧씌워 타격감 강화
      v2DrawSpeedLines(g, cw / 2, bandY + bandH / 2, cw, bandH, spec.col2, stageIdx >= 2 ? 0.26 : 0.14, t, 20);
    } else if (spec.stageArt) {
      v2DrawComposedCutIn(g, 0, bandY, cw, bandH, spec, stageIdx, stP, t, !!U.evo);
      if (stP < 0.16 && stageIdx > 0) {
        g.fillStyle = `rgba(255,255,255,${(1 - stP / 0.16) * 0.48})`;
        g.fillRect(0, bandY, cw, bandH);
      }
    }
    g.restore();

    // 컷인 상·하단 발광 레이저 테두리
    const barTh = Math.max(3, Math.round(base * 0.008));
    g.save();
    g.globalAlpha = bandVis;
    g.fillStyle = '#221018';
    g.fillRect(0, curY - barTh * 1.4, cw, barTh * 1.4);
    g.fillRect(0, curY + curH, cw, barTh * 1.4);
    const lgr = g.createLinearGradient(0, 0, cw, 0);
    lgr.addColorStop(0, spec.col1);
    lgr.addColorStop(0.5, '#ffffff');
    lgr.addColorStop(1, spec.col2);
    g.fillStyle = lgr;
    g.fillRect(0, curY - barTh * 0.4, cw, barTh);
    g.fillRect(0, curY + curH - barTh * 0.6, cw, barTh);
    g.restore();
  }

  // 4) 0.95s 임팩트 순간 폭발 충격파 + 백색 섬광
  const impT = isPreview ? 1.72 : 0.95;
  if (t >= impT && t < impT + 0.48) {
    const p = (t - impT) / 0.48;
    g.save();
    g.fillStyle = `rgba(255,255,255,${(1 - p) * 0.55})`;
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = spec.col2;
    g.globalAlpha = (1 - p) * 0.9;
    g.lineWidth = Math.max(4, (1 - p) * 14);
    g.beginPath();
    g.arc(cw / 2, ch * 0.48, p * Math.max(cw, ch) * 0.68, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // 5) 스킬명 배너 (타이틀 슬램 + 영문 서브 배지)
  const titleEnd = isPreview ? 2.65 : 1.62;
  if (t < titleEnd) {
    const pop = t < 0.22 ? v2EaseOutBack(t / 0.22) : 1;
    const alpha = t > titleEnd - 0.24 ? Math.max(0, (titleEnd - t) / 0.24) : 1;
    const mainTxt = U.evo
      ? (isEn ? (spec.evoTitleEn || spec.titleEn) : (spec.evoTitle || spec.title))
      : (isEn ? spec.titleEn : spec.title);
    const subTxt = U.evo && spec.evoSub ? spec.evoSub : spec.sub;
    const ty = isPreview ? ch * 0.84 : ch * 0.19;
    const fs = Math.min(base * 0.082, cw * 0.068);
    g.save();
    g.globalAlpha = alpha;
    g.translate(cw / 2, ty);
    g.scale(pop, pop);
    g.rotate(-0.025);
    // 서브 영문 배지
    g.font = `900 ${Math.round(fs * 0.42)}px "V2Game", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = Math.max(3, fs * 0.1);
    g.strokeStyle = '#1d0d14';
    g.strokeText(subTxt, 0, -fs * 0.72);
    g.fillStyle = spec.col2;
    g.fillText(subTxt, 0, -fs * 0.72);
    // 메인 스킬명
    g.font = `900 ${Math.round(fs)}px "V2Title", "V2Game", sans-serif`;
    g.lineWidth = Math.max(5, fs * 0.16);
    g.strokeStyle = '#241016';
    g.strokeText(mainTxt, 0, 0);
    const tgr = g.createLinearGradient(0, -fs * 0.5, 0, fs * 0.5);
    tgr.addColorStop(0, '#ffffff');
    tgr.addColorStop(0.45, spec.col2);
    tgr.addColorStop(1, spec.col1);
    g.fillStyle = tgr;
    g.fillText(mainTxt, 0, 0);
    g.restore();
  }

  // 6) 전장 코믹 대사 버블 (컷인 밴드와 타이틀이 깔끔히 퇴장한 뒤 1.48s부터 전장 주변에 팝업!)
  if (!isPreview && U.lines && U.lines.length) {
    const customList = isEn ? spec.linesEn : spec.lines;
    for (let i = 0; i < U.lines.length; i++) {
      const L = U.lines[i];
      const lt = t - (L.d + 1.36);
      if (lt < 0) continue;
      const lineTxt = customList ? customList[i % customList.length] : L.txt;
      const fade = t > dur - 0.5 ? Math.max(0, (dur - t) / 0.5) : 1;
      const pop = lt < 0.12 ? (lt / 0.12) * 1.18 : (lt < 0.2 ? 1.18 - ((lt - 0.12) / 0.08) * 0.18 : 1);
      const fs = base * 0.036;
      g.font = `bold ${Math.round(fs)}px ${FONT}`;
      const bw = (g.measureText(lineTxt).width + fs * 1.2) * L.s * 1.05;
      const lx = clamp(L.x * cw, bw / 2 + 8, cw - bw / 2 - 8);
      g.save();
      g.globalAlpha = fade;
      g.translate(lx, L.y * ch);
      g.rotate(L.rot);
      g.scale(pop * L.s, pop * L.s);
      bubbleBox(lineTxt, 0, 0, fs, { bg: spec.bubBg, border: spec.bubBd, color: spec.bubTxt });
      g.restore();
    }
  }
}

function drawUlt() {
  const U = G.ult;
  if (!U) return;
  if (!U._v2Spec) {
    U._v2Job = (typeof v2RealJob === 'function' ? v2RealJob() : '') || 'base';
    U._v2Spec = V2_ULT_SPECS[U._v2Job] || V2_ULT_SPECS.base;
  }
  v2RenderUltOn(ctx, cv.width, cv.height, U, false);
}
