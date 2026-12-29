// ===================== MAIN =====================
import { payBoot } from './features/pay.js';
import { cpnBoot } from './features/coupon.js';
import { npcBoot } from './features/dadq.js';



import { $, numFmtBoot, resize } from './sys/dom.js';
import { SND } from './sys/audio.js';
import { INP, setupTouch } from './sys/input.js';
import { G } from './core/state.js';
import { saveGame } from './core/save.js';
import { updateEvent } from './play/zone.js';
import { calmFx, update, updateBubbles, updateCam, updateFx } from './play/fx.js';
import { renderGame } from './draw/render.js';
import { duelIdle, duelRender } from './play/duel.js';
import { dlgAuto, dlgTap, updateDialog } from './ui/dialog.js';
import { setHudImages, updateHUD } from './ui/hud.js';
import { closeMenu, openMenu } from './ui/menu.js';
import { setupUI, showTitle } from './ui/lobby.js';
import { entryRegister, rankOpen } from './net/rank.js';
import { cloudBoot } from './net/cloud.js';
import { accBoot } from './net/account.js';
import { aucBoot } from './net/auction.js';
import { dailyBoot } from './features/daily.js';
import { guideBoot } from './features/guide.js';
import { shareBoot } from './features/share.js';
import { raidBoot } from './net/raid.js';
import { sandBoot } from './net/sand.js';
import { buddyBoot } from './net/buddy.js';
import { achvBoot } from './features/achv.js';
import { awayEnd, awayOk, awayStart, idleBoot } from './features/idle.js';
import { packBoot } from './features/pack.js';
import { goalBoot } from './features/goal.js';
import { towerBoot } from './play/tower.js';
import { plazaBoot } from './net/plaza.js';
import { townMapBoot } from './ui/townmap.js';
import { heroBoot } from './ui/herocard.js';
import { friendBoot } from './net/friend.js';
import { huntBoot } from './ui/hunt.js';
import { itdBoot } from './ui/itemcard.js';
import { renderCut, renderTitle, updateCut } from './story/story.js';
import { e2Frame, e2RenderMenuBg } from './minigame/ep2core.js';
import { tt } from './sys/i18n.js';
import { dbossBoot, dbossIdle } from './play/dboss.js';
import { walkBoot } from './play/walk.js';
import { notesBoot } from './features/notes.js';
import { teaseBoot } from './features/teaser.js';
import { yardFrame } from './play/trdemo.js';
import { traitBoot } from './features/trait.js';
import { stepsBoot } from './features/steps.js';

/** 필드 한 프레임 (PvP 는 두 희수의 효과를 합쳐서) */
const drawField = () => { if (G.pvp && G.pvp.A) duelRender(); else renderGame(); };
let LAST = performance.now(), IN_CUT = false;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - LAST) / 1000)); LAST = now;
  if (G.away && document.hidden) G.away.sim += dt; // 화면이 꺼져도 게임이 실제로 돈 시간은 몫에서 뺌
  try {
    updateDialog(dt);
    if (INP.act.has('ok') && !$('#dlg').hidden) { INP.act.delete('ok'); dlgTap(); }
    INP.act.delete('ok');
    if (IN_CUT !== (G.state === 'cut')) { IN_CUT = !IN_CUT; document.body.classList.toggle('inCut', IN_CUT); } // 이야기 중엔 광장 채팅창·말 걸기 버튼 같은 필드 화면을 전부 숨김 (style.css, 12/23)
    if (G.state !== 'play' && !(G.state === 'menu' && G.auto && G.P && !G.pvp)) calmFx(dt); // update 가 도는 두 경우(플레이·메뉴 뒤 자동사냥)는 그 안에서
    if (G.state === 'menu' || G.state === 'lobbyMenu') yardFrame(dt); // 스킬 강화 화면 속 연습장 (play/trdemo.js) — 원래 화면보다 먼저 그려야 함
    switch (G.state) {
      case 'title': G.time += dt; renderTitle(); INP.act.clear(); break;
      case 'lobbyMenu': G.time += dt; renderTitle(); if (INP.act.has('esc') || INP.act.has('menu')) closeMenu(); INP.act.clear(); break;
      case 'e2menu': G.time += dt; e2RenderMenuBg(); INP.act.clear(); break;
      case 'ep2': G.time += dt; e2Frame(dt); break;
      case 'cut': G.time += dt; updateCut(dt); if (G.state === 'cut') renderCut(); else if (G.world) renderGame(); INP.act.clear(); break;
      case 'end': G.time += dt; renderCut(); INP.act.clear(); break;
      case 'play': update(dt); if (G.world) drawField(); updateHUD(); break;
      case 'duel': G.time += dt; duelIdle(dt); drawField(); updateHUD(); break; // PvP 등장·라운드 사이·K.O. (play/duel.js)
      case 'event': G.time += dt; dlgAuto(dt); updateEvent(dt); renderGame(); updateHUD(); INP.act.clear(); break;
      case 'dialog': G.time += dt; dlgAuto(dt); updateBubbles(dt); renderGame(); updateHUD(); INP.act.clear(); break;
      case 'menu': {
        if (INP.act.has('esc') || INP.act.has('menu')) closeMenu(); INP.act.clear();
        // 자동사냥 중이면 메뉴를 열어도 뒤에서 계속 사냥 (12/1 사용자 「메뉴 켰을 때도 사냥 유지」) — 그동안 출구로는 안 감(auto.js G.inMenu).
        // 쓰러지거나 이야기·이벤트로 상태가 바뀌면 메뉴를 닫고 그쪽으로
        if (G.state === 'menu' && G.auto && G.P && !G.pvp) {
          G.state = 'play'; G.inMenu = true; try { update(dt); } finally { G.inMenu = false; }
          if (G.state === 'play') G.state = 'menu'; else if (!$('#menu').hidden) { $('#menu').hidden = true; saveGame(); setHudImages(); }
        } else G.time += dt;
        if (G.world) renderGame(); updateHUD(); break;
      }
      case 'dbossEnd': G.time += dt; dbossIdle(dt); if (G.world) drawField(); INP.act.clear(); break; // 던전을 끝낸 뒤: 금화가 쏟아져 날아옴
      case 'dead': G.time += dt; updateFx(dt); updateCam(dt); renderGame(); updateHUD(); INP.act.clear(); break;
      default: G.time += dt; if (G.world) drawField(); INP.act.clear(); break;
    }
  } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}
function init() {
  resize(); window.addEventListener('resize', resize);
  try { SND.on = localStorage.getItem('hb_sound') !== '0'; } catch (e) { }
  setupTouch(); setupUI();
  // 화면이 꺼질 때: 자동사냥 중이면 메뉴로 멈추지 않고 「그동안 몫」을 기록 → 돌아오면 한 번에 받음(features/idle.js away*). 아니면 예전처럼 메뉴로 멈춤
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (awayOk()) awayStart(); else { saveGame(); if (G.state === 'play' && !G.pvp) openMenu(); } if (SND.ac) SND.ac.suspend().catch(() => { }); }
    else { if (G.away) awayEnd(); if (SND.ac) SND.ac.resume().catch(() => { }); }
  });
  if (document.fonts && document.fonts.load) { document.fonts.load('bold 16px HB').catch(() => { }); document.fonts.load('16px HB').catch(() => { }); }
  showTitle(); entryRegister();
  requestAnimationFrame(frame);
}
init();
cloudBoot(); accBoot(); aucBoot(); numFmtBoot();
dailyBoot();
guideBoot();
shareBoot();
raidBoot(); sandBoot();
buddyBoot();
achvBoot(); npcBoot();
idleBoot();
packBoot(); payBoot(); cpnBoot();
goalBoot();
towerBoot();
dbossBoot(); walkBoot();
notesBoot(); teaseBoot(); traitBoot();
plazaBoot(); townMapBoot(); huntBoot(); itdBoot(); heroBoot(); friendBoot();
stepsBoot();

if (FORCE_EASY) { document.documentElement.classList.add('big'); const t = document.querySelector('.ttl'); if (t) t.innerHTML = tt('main.1'); }

if (!FORCE_EASY && location.hash === '#ranking') setTimeout(() => { try { rankOpen('link'); } catch (e) { } }, 400);
