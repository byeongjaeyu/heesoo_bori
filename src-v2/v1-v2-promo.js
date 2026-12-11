// ===================== V1 메인 페이지 → V2 디자인 페이스리프트 소개 모달 & 이동 링크 =====================
// src/ 는 한 줄도 수정하지 않고, main 에디션 빌드 시 IIFE 내부로만 안전하게 주입됩니다.
(() => {
  const PROMO_KEY = 'hb_v2_promo_seen';
  const PROMO_VER = '2026-12-10-v2';

  const isEn = () => typeof LANG !== 'undefined' && LANG === 'en';
  const asset = (rel) => `./v2-art/${rel}`;

  function ensurePromoModal() {
    if (document.getElementById('v1V2Modal')) return document.getElementById('v1V2Modal');
    const en = isEn();
    const wrap = document.createElement('div');
    wrap.id = 'v1V2Modal';
    wrap.className = 'v1v2-ovl';
    wrap.hidden = true;
    wrap.innerHTML = `<div class="v1v2-bg" data-v1v2="close"></div>`
      + `<div class="v1v2-box" role="dialog" aria-modal="true" aria-labelledby="v1V2Title">`
      + `<div class="v1v2-hd">`
      + `<span class="v1v2-pill">✨ NEW · DESIGN FACELIFT</span>`
      + `<h2 id="v1V2Title">${en ? 'Heesu & Bori V2 Facelift' : '희수와 보리 V2 디자인 페이스리프트'}</h2>`
      + `<button class="v1v2-x" type="button" data-v1v2="close" aria-label="Close">✕</button>`
      + `</div>`
      + `<div class="v1v2-hero">`
      + `<div class="v1v2-cast">`
      + `<img src="${asset('jobs/career/portrait.png')}" alt="Career">`
      + `<img src="${asset('jobs/bride/portrait.png')}" alt="Bride">`
      + `<img src="${asset('jobs/cheer/portrait.png')}" alt="Cheer">`
      + `<img src="${asset('jobs/fish/portrait.png')}" alt="Fish">`
      + `<img src="${asset('jobs/dev/portrait.png')}" alt="Dev">`
      + `<img class="bori" src="${asset('bori/bark_0.png')}" alt="Bori">`
      + `</div>`
      + `<p class="v1v2-lead">${en
        ? 'Same account, same save, same DB — now refreshed in cozy 16-bit pixel RPG style!'
        : '기존 계정·세이브·랭킹·광장은 <b>100% 그대로 공유</b>하면서, 그래픽과 UI/UX만 16비트 감성으로 새롭게 단장했어요!'}</p>`
      + `</div>`
      + `<ul class="v1v2-list">`
      + `<li><i>🎨</i><div><b>${en ? '16-Bit Art & Cozy RPG HUD' : '16비트 햇살 공원 & 목재 RPG HUD'}</b><small>${en ? 'Unified portraits, live pixel minimap & circular medallions' : '통일 초상화 · 실시간 픽셀 미니맵 · 원형 스킬 메달리온'}</small></div></li>`
      + `<li><i>👗</i><div><b>${en ? '5 Custom Job Outfits & 4-Dir Motion' : '전직 5종 전용 의상 & 4방향 걷기 모션'}</b><small>${en ? 'Career suit, Bride, Cheer, Angler, Dev + petite Pomeranian Bori' : '커리어우먼 정장 · 새신부 · 응원단장 · 낚시왕 · 개발자 + 아담한 보리'}</small></div></li>`
      + `<li><i>🎒</i><div><b>${en ? 'Equipped Gear + 5-Col Grid Inventory' : '착용장비창 & 5열 그리드 인벤토리'}</b><small>${en ? 'Equipped view, slot filters & instant equip/enhance' : '착용 장비 한눈에 보기 · 부위별 필터 · 그리드 클릭 장착/강화'}</small></div></li>`
      + `<li><i>📖</i><div><b>${en ? '16-Bit Storybook Album & Natural Cutscenes' : '16비트 스토리북 앨범 & 자연스러운 컷신'}</b><small>${en ? 'Full-bleed 16-bit chapter art & clean visual novel playback' : '장별 16비트 풀일러스트 썸네일 · 화면 가림 없는 깔끔한 컷신'}</small></div></li>`
      + `</ul>`
      + `<div class="v1v2-acts">`
      + `<a class="v1v2-go" id="v1V2GoLink" href="./v2/">${en ? '✨ Play V2 Facelift Now →' : '✨ V2 페이스리프트 바로 가기 →'}</a>`
      + `<div class="v1v2-subacts">`
      + `<button class="v1v2-stay" type="button" data-v1v2="close">${en ? 'Stay on V1' : 'V1에서 계속하기'}</button>`
      + `<button class="v1v2-mute" type="button" data-v1v2="mute">${en ? 'Don’t show again' : '다시 보지 않기'}</button>`
      + `</div>`
      + `</div>`
      + `</div>`;

    wrap.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-v1v2]');
      if (!btn) return;
      const act = btn.getAttribute('data-v1v2');
      try { localStorage.setItem(PROMO_KEY, PROMO_VER); } catch (e) { }
      if (act === 'close' || act === 'mute') {
        wrap.hidden = true;
      }
    });

    document.body.appendChild(wrap);
    return wrap;
  }

  function openPromoModal() {
    const m = ensurePromoModal();
    m.hidden = false;
  }

  function injectLobbyButton() {
    const tbar = document.getElementById('tbar');
    if (!tbar || document.getElementById('v1ToV2Btn')) return;
    let tcur = tbar.querySelector('.tcur');
    if (!tcur) {
      tcur = document.createElement('div');
      tcur.className = 'tcur v1v2-tcur';
      tbar.appendChild(tcur);
    }
    const btn = document.createElement('button');
    btn.id = 'v1ToV2Btn';
    btn.type = 'button';
    btn.className = 'v1v2-chip';
    btn.textContent = isEn() ? '✨ V2' : '✨ V2 체험';
    btn.addEventListener('click', () => {
      if (typeof sfx === 'function') sfx('ui');
      openPromoModal();
    });
    tcur.appendChild(btn);
  }

  function shouldAutoShow() {
    try {
      if (location.protocol === 'file:') return false;
      if (localStorage.getItem('hb_notes_seen') === '9999') return false;
      if (localStorage.getItem(PROMO_KEY) === PROMO_VER) return false;
      return true;
    } catch (e) {
      return false;
    }
  }

  // showTitle 실행 시 로비 상단 바에 V2 체험 버튼 보장 + 첫 방문 시 소개 모달 1회 자동 오픈
  if (typeof showTitle === 'function') {
    const origShowTitle = showTitle;
    showTitle = function v1PromoShowTitle() {
      origShowTitle.apply(this, arguments);
      injectLobbyButton();
    };
  }

  let autoChecked = false;
  function onBoot() {
    injectLobbyButton();
    if (!autoChecked && shouldAutoShow()) {
      autoChecked = true;
      setTimeout(() => {
        const titleEl = document.getElementById('title');
        const notesEl = document.getElementById('notes');
        // 로비에 있고 다른 팝업(업데이트 소식 등)이 안 떠 있을 때만 자연스럽게 1회 표시
        if (titleEl && !titleEl.hidden && (!notesEl || notesEl.hidden)) {
          openPromoModal();
          try { localStorage.setItem(PROMO_KEY, PROMO_VER); } catch (e) { }
        }
      }, 650);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onBoot, { once: true });
  } else {
    setTimeout(onBoot, 50);
  }
})();
