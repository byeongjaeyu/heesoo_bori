// ===================== 11장 · 바람 부는 섬의 모자 열 개 (12/31 사용자 「이제 11장 만들자」) =====================
// 11~15장을 꿰는 이야기 = 「오빠의 수상한 낚시」: 보리 보물 창고에서 나온 모르는 기념품 다섯 개. 희수는 오빠 혼자 낚시 간 줄 알고 현장 수사를 하고, 사실은 오빠가 희수랑 갈 여행을 미리 다녀와 본 것(답사).
// 희수의 결론은 늘 「낚시」, 보는 사람만 먼저 눈치챔. 대본 전문: 프로젝트 문서 claude/11장부터_이야기_상세.md. 말투 규칙: 오빠의 「그날」은 끝까지 안 밝힘(15장), 단서는 전부 그 자리에서 나온 물건.
// 이야기 길이가 1~10장의 서너 배(slow: 1 → 처음 볼 땐 자동사냥이어도 저절로 안 넘어감). 직접 하는 장면 셋: 시장 탐문 stroll · 보리의 기억 memory · 수첩 정리 notebook (story/playscene.js).
// 고르기 둘은 세이브 pd.ch11.pick {hat 0 쓴다·1 봉투, photo 0 찍는다·1 수사 중} → 그림(모자/산발)과 대사가 바뀜. 실제 에피소드가 아님 — 희수네 제주 이야기를 받으면 고칠 것.

import { choice, clamp, rand } from '../core/util.js';
import { playBgm, sfx } from '../sys/audio.js';
import { CH_Z0, chBgm, chClr, regChapter } from '../core/chapter.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { ZONES } from '../core/data.js';
import { fr, pc, pxLine, shadow, txt } from '../draw/render.js';
import { pEll } from '../draw/sprite.js';
import { ctx } from '../sys/dom.js';
import { showHUD } from '../ui/hud.js';
import { bubble, burst, dealDamage, hurtPlayer, word } from '../play/player.js';
import { aimDash, dashStep, shootAt, spawnEnemy } from '../play/enemies.js';
import { o9Call, o9In, o9Leap, o9LeapMove, o9Slam, o9Top, roam9 } from './ch9.js';
import { aim10, beam10, boom10, clearWarn10 } from './ch10.js';
import { LEE11, decorFarm11, decorRent11, decorWall11, decorWind11, groundFarm11, groundRent11, groundWall11, groundWind11, overJeju } from '../draw/jeju.js';
import { PICK11, arrow11, boxDraw, drawJeju11, drawJejuActors, goto11, hat11At, hatFx, head11, hus11Draw, pawAt, sock11, stare11, windOver } from '../draw/ch11fx.js';
import { drawMarket11 } from '../draw/ch11play.js';
import { memory, notebook, stroll } from '../story/playscene.js';
import { A_, CUT, clearA, playCut } from '../story/story.js';
import { DLG } from '../ui/dialog.js';
import { tt } from '../sys/i18n.js';

// ---------- 이야기 도구 ----------
/** 대사 한 줄 */
export const L = (who, text, f) => ({ who, text, do: f });
const pick11 = (k, i) => { PICK11[k] = i; if (!CUT.replay && G.pd && G.pd.ch11) { const C = G.pd.ch11; C.pick = C.pick || {}; C.pick[k] = i; saveGame(); } };
/** 세이브에 적힌 것을 그림이 보는 값으로 (이야기를 시작할 때마다) */
const sync11 = () => { const C = G.pd && G.pd.ch11, p = (C && C.pick) || {}; PICK11.hat = p.hat || 0; PICK11.photo = p.photo || 0; };
const hatOn = () => !PICK11.hat;
/** 수첩 장: rows 글들, big 심증 */
export const nt = (rows, big) => { const A = A_(); A.note = { title: tt('chapters/ch11.1'), rows: rows.map(r => [r, 'o']), big: big || null, bigCol: '#d8508a', w: 150 }; A.noteL = DLG.cur; sfx('ding'); };
/** 공용 update: 수첩은 그 대사가 지나가면 닫힘 · 「!」는 잠깐만 */
export const up11 = (A, dt) => { if (A.dimT) A.dim = Math.min(1.3, (A.dim || 0) + dt * 0.35); if (A.hazeT) A.haze = Math.min(1, (A.haze || 0) + dt * 0.5); if (A.note && A.noteL && DLG.cur && DLG.cur !== A.noteL && DLG.cur.who !== 'note11') { A.note = null; A.noteL = null; } };
const H11 = o => Object.assign({ hat: hatOn(), mess: !hatOn() }, o);
export const pho11 = (k, w) => { const A = A_(); A.pho10 = k ? { k, w, t0: G.time } : null; if (k) sfx('open'); };
export const say11 = () => { const A = A_(); A.hee.alert = true; };
export const unsay = () => { A_().hee.alert = false; };

// ---------- 여는 이야기: 우리 집 → 김포공항 → 제주공항 → 시장 탐문 ----------
const CH11_PROLOGUE = [
  { scene: 'hliving', bgm: 'story', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { night: 1, hee: { x: -16, pose: 'idle', dir: 'left' }, hus: { x: -62 }, bori: { x: 14, pose: 'sit', face: -1, y: 5 } }); },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch11.2')),
      L('sys', tt('chapters/ch11.3')),
      L('hus', tt('chapters/ch11.4')),
      L('hee', tt('chapters/ch11.5')),
      L('hus', tt('chapters/ch11.6')),
      L('sys', tt('chapters/ch11.7'), () => { A_().hee.dir = 'right'; }),
      L('hee', tt('chapters/ch11.8')),
      L('sys', tt('chapters/ch11.9'), () => { A_().bori.face = 1; }),
      L('sys', tt('chapters/ch11.10'), () => { G.shake = 3; sfx('open'); const A = A_(); A.hoard11 = { all: 1 }; A.bori.x = 4; A.bori.face = -1; }),
      L('hee', tt('chapters/ch11.11')),
      L('sys', tt('chapters/ch11.12')),
      L('hee', tt('chapters/ch11.13')),
      L('sys', tt('chapters/ch11.14'), () => { A_().hoard11.lit = 1; sfx('ding'); }),
      L('hee', tt('chapters/ch11.15'), say11),
      L('hee', tt('chapters/ch11.16'), unsay),
      L('sys', tt('chapters/ch11.17'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch11.18')),
      L('hee', tt('chapters/ch11.19')),
      L('hus', tt('chapters/ch11.20')),
      L('sys', tt('chapters/ch11.21'), () => { const A = A_(); A.hoard11.no = 'hat'; A.hoard11.lit = 0; A.big11 = 1; }),
      L('hee', tt('chapters/ch11.22')),
      L('sys', tt('chapters/ch11.23'), () => { A_().big11 = 0; })] },
  { scene: 'hliving', update: up11, init(A) { A.cal11 = 1; sfx('open'); },
    delay: 0.2, lines: [
      L('sys', tt('chapters/ch11.24')),
      L('hee', tt('chapters/ch11.25')),
      L('hee', tt('chapters/ch11.26')),
      L('hee', tt('chapters/ch11.27'), () => { A_().cal11 = 0; }),
      L('hus', tt('chapters/ch11.28')),
      L('hee', tt('chapters/ch11.29'), () => { say11(); G.shake = 5; sfx('warn'); }),
      L('sys', tt('chapters/ch11.30'), unsay),
      L('note11', tt('chapters/ch11.31'), () => nt([tt('chapters/ch11.32'), tt('chapters/ch11.33')], tt('chapters/ch11.34'))),
      L('hus', tt('chapters/ch11.35')),
      L('hee', tt('chapters/ch11.36')),
      L('hus', '….'),
      L('hee', tt('chapters/ch11.37'), () => { const A = A_(); A.hee.dir = 'down'; A.hee.fist = true; }),
      L('hee', tt('chapters/ch11.38'), () => { A_().hee.fist = false; }),
      L('hee', tt('chapters/ch11.39'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch11.40')),
      L('hee', tt('chapters/ch11.41')),
      L('hus', tt('chapters/ch11.42')),
      L('note11', tt('chapters/ch11.43'), () => nt([tt('chapters/ch11.44'), tt('chapters/ch11.45')])),
      L('sys', tt('chapters/ch11.46'), () => { const A = A_(); A.hoard11 = null; A.bori.x = 74; A.bori.hold = 'hat11'; sfx('bark'); })] },
  { dur: 0.4 },
  { scene: 'tairport', bgm: 'story', update: up11,
    init(A) { clearA(A); Object.assign(A, { hee: { x: -14, pose: 'idle', dir: 'right' }, hus: { x: -44 }, bori: { x: 2, pose: 'sit', face: 1, y: 6 }, folk: [{ k: 'bizM', x: 26, v: 'b' }, { k: 'travF', x: 50, v: 'b' }] }); },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch11.47')),
      L('bori', tt('chapters/ch11.48'), () => { G.shake = 3; sfx('bark'); A_().bori.jump = true; }),
      L('hee', tt('chapters/ch11.49')),
      L('sys', tt('chapters/ch11.50'), () => { const A = A_(); A.bori.jump = false; A.folk = [{ k: 'staff', x: 30, flip: 1 }]; }),
      L('air11', tt('chapters/ch11.51')),
      L('hus', tt('chapters/ch11.52')),
      L('air11', tt('chapters/ch11.53')),
      L('hee', tt('chapters/ch11.54'), say11),
      L('air11', tt('chapters/ch11.55'), unsay),
      L('sys', tt('chapters/ch11.56'), () => { A_().hee.dir = 'left'; }),
      L('note11', tt('chapters/ch11.57'), () => nt([tt('chapters/ch11.58'), tt('chapters/ch11.59')], tt('chapters/ch11.60')))] },
  { dur: 0.4 },
  { scene: 'jgate11', bgm: 'story', update: up11,
    init(A) { clearA(A); Object.assign(A, { hee: { x: -62, pose: 'idle', dir: 'right' }, hus: { x: -22 }, bori: { x: -40, pose: 'sit', face: 1, y: 7 } }); },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch11.61')),
      L('sys', tt('chapters/ch11.62'), () => { const A = A_(); A.door11 = G.time; A.wind11 = 1; A.hee.mess = true; G.shake = 6; sfx('gohome'); }),
      L('hee', tt('chapters/ch11.63'), say11),
      L('hus', tt('chapters/ch11.64'), unsay),
      L('hee', tt('chapters/ch11.65'), () => { A_().hee.dir = 'down'; }),
      { who: 'sys', text: tt('chapters/ch11.66'), opts: [tt('chapters/ch11.67'), tt('chapters/ch11.68')], pick(i) { pick11('hat', i); return i
        ? [L('hee', tt('chapters/ch11.69')), L('sys', tt('chapters/ch11.70'), () => { G.shake = 5; sfx('gohome'); }), L('hee', tt('chapters/ch11.71'))]
        : [L('hee', tt('chapters/ch11.72'), () => { const A = A_(); A.hee.hat = true; A.hee.mess = false; sfx('ding'); }), L('note11', tt('chapters/ch11.73'), () => nt([tt('chapters/ch11.74'), tt('chapters/ch11.75')])) ]; } },
      L('hee', tt('chapters/ch11.76'), () => { const A = A_(); A.hee.fist = true; A.hee.dir = 'right'; sfx('smash'); })] },
  { play: () => stroll(MARKET11()) },
  { dur: 0.3 }
];
/** 시장 탐문: 보리가 짖으면 처음 보는 사람, 얌전하면 전에 만난 사람 (희수는 아직 모름) */
const MARKET11 = () => ({
  w: 540, from: 40, need: 2, bg: drawMarket11, look: () => ({ hat: hatOn(), mess: !hatOn() }), hide: { x0: 306, x1: 380, at: 366 },
  front(SW, SH, gy, T, cam) { const x = 366 - cam; if (x < -30 || x > SW + 30) return; fr(x - 15, gy - 26, 2, 35, '#2b1b24'); fr(x + 13, gy - 26, 2, 35, '#2b1b24'); for (let r = 0; r < 3; r++) { fr(x - 17, gy - 20 + r * 11, 34, 3, '#2b1b24'); fr(x - 16, gy - 19 + r * 11, 32, 1, '#e0b078'); for (let i = 0; i < 3; i++) hat11At(x - 10 + i * 10, gy - 5 + r * 11); } },
  full: tt('chapters/ch11.77'),
  intro: [L('hee', tt('chapters/ch11.78'))],
  spots: [{ x: 268, r: 24, fear: 1, lines: [L('sys', tt('chapters/ch11.79')), L('hee', tt('chapters/ch11.80'))] }],
  npcs: [
    { k: 'taxi11', x: 124, bark: 1, name: tt('chapters/ch11.81'), lines: () => [
      L('taxi11', tt('chapters/ch11.82')), L('hee', tt('chapters/ch11.83')), L('taxi11', tt('chapters/ch11.84')), L('hee', tt('chapters/ch11.85')), L('taxi11', tt('chapters/ch11.86')), L('hee', tt('chapters/ch11.87'))], again: () => [L('taxi11', tt('chapters/ch11.88')), L('hee', tt('chapters/ch11.89'))] },
    { k: 'tourF', x: 156, bark: 1, name: tt('chapters/ch11.90'), lines: () => [
      L('pair11', tt('chapters/ch11.91')), L('hee', tt('chapters/ch11.92'), () => sfx('ding')), L('pair11', tt('chapters/ch11.93')), L('hee', tt('chapters/ch11.94'))], again: () => [L('pair11', tt('chapters/ch11.95'))] },
    { k: 'juice11', x: 210, bark: 1, name: tt('chapters/ch11.96'), lines: () => [
      L('juice11', tt('chapters/ch11.97')), L('hee', tt('chapters/ch11.98')), L('juice11', tt('chapters/ch11.99')), L('hee', tt('chapters/ch11.100'))], again: () => [L('juice11', tt('chapters/ch11.101'))] },
    { k: 'hatm11', x: 330, name: tt('chapters/ch11.102'), lines: () => [
      L('sys', tt('chapters/ch11.103')),
      L('hee', tt('chapters/ch11.104')), L('hatm11', tt('chapters/ch11.105')), L('hee', tt('chapters/ch11.106'), () => { G.shake = 4; sfx('warn'); }),
      L('hatm11', tt('chapters/ch11.107')), L('hee', tt('chapters/ch11.108')), L('hatm11', tt('chapters/ch11.109')),
      { who: 'sys', text: tt('chapters/ch11.110'), opts: [tt('chapters/ch11.111'), tt('chapters/ch11.112')], pick: i => i
        ? [L('hatm11', tt('chapters/ch11.113')), L('hee', tt('chapters/ch11.114'))]
        : [L('hatm11', tt('chapters/ch11.115')), L('note11', tt('chapters/ch11.116'))] },
      L('sys', tt('chapters/ch11.117')), L('hatm11', tt('chapters/ch11.118')), L('hus', tt('chapters/ch11.52')), L('hatm11', tt('chapters/ch11.119'))], again: () => [L('hatm11', tt('chapters/ch11.120')), L('hus', tt('chapters/ch11.52'))] },
    { k: 'fishC', x: 466, name: tt('chapters/ch11.121'), lines: () => [
      L('tack11', tt('chapters/ch11.122')), L('hee', tt('chapters/ch11.123')), L('tack11', tt('chapters/ch11.124')), L('hee', tt('chapters/ch11.125')), L('tack11', tt('chapters/ch11.126'))], again: () => [L('tack11', tt('chapters/ch11.127'))] }
  ],
  outro: [L('hee', tt('chapters/ch11.128')), L('hatm11', tt('chapters/ch11.129')), L('hee', tt('chapters/ch11.130')), L('hus', tt('chapters/ch11.131'))]
});

// ---------- STAGE 42 렌터카 주차장 ----------
const CH11_RENT = [
  { scene: 'jrent11', bgm: 'story', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { hee: H11({ x: -28, pose: 'idle', dir: 'left' }), hus: { x: 0 }, bori: { x: -42, pose: 'sit', face: -1, y: 8 }, folk11: { k: 'rent11', x: -66 } }); },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch11.132')),
      L('rent11', tt('chapters/ch11.133')),
      L('hus', tt('chapters/ch11.134')),
      L('hee', tt('chapters/ch11.135')),
      L('rent11', tt('chapters/ch11.136')),
      L('hee', tt('chapters/ch11.137')),
      L('rent11', tt('chapters/ch11.138')),
      L('note11', tt('chapters/ch11.139'), () => nt([tt('chapters/ch11.140'), tt('chapters/ch11.141')])),
      L('sys', tt('chapters/ch11.142'), () => { const A = A_(); A.hee.dir = 'right'; A.folk11 = null; A.hus.x = 26; A.navi11 = 1; sfx('open'); }),
      L('navi11', tt('chapters/ch11.143')),
      L('navi11', tt('chapters/ch11.144')),
      L('hee', tt('chapters/ch11.145'), say11),
      L('navi11', tt('chapters/ch11.146'), unsay),
      L('sys', tt('chapters/ch11.147'), () => { const A = A_(), t = G.time; A.navi11 = 0; A.nocar = 1; G.shake = 7; A.mons = [{ type: 'navi11', x: 78, y: 4, t0: t, sc: 1.7 }, { type: 'jcar11', x: 30, y: 18, t0: t + 0.3 }, { type: 'jcone11', x: 106, y: 22, t0: t + 0.5 }]; sfx('boss'); }),
      L('hee', tt('chapters/ch11.148'), () => { const A = A_(); A.hee.fist = true; sfx('smash'); })] },
  { dur: 0.4 }
];
/** 가는 길에: 접힌 지도 */
const CH11_MAP = [
  { scene: 'jrent11', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { hee: H11({ x: -20, pose: 'idle', dir: 'right' }), hus: { x: 14 }, bori: { x: -38, pose: 'sit', face: 1, y: 7 } }); },
    delay: 0.4, lines: [
      L('sys', tt('chapters/ch11.149'), () => { A_().map11 = G.time; sfx('open'); }),
      L('hee', tt('chapters/ch11.150')),
      L('hus', tt('chapters/ch11.151')),
      L('hee', tt('chapters/ch11.152')),
      L('hus', tt('chapters/ch11.153')),
      L('note11', tt('chapters/ch11.154'), () => { A_().map11 = 0; nt([tt('chapters/ch11.155'), tt('chapters/ch11.156')]); })] }
];
const CH11_NAVI = [
  { scene: 'jrent11', bgm: 'dark',
    init(A) { clearA(A); sync11(); Object.assign(A, { nocar: 1, hee: H11({ x: -48, pose: 'idle', dir: 'right' }), hus: { x: -20 }, bori: { x: -66, pose: 'sit', face: 1, y: 7 }, mons: [{ type: 'navi11', x: 62, y: 5, t0: G.time - 1, sc: 1.9 }] }); },
    delay: 0.4, lines: [L('navi11', tt('chapters/ch11.157')), L('hee', tt('chapters/ch11.158'), () => { A_().hee.dir = 'left'; }), L('hus', tt('chapters/ch11.159')), L('navi11', tt('chapters/ch11.160'), () => { A_().hee.dir = 'right'; G.shake = 7; sfx('boss'); })] }
];
const CH11_NAVI2 = [
  { scene: 'jrent11', bgm: 'dark',
    init(A) { CH11_NAVI[0].init(A); },
    delay: 0.3, lines: [L('navi11', tt('chapters/ch11.161')), L('navi11', tt('chapters/ch11.162'), () => { G.shake = 7; sfx('slam'); }), L('hee', tt('chapters/ch11.163')), L('hus', '….')] }
];
const CH11_NAVI3 = [
  { scene: 'jrent11', bgm: 'story',
    init(A) { clearA(A); sync11(); Object.assign(A, { navi11: 1, hee: H11({ x: -20, pose: 'idle', dir: 'right' }), hus: { x: 18 }, bori: { x: -38, pose: 'sit', face: 1, y: 7 } }); },
    delay: 0.5, lines: [L('navi11', tt('chapters/ch11.164')), L('navi11', tt('chapters/ch11.165'), () => sfx('warn')), L('hee', tt('chapters/ch11.166'), say11), L('hus', tt('chapters/ch11.167'), () => { unsay(); sfx('gohome'); })] }
];

// ---------- STAGE 43 귤밭 ----------
const CH11_FARM = [
  { scene: 'jride11', bgm: 'home', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { ride11: G.time, dim: 0 }); },
    delay: 0.9, lines: [
      L('hee', tt('chapters/ch11.168')),
      L('hus', tt('chapters/ch11.169')),
      L('hee', tt('chapters/ch11.170')),
      L('sys', tt('chapters/ch11.171'), () => { A_().dimT = 1; }),
      L('sys', tt('chapters/ch11.172'))] },
  { dur: 0.8, init(A) { A.dim = 1.4; } },
  { scene: 'jfarm11', bgm: 'story', update: up11,
    init(A) { clearA(A); Object.assign(A, { hee: H11({ x: -20, pose: 'idle', dir: 'right' }), hus: { x: 14 }, bori: { x: -36, pose: 'sit', face: 1, y: 8 } }); },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch11.173')),
      L('hee', tt('chapters/ch11.174')),
      L('hus', tt('chapters/ch11.175')),
      L('hee', tt('chapters/ch11.176')),
      L('hus', tt('chapters/ch11.177')),
      L('hee', tt('chapters/ch11.178'), () => { A_().hee.dir = 'down'; }),
      L('gran11', tt('chapters/ch11.179'), () => { const A = A_(); A.folk = [{ k: 'gran11', x: 50, flip: 1 }]; A.hee.dir = 'right'; A.hus.x = -46; A.bori.x = 34; A.bori.face = 1; }),
      L('sys', tt('chapters/ch11.180')),
      L('gran11', tt('chapters/ch11.181')),
      L('hee', tt('chapters/ch11.182')),
      L('gran11', tt('chapters/ch11.183')),
      L('sys', tt('chapters/ch11.184')),
      L('hee', tt('chapters/ch11.185'), say11),
      L('hee', tt('chapters/ch11.186'), unsay),
      L('sys', tt('chapters/ch11.187'), () => { nt([tt('chapters/ch11.188'), tt('chapters/ch11.102'), tt('chapters/ch11.121'), tt('chapters/ch11.189')]); }),
      L('hee', tt('chapters/ch11.190')),
      L('hee', tt('chapters/ch11.191'), () => { say11(); G.shake = 5; sfx('warn'); }),
      L('hee', tt('chapters/ch11.192'), unsay),
      L('bori', tt('chapters/ch11.193'), () => { const A = A_(); A.bori.jump = true; A.paw11 = [{ x: 50, y: 40 }]; sfx('bark'); }),
      L('hee', tt('chapters/ch11.194'), () => { A_().bori.jump = false; }),
      L('gran11', tt('chapters/ch11.195')),
      L('hee', tt('chapters/ch11.196')),
      L('gran11', tt('chapters/ch11.197')),
      L('hee', tt('chapters/ch11.198'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch11.199')),
      L('note11', tt('chapters/ch11.200'), () => nt([tt('chapters/ch11.201'), tt('chapters/ch11.202')], tt('chapters/ch11.203'))),
      L('gran11', tt('chapters/ch11.204'), () => { A_().hee.dir = 'right'; }),
      L('hee', tt('chapters/ch11.205')),
      L('gran11', tt('chapters/ch11.206'), () => { A_().box11 = 1; sfx('slam'); }),
      L('hee', tt('chapters/ch11.207')),
      L('gran11', tt('chapters/ch11.208'), () => { A_().box11 = 2; sfx('slam'); }),
      L('hus', tt('chapters/ch11.209')),
      L('sys', tt('chapters/ch11.210'), () => { const A = A_(), t = G.time; A.box11 = 0; A.folk = null; A.paw11 = null; A.bori.x = -4; G.shake = 7; A.mons = [{ type: 'jbox11', x: 40, y: 12, t0: t }, { type: 'jbox11', x: 64, y: 4, t0: t + 0.2 }, { type: 'jgyul11', x: 86, y: 16, t0: t + 0.35 }, { type: 'jbox11', x: 106, y: 8, t0: t + 0.5 }]; sfx('boss'); }),
      L('box11', tt('chapters/ch11.211')),
      L('hee', tt('chapters/ch11.212'), () => { const A = A_(); A.hee.fist = true; sfx('smash'); })] },
  { dur: 0.4 }
];
/** 가는 길에: 낚싯줄이 묶인 나무 */
const CH11_TREE = [
  { scene: 'jfarm11', bgm: 'story', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { tree11: { x: 58 }, hee: H11({ x: 6, pose: 'idle', dir: 'right' }), hus: { x: -28 }, bori: { x: -8, pose: 'sit', face: 1, y: 8 } }); },
    delay: 0.5, lines: [
      L('sys', tt('chapters/ch11.213')),
      L('hee', tt('chapters/ch11.214')),
      L('hus', tt('chapters/ch11.215')),
      L('hee', tt('chapters/ch11.216'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch11.217')),
      L('hee', tt('chapters/ch11.218')),
      L('note11', tt('chapters/ch11.219'), () => nt([tt('chapters/ch11.220'), tt('chapters/ch11.221')])),
      L('sys', tt('chapters/ch11.222'), () => { const A = A_(); A.hee.dir = 'down'; A.gyul11 = 6; sfx('pop'); }),
      L('hee', tt('chapters/ch11.223'), () => { const A = A_(); A.gyul11 = 0; A.hee.alert = true; sfx('lvl'); }),
      L('hus', tt('chapters/ch11.224'), unsay),
      L('hee', tt('chapters/ch11.225'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch11.226'))] }
];
const boxIn = A => { clearA(A); sync11(); Object.assign(A, { hee: H11({ x: -48, pose: 'idle', dir: 'right' }), hus: { x: -78 }, bori: { x: -26, pose: 'sit', face: 1, y: 7 }, mons: [{ type: 'crate11', x: 60, y: 6, t0: G.time - 1, sc: 1.9 }] }); };
const CH11_CRATE = [{ scene: 'jfarm11', bgm: 'dark', init: boxIn, delay: 0.4, lines: [L('crate11', tt('chapters/ch11.227')), L('crate11', tt('chapters/ch11.228'), () => { G.shake = 5; sfx('slam'); }), L('hee', tt('chapters/ch11.229')), L('crate11', tt('chapters/ch11.230'), () => { G.shake = 7; sfx('boss'); })] }];
const CH11_CRATE2 = [{ scene: 'jfarm11', bgm: 'dark', init: boxIn, delay: 0.3, lines: [L('crate11', tt('chapters/ch11.231')), L('hee', tt('chapters/ch11.232'), () => { say11(); G.shake = 6; sfx('warn'); }), L('crate11', tt('chapters/ch11.233'), unsay), L('hee', tt('chapters/ch11.234'))] }];
const CH11_CRATE3 = [
  { scene: 'jfarm11', bgm: 'story', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { hee: H11({ x: -18, pose: 'idle', dir: 'right' }), hus: { x: -52 }, bori: { x: -36, pose: 'sit', face: 1, y: 8 }, box11: 1 }); },
    delay: 0.5, lines: [
      L('hee', tt('chapters/ch11.235')),
      L('crate11', tt('chapters/ch11.236')),
      L('hee', tt('chapters/ch11.237')),
      L('crate11', tt('chapters/ch11.238')),
      L('sys', tt('chapters/ch11.239'), () => { A_().rib11 = 1; sfx('ding'); }),
      L('gran11', tt('chapters/ch11.240'), () => { A_().folk = [{ k: 'gran11', x: 66, flip: 1 }]; }),
      L('hee', tt('chapters/ch11.241')),
      L('hus', tt('chapters/ch11.242'), () => { A_().hus.x = 40; G.shake = 4; sfx('gohome'); })] }
];

// ---------- STAGE 44 돌담길 (앞에 보리의 기억) ----------
export const LEG = s => L('leg11', s);
const CH11_WALL = [
  { scene: 'jfarm11', bgm: 'story', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { hee: { x: -14, pose: 'idle', dir: 'right', mess: true }, hus: { x: -44 }, bori: { x: 10, pose: 'sit', face: -1, y: 8 } }); },
    delay: 0.6, lines: [
      L('hee', tt('chapters/ch11.243')),
      L('hee', tt('chapters/ch11.244'), () => { A_().bori.hold = 'hat11'; }),
      L('sys', tt('chapters/ch11.245'), () => { A_().hazeT = 1; })] },
  { play: () => memory({ L: {
    a: [L('sys', tt('chapters/ch11.246')), LEG(tt('chapters/ch11.247'))],
    h1: [LEG(tt('chapters/ch11.248'))],
    h3: [LEG(tt('chapters/ch11.249'))],
    small: [LEG(tt('chapters/ch11.250'))],
    dog: [L('sys', tt('chapters/ch11.251')), LEG(tt('chapters/ch11.252'))],
    dog2: [L('sys', tt('chapters/ch11.253'))],
    none: [LEG('….'), L('sys', tt('chapters/ch11.254'))],
    sew: [LEG(tt('chapters/ch11.255')), LEG(tt('chapters/ch11.256')), L('sys', tt('chapters/ch11.257'))],
    last: [L('sys', tt('chapters/ch11.258')), LEG(tt('chapters/ch11.259'))],
    up: [L('sys', tt('chapters/ch11.260')), LEG(tt('chapters/ch11.261')), L('sys', tt('chapters/ch11.262'))],
    take: [L('sys', tt('chapters/ch11.263')), LEG(tt('chapters/ch11.264')), L('sys', tt('chapters/ch11.265')), L('sys', tt('chapters/ch11.266'))]
  } }) },
  { scene: 'jfarm11', bgm: 'story', update: up11,
    init(A) { clearA(A); Object.assign(A, { hee: H11({ x: -20, pose: 'idle', dir: 'right' }), hus: { x: -50 }, bori: { x: 14, pose: 'sit', face: 1, y: 8, pant: true } }); },
    delay: 0.5, lines: [
      L('hee', tt('chapters/ch11.267')),
      L('sys', tt('chapters/ch11.268'), () => { const A = A_(); A.bori.x = 96; A.bori.pose = 'run'; sfx('bark'); }),
      L('hee', tt('chapters/ch11.269'), () => { A_().hee.fist = true; sfx('smash'); })] },
  { dur: 0.4 },
  { scene: 'jwall11', bgm: 'story', update: up11,
    init(A) { clearA(A); Object.assign(A, { hee: H11({ x: -44, pose: 'idle', dir: 'right' }), hus: { x: -76 }, bori: { x: 12, pose: 'sit', face: 1, y: 7 }, haru11: [{ x: 44, k: 0 }, { x: 78, k: 1 }] }); },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch11.270')),
      L('sys', tt('chapters/ch11.271'), () => { A_().paw11 = [{ x: 44, y: 64 }, { x: 78, y: 64 }]; sfx('ding'); }),
      L('hee', tt('chapters/ch11.272'), say11),
      L('haru11', tt('chapters/ch11.273'), () => { unsay(); A_().haru11[0].up = 1; }),
      L('hee', tt('chapters/ch11.274')),
      L('harub11', tt('chapters/ch11.275'), () => { const h = A_().haru11; h[0].up = 0; h[1].up = 1; }),
      L('haru11', tt('chapters/ch11.276'), () => { const h = A_().haru11; h[0].up = 1; h[1].up = 0; }),
      L('hee', tt('chapters/ch11.277')),
      L('haru11', tt('chapters/ch11.278')),
      L('hee', tt('chapters/ch11.279')),
      L('haru11', tt('chapters/ch11.280')),
      L('harub11', tt('chapters/ch11.281'), () => { const h = A_().haru11; h[0].up = 0; h[1].up = 1; }),
      L('haru11', tt('chapters/ch11.282'), () => { const h = A_().haru11; h[0].up = 1; h[1].up = 0; G.shake = 3; }),
      L('hee', tt('chapters/ch11.283')),
      L('haru11', tt('chapters/ch11.284')),
      L('note11', tt('chapters/ch11.285'), () => nt([tt('chapters/ch11.286'), tt('chapters/ch11.287')])),
      L('harub11', tt('chapters/ch11.288'), () => { const h = A_().haru11; h[0].up = 0; h[1].up = 1; }),
      L('haru11', tt('chapters/ch11.289'), () => { const A = A_(); A.haru11.forEach(h => { h.up = 1; }); A.paw11 = null; G.shake = 7; sfx('boss'); }),
      L('hee', tt('chapters/ch11.290'), () => { A_().hee.fist = true; sfx('smash'); })] },
  { dur: 0.4 }
];
/** 가는 길에: 조약돌 발자국 (고르기 2) */
const CH11_FOOT = [
  { scene: 'jwall11', bgm: 'story', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { foot11: { x: 24 }, hee: H11({ x: -26, pose: 'idle', dir: 'right' }), hus: { x: -58 }, bori: { x: -8, pose: 'sit', face: 1, y: 9 } }); },
    delay: 0.5, lines: [
      L('sys', tt('chapters/ch11.291')),
      L('sys', tt('chapters/ch11.292'), () => { const A = A_(); A.hee.x = 29; A.hee.y = 12; A.hee.dir = 'down'; sfx('ding'); }),
      L('hee', tt('chapters/ch11.293')),
      L('sys', tt('chapters/ch11.294'), () => { const A = A_(); A.bori.x = 50; A.bori.y = 14; A.bori.face = -1; sfx('ding'); }),
      L('hee', tt('chapters/ch11.295')),
      L('hus', tt('chapters/ch11.296')),
      { who: 'sys', text: tt('chapters/ch11.297'), opts: [tt('chapters/ch11.298'), tt('chapters/ch11.299')], pick(i) { pick11('photo', i); return i ? [
        L('hee', tt('chapters/ch11.300')),
        L('sys', tt('chapters/ch11.301'), () => { const A = A_(); A.hee.dir = 'right'; sfx('ding'); }),
        L('sys', tt('chapters/ch11.302'), () => pho11('sly11')), L('bori', tt('chapters/ch11.303'), () => { pho11(null); sfx('bark'); })] : [
        L('sys', tt('chapters/ch11.304'), () => { A_().hus.x = 6; }),
        L('hee', tt('chapters/ch11.305')), L('hus', tt('chapters/ch11.306')),
        L('sys', tt('chapters/ch11.307'), () => { CUT.light = 1; sfx('ding'); pho11('foot11'); }),
        L('hee', tt('chapters/ch11.308')), L('hee', tt('chapters/ch11.309'), () => { G.shake = 4; sfx('lvl'); }),
        L('sys', tt('chapters/ch11.310'), () => pho11(null))]; } },
      L('hee', tt('chapters/ch11.311')), L('hus', tt('chapters/ch11.312'))] }
];
const haruIn = A => { clearA(A); sync11(); Object.assign(A, { hee: H11({ x: -40, pose: 'idle', dir: 'right' }), hus: { x: -72 }, bori: { x: -18, pose: 'sit', face: 1, y: 7 }, haru11: [{ x: 44, k: 0, up: 1 }, { x: 80, k: 1 }] }); };
const CH11_HARU = [{ scene: 'jwall11', bgm: 'dark', init: haruIn, delay: 0.4, lines: [L('haru11', tt('chapters/ch11.313')), L('harub11', tt('chapters/ch11.314')), L('hee', tt('chapters/ch11.315'), () => { G.shake = 6; sfx('boss'); })] }];
const CH11_HARU2 = [{ scene: 'jwall11', bgm: 'dark', init: haruIn, delay: 0.3, lines: [L('harub11', tt('chapters/ch11.316')), L('haru11', tt('chapters/ch11.317'))] }];
const CH11_HARU3 = [
  { scene: 'jwall11', bgm: 'story', init: haruIn, delay: 0.5, lines: [
    L('haru11', tt('chapters/ch11.318')), L('hee', tt('chapters/ch11.319')), L('haru11', tt('chapters/ch11.320')),
    L('harub11', tt('chapters/ch11.321'), () => { const h = A_().haru11; h[0].up = 0; h[1].up = 1; }),
    L('haru11', tt('chapters/ch11.322'), () => { const h = A_().haru11; h[0].up = 1; h[1].up = 0; }),
    L('hee', tt('chapters/ch11.323')), L('haru11', tt('chapters/ch11.324')), L('hee', '….'),
    L('hus', tt('chapters/ch11.325'), () => { A_().hus.x = -20; sfx('gohome'); }), L('harub11', tt('chapters/ch11.326'))] }
];

// ---------- FINAL 바람 언덕 (앞에 돌담 위 해 질 무렵) ----------
const CH11_WIND = [
  { scene: 'jwall11', bgm: 'home', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { dusk: 1, wall11: { hat: hatOn(), mess: !hatOn() } }); },
    delay: 1.2, lines: [
      L('sys', tt('chapters/ch11.327')),
      L('hee', tt('chapters/ch11.328')), L('hus', tt('chapters/ch11.329')), L('hee', tt('chapters/ch11.330')), L('hus', tt('chapters/ch11.331')),
      L('hee', tt('chapters/ch11.332')),
      L('sys', tt('chapters/ch11.333')),
      L('hus', tt('chapters/ch11.334')),
      L('hee', tt('chapters/ch11.335')),
      L('hus', tt('chapters/ch11.336')),
      L('sys', tt('chapters/ch11.337')),
      L('hus', tt('chapters/ch11.338')),
      L('sys', tt('chapters/ch11.339')),
      L('hee', tt('chapters/ch11.340')),
      L('hus', tt('chapters/ch11.341')),
      L('hee', tt('chapters/ch11.342')),
      L('hus', tt('chapters/ch11.343')),
      L('hee', tt('chapters/ch11.344'), () => { G.shake = 5; sfx('warn'); nt([tt('chapters/ch11.345')], tt('chapters/ch11.346')); }),
      L('bori', tt('chapters/ch11.347'), () => sfx('bark'))] },
  { dur: 0.4 },
  { scene: 'jhill11', bgm: 'story', update: up11,
    init(A) { clearA(A); Object.assign(A, { hee: H11({ x: -50, pose: 'idle', dir: 'right' }), hus: { x: -80 }, bori: { x: -30, pose: 'sit', face: 1, y: 7 }, hats11: { n: 9 }, tor11: { x: 48, hat: 1, sad: 1 } }); },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch11.348'), () => sfx('gohome')),
      L('sys', tt('chapters/ch11.349'), () => { A_().tor11.hat = 0; }),
      L('hee', tt('chapters/ch11.350'), say11),
      L('hee', tt('chapters/ch11.351'), unsay),
      L('hee', tt('chapters/ch11.352'), () => { G.shake = 4; sfx('lvl'); }),
      L('sys', tt('chapters/ch11.353')),
      L('wind11', tt('chapters/ch11.354')),
      L('wind11', tt('chapters/ch11.355')),
      L('hee', tt('chapters/ch11.356')),
      L('wind11', tt('chapters/ch11.357')),
      L('hee', tt('chapters/ch11.358')),
      L('wind11', tt('chapters/ch11.359')),
      L('wind11', tt('chapters/ch11.360'), () => { const A = A_(); G.shake = 9; A.tor11 = null; A.wind11 = 1; A.mons = [{ type: 'wind11', x: 58, y: 4, t0: G.time, sc: 1.9 }]; sfx('boss'); }),
      { who: 'wind11', text: tt('chapters/ch11.361'), when: hatOn }, { who: 'wind11', text: tt('chapters/ch11.362'), when: () => !hatOn() },
      L('hee', tt('chapters/ch11.363'), () => { A_().hee.fist = true; sfx('smash'); })] },
  { dur: 0.4 }
];
/** 가는 길에: 턱끈 */
const CH11_STRAP = [
  { scene: 'jhill11', bgm: 'story', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { wind11: 1, hee: H11({ x: -12, pose: 'idle', dir: 'down' }), hus: { x: 22 }, bori: { x: -32, pose: 'sit', face: 1, y: 8 } }); G.shake = 5; sfx('gohome'); },
    delay: 0.5, lines: [
      { who: 'sys', text: tt('chapters/ch11.364'), when: hatOn },
      { who: 'sys', text: tt('chapters/ch11.365'), when: () => !hatOn() },
      { who: 'hee', text: tt('chapters/ch11.366'), when: () => !hatOn() },
      { who: 'sys', text: tt('chapters/ch11.367'), when: () => !hatOn(), do() { const A = A_(); A.hee.hat = true; A.hee.mess = false; G.shake = 5; sfx('gohome'); } },
      L('sys', tt('chapters/ch11.368'), () => sfx('ding')),
      L('sys', tt('chapters/ch11.369')),
      L('hee', tt('chapters/ch11.370'), () => { A_().hee.dir = 'right'; }),
      L('sys', tt('chapters/ch11.371')),
      L('hus', tt('chapters/ch11.372')),
      L('hee', '….'),
      L('hee', tt('chapters/ch11.373'), () => { A_().hee.dir = 'down'; }),
      L('sys', tt('chapters/ch11.374'))] }
];
const windIn = A => { clearA(A); sync11(); Object.assign(A, { wind11: 1, hee: { x: -46, pose: 'idle', dir: 'right', hat: true }, hus: { x: -76 }, bori: { x: -24, pose: 'sit', face: 1, y: 7 }, mons: [{ type: 'wind11', x: 58, y: 5, t0: G.time - 1, sc: 1.9 }] }); };
const CH11_GALE = [{ scene: 'jhill11', bgm: 'dark', init: windIn, delay: 0.4, lines: [L('wind11', tt('chapters/ch11.375')), L('hee', tt('chapters/ch11.376'), () => { G.shake = 7; sfx('boss'); })] }];
const CH11_GALE2 = [
  { scene: 'jhill11', bgm: 'dark', init(A) { windIn(A); A.hats11 = { n: 9, fly: G.time }; G.shake = 7; sfx('gohome'); }, delay: 0.7, lines: [
    L('sys', tt('chapters/ch11.377')), L('wind11', tt('chapters/ch11.378'), () => { G.shake = 8; sfx('slam'); }),
    L('hee', tt('chapters/ch11.379')),
    L('sys', tt('chapters/ch11.380'), () => { const A = A_(); A.bori.pose = 'run'; A.bori.x = 20; A.bori.jump = true; sfx('bark'); }),
    L('sys', tt('chapters/ch11.381'), () => { const A = A_(); A.bori.pose = 'sit'; A.bori.jump = false; A.bori.hold = 'hat11'; A.hats11.n = 8; CUT.light = 0.8; sfx('ding'); }), L('hee', tt('chapters/ch11.382'), () => { A_().hee.fist = true; G.shake = 6; sfx('lvl'); })] }
];
const CH11_GALE3 = [
  { scene: 'jhill11', bgm: 'story', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { calm: 1, tor11: { x: 34, sad: 1 }, hats11: { n: 8 }, hee: { x: -22, pose: 'idle', dir: 'right', hat: true }, hus: { x: -54 }, bori: { x: -2, pose: 'sit', face: 1, y: 8 } }); },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch11.383')),
      L('wind11', tt('chapters/ch11.384')),
      L('hee', tt('chapters/ch11.385'), () => { A_().hee.dir = 'left'; }), L('hus', tt('chapters/ch11.386')), L('hee', tt('chapters/ch11.387')), L('hus', tt('chapters/ch11.386')),
      L('sys', tt('chapters/ch11.388'), () => { A_().sew11 = 1; }), L('hus', tt('chapters/ch11.255')),
      L('sys', tt('chapters/ch11.389'), () => { A_().hee.x = -34; }),
      L('hee', tt('chapters/ch11.390')), L('hus', tt('chapters/ch11.391')), L('hee', tt('chapters/ch11.392')),
      L('sys', tt('chapters/ch11.393'), () => { const A = A_(); A.sew11 = 0; A.hee.dir = 'right'; A.tor11.hat = 1; A.hats11.n = 7; sfx('ding'); }),
      L('sys', tt('chapters/ch11.394')), L('wind11', tt('chapters/ch11.395'), () => { A_().tor11.sad = 0; G.shake = 4; sfx('lvl'); }),
      L('sys', tt('chapters/ch11.396'))] }
];

// ---------- 엔딩: 수첩 정리 → 노을 → 새벽 두 시 ----------
const CH11_ENDING = [
  { scene: 'jhill11', bgm: 'home', update: up11,
    init(A) { clearA(A); sync11(); Object.assign(A, { calm: 1, dusk: 1, tor11: { x: 74, hat: 1 }, hee: { x: -18, pose: 'idle', dir: 'down', hat: true }, hus: { x: 16 }, bori: { x: -38, pose: 'sit', face: 1, y: 8 } }); },
    delay: 0.8, lines: [L('hee', tt('chapters/ch11.397'))] },
  { play: () => notebook({
    intro: tt('chapters/ch11.398'),
    pairs: [
      { a: tt('chapters/ch11.399'), b: tt('chapters/ch11.400'), c: tt('chapters/ch11.401') },
      { a: tt('chapters/ch11.402'), b: tt('chapters/ch11.403'), c: tt('chapters/ch11.404') },
      { a: tt('chapters/ch11.405'), b: tt('chapters/ch11.406'), c: tt('chapters/ch11.407') },
      { a: tt('chapters/ch11.408'), b: tt('chapters/ch11.409'), c: tt('chapters/ch11.410') }],
    wrong: (a, b) => { const n = NB11.n++; return a === 1 && b === 0 || n % 3 === 0 ? ['hee', tt('chapters/ch11.411')] : n % 3 === 1 ? ['hee', tt('chapters/ch11.412')] : ['hus', tt('chapters/ch11.413')]; }
  }) },
  { scene: 'jhill11', update: up11, init(A) { A.hee.dir = 'right'; },
    delay: 0.2, lines: [
      L('hee', tt('chapters/ch11.414')), L('hus', tt('chapters/ch11.415')),
      L('note11', tt('chapters/ch11.416'), () => nt([tt('chapters/ch11.417'), tt('chapters/ch11.418')], tt('chapters/ch11.419'))),
      L('sys', tt('chapters/ch11.420')),
      L('hee', tt('chapters/ch11.421')), L('hus', tt('chapters/ch11.422')), L('hee', tt('chapters/ch11.423')), L('hus', '….'),
      L('hee', tt('chapters/ch11.424')),
      { who: 'hee', text: tt('chapters/ch11.425'), when: () => !PICK11.photo }, { who: 'hee', text: tt('chapters/ch11.426'), when: () => !!PICK11.photo },
      { who: 'hus', text: tt('chapters/ch11.427'), when: () => !hatOn() }, { who: 'hee', text: tt('chapters/ch11.428'), when: () => !hatOn() },
      L('hus', tt('chapters/ch11.429')), L('hee', tt('chapters/ch11.430')),
      L('sys', tt('chapters/ch11.431'), () => { A_().hee.dir = 'down'; }),
      L('hus', tt('chapters/ch11.432')), L('hee', tt('chapters/ch11.433'))] },
  { dur: 0.6 },
  { scene: 'hliving', bgm: 'story', update: up11,
    init(A) { clearA(A); Object.assign(A, { night: 1, dim: 0.95, hus: { x: 20 }, bori: { x: 52, pose: 'sit', face: -1, y: 12 }, hoard11: { all: 1, no: 'lan' } }); },
    delay: 1, lines: [
      L('sys', tt('chapters/ch11.434')),
      L('sys', tt('chapters/ch11.435'), () => { const A = A_(); A.dim = 0.35; A.hee = { x: -34, pose: 'idle', dir: 'right' }; A.lan11 = { x: -18 }; sfx('ding'); }),
      L('hee', tt('chapters/ch11.436')), L('hus', tt('chapters/ch11.437')), L('hee', tt('chapters/ch11.438')), L('hus', '….'),
      L('sys', tt('chapters/ch11.439')),
      L('hee', tt('chapters/ch11.440')),
      L('hee', tt('chapters/ch11.441')), L('hus', tt('chapters/ch11.442')), L('hee', tt('chapters/ch11.443')),
      L('sys', tt('chapters/ch11.444')),
      L('hee', tt('chapters/ch11.445')), L('hus', tt('chapters/ch11.446')), L('hee', tt('chapters/ch11.447'))] },
  { dur: 0.6 }
];
const NB11 = { n: 0 };

// ---------- 필드: 따라다니는 오빠 · 모자/산발 · 걸으면서 · 가는 길에 · 보스 앞뒤 이야기 ----------
/** 걸으면서 하는 말 (싸움은 안 멈춤): [몇 초, 누가('hee'·'hus'·'bori'·'cast' 방송·'fly' 보라 풍선), 말] */
const WALK11 = [
  [[6, 'hee', tt('chapters/ch11.448')], [9, 'hus', tt('chapters/ch11.449')], [11.5, 'hee', tt('chapters/ch11.450')], [20, 'cast', tt('chapters/ch11.451')], [31, 'cast', tt('chapters/ch11.452')]],
  [[6, 'hee', tt('chapters/ch11.453')], [9, 'hus', tt('chapters/ch11.454')], [12, 'hee', tt('chapters/ch11.455')], [15, 'hus', tt('chapters/ch11.456')]],
  [[6, 'hus', tt('chapters/ch11.457')], [9, 'hee', tt('chapters/ch11.458')], [12, 'bori', '…'], [14.5, 'hee', tt('chapters/ch11.459')]],
  [[6, 'hee', tt('chapters/ch11.460')], [9, 'hus', tt('chapters/ch11.461')], [13, 'hee', tt('chapters/ch11.462')], [21, 'fly', tt('chapters/ch11.463')], [24, 'hee', tt('chapters/ch11.464')], [27, 'fly', tt('chapters/ch11.465')]]
];
/** 스테이지마다: 가는 길에 [자리, 이야기, 기록 이름] · 보스 만나면 · 절반 · 이기면 */
const FIELD11 = [
  { at: { x: 280, y: 420 }, spot: 'map', cut: CH11_MAP, meet: CH11_NAVI, half: CH11_NAVI2, win: CH11_NAVI3 },
  { at: { x: 418, y: 344 }, spot: 'tree', cut: CH11_TREE, meet: CH11_CRATE, half: CH11_CRATE2, win: CH11_CRATE3 },
  { at: { x: 196, y: 424 }, spot: 'foot', cut: CH11_FOOT, meet: CH11_HARU, half: CH11_HARU2, win: CH11_HARU3 },
  { at: { x: 280, y: 440 }, spot: 'strap', cut: CH11_STRAP, meet: CH11_GALE, half: CH11_GALE2, win: CH11_GALE3 }
];
const seen11 = k => { const C = G.pd.ch11; C.seen = C.seen || {}; if (C.seen[k]) return true; C.seen[k] = 1; saveGame(); return false; };
/** 싸우던 자리에서 이야기 → 끝나면 그 자리로 */
export function cut11(steps, then) { clearWarn10(); G.projs = G.projs.filter(p => !p.enemy); playCut(steps, () => { G.state = 'play'; showHUD(true); playBgm(G.boss && !G.boss.dead ? 'boss' : chBgm(G.zone)); if (G.P) G.P.inv = Math.max(G.P.inv, 1.6); if (then) then(); }, { hold: 1 }); }
function ch11OnZone(pd, z) {
  sync11(); const n = z - CH_Z0[11], F = FIELD11[n], B = WALK11[n], first = !chClr(pd, 11), C = pd.ch11; let i = 0, bye = 0, fly = null; C.seen = C.seen || {};
  const wind = [0.16, 0.22, 0, 0.5][n]; if (wind) { G.world.wind = { a: rand(-0.5, 0.5), k: 0, t: 0, base: wind }; G.fx.push({ k: 'mgr11', t: 0, dur: 1e9, fd: windOver, onTick(f, dt) { wind11Tick(dt); } }); }
  if (!IS_V2) G.fx.push({ k: 'head11', t: 0, dur: 1e9, x: 0, y: 0, hat: 1, layer: head11, onTick(f) { f.hat = hatOn() || !first || (n === 3 && C.seen.strap); f.y = G.P.y + 0.1; } });
  G.fx.push({ k: 'hus11', x: G.P.x - 32, y: G.P.y + 4, t: 0, dur: 1e9, mv: 0, layer: hus11Draw, onTick(f, dt) { const P = G.P, s = P.dir === 'left' ? 1 : -1, tx = P.x + (s < 0 ? -30 : 26), ty = P.y + 6, d = Math.hypot(tx - f.x, ty - f.y), k = 1 - Math.exp(-3 * dt); f.mv = d > 7 ? 1 : 0; if (d > 6) { f.x += (tx - f.x) * k; f.y += (ty - f.y) * k; } } });
  if (!first) return;
  G.fx.push({ k: 'mgr11', t: 0, dur: 1e9, onTick(f) {
    if (G.state !== 'play') return; const H = G.fx.find(q => q.k === 'hus11'), b = G.boss && !G.boss.dead ? G.boss : null, calm = !G.ult;
    if (i < B.length && f.t > B[i][0] && !b) { const [, who, s] = B[i++]; if (who === 'hee') bubble(G.P, s, 2.5); else if (who === 'hus' && H) bubble(H, s, 2.5); else if (who === 'bori' && G.bori) bubble(G.bori, s, 2); else if (who === 'cast') { word(G.P.x, G.P.y - 62, tt('chapters/ch11.466') + s, '#ffd84a', 2.8); sfx('warn'); } else if (who === 'fly') { if (!fly) { fly = { k: 'fly11', x: G.P.x - 120, y: G.P.y - 56, t: 0, dur: 11, fd: balloon11, onTick(q, dt) { q.x += (18 + q.t * 3) * dt; q.y += Math.sin(q.t * 2) * 8 * dt; } }; G.fx.push(fly); } bubble(fly, s, 2.6); } }
    if (!b && calm && !C.seen[F.spot] && f.t > 5 && (Math.hypot(G.P.x - F.at.x, G.P.y - F.at.y) < 34 || G.zoneKills >= ZONES[z].quota * 0.6 || G.bossSpawned)) { seen11(F.spot); cut11(F.cut); return; }
    if (b && calm && b.spawnT <= 0 && !C.seen['meet' + n]) { seen11('meet' + n); cut11(F.meet, () => { b.st = 'roam'; b.stT = 1.2; }); return; }
    if (b && !C.seen['half' + n]) { b.hpMin = b.maxHp * 0.5; if (b.hp <= b.hpMin && calm) { b.hpMin = 0; seen11('half' + n); cut11(F.half, () => { b.st = 'roam'; b.stT = 1; if (n === 3) catch11(b); }); return; } }
    if (G.bossDefeated && calm && !C.seen['win' + n]) { bye += 1; if (bye > 70) { seen11('win' + n); cut11(F.win); } }
  } });
  if (!C.seen[F.spot]) G.fx.push({ k: 'spot11', x: F.at.x, y: F.at.y, t: 0, dur: 1e9, gd: spot11, onTick(f) { if (C.seen[F.spot]) f.dur = f.t; } });
}
/** 가 볼 자리 표시: 보리 발자국 + 반짝이는 고리 */
export function spot11(f) { const a = 0.55 + Math.sin(f.t * 4) * 0.25; ctx.globalAlpha = a; pEll(ctx, f.x, f.y, 17, 9, 'rgba(255,216,74,0.5)'); pEll(ctx, f.x, f.y, 11, 6, 'rgba(255,250,220,0.7)'); ctx.globalAlpha = 1; pawAt(f.x, f.y - 14 - Math.abs(Math.sin(f.t * 3)) * 4, 1.1); }
function balloon11(f) { const x = Math.round(f.x), y = Math.round(f.y); pxLine(x, y + 9, x + Math.sin(f.t * 3) * 3, y + 24, '#5a3a6a'); pEll(ctx, x, y, 9, 11, '#2b1b24'); pEll(ctx, x, y, 8, 10, '#b45cff'); pEll(ctx, x - 3, y - 4, 2, 3, '#e4c0ff'); fr(x - 4, y, 2, 3, '#2b1b24'); fr(x + 3, y, 2, 3, '#2b1b24'); fr(x - 1, y + 4, 3, 1, '#2b1b24'); }

// ---------- 바람 ----------
/** 바람 방향·세기: 스테이지 바람은 천천히 바뀌고, 바람 대마왕이 부는 동안(w.gust 초)은 그 방향으로 세게 */
export function wind11Tick(dt) { const w = G.world.wind; if (!w) return; w.t += dt; if (w.gust > 0) { w.gust -= dt; w.k += (w.gk - w.k) * Math.min(1, dt * 4); const d = Math.atan2(Math.sin(w.ga - w.a), Math.cos(w.ga - w.a)); w.a += d * Math.min(1, dt * 6); return; } const lull = Math.sin(w.t * 0.5) * 0.5 + 0.5; w.k += (w.base * (0.4 + lull * 0.6) - w.k) * Math.min(1, dt * 1.5); if (w.t > (w.nx || 7)) { w.nx = w.t + rand(6, 10); w.ta = choice([0, 1, 2, 3, 4, 5, 6, 7]) * 0.7854; } if (w.ta != null) { const d = Math.atan2(Math.sin(w.ta - w.a), Math.cos(w.ta - w.a)); w.a += d * Math.min(1, dt * 1.2); } }
/** 다른 곳(사냥터·보스 타워)에서 싸울 때도 바람이 불게 */
function windOf(e) { const W = G.world; if (!W.wind) W.wind = { a: 0, k: 0, t: 0, base: 0.12 }; if (!e.wm) { e.wm = 1; if (!G.fx.some(f => f.k === 'mgr11' && f.fd)) G.fx.push({ k: 'mgr11', t: 0, dur: 1e9, fd: windOver, onTick(f, dt) { wind11Tick(dt); } }); G.fx.push({ k: 'sock11', ent: e, t: 0, dur: 1e9, fd: sock11, onTick(f) { if (e.dead) f.dur = f.t; } }); } return W.wind; }
/** 절반: 보리가 모자를 하나 물어 옴 → 대마왕이 5초 동안 얼떨떨 */
function catch11(e) { const B = G.bori; e.stun = Math.max(e.stun, 5); word(e.x, e.y - e.h - 14, tt('chapters/ch11.467'), '#ffa62e', 2.4); sfx('lvl'); if (B) { B.jump = 1.4; bubble(B, tt('chapters/ch11.347'), 1.6); } }

// ---------- 보스 공용 ----------
/** 직접 그리는 탄 */
export const shot11 = (e, a, spd, pd, r) => { shootAt(e, 'pebble', a, spd); const p = G.projs[G.projs.length - 1]; p.pd = pd; if (r) p.r = r; return p; };
const gyulP = p => { const x = Math.round(p.x), y = Math.round(p.y); pc(x, y, 5, '#2b1b24'); pc(x, y, 4, '#ff9a2e'); fr(x - 2, y - 2, 2, 1, '#ffd79a'); fr(x, y - 5, 2, 2, '#4f9a3f'); };
const rockP = p => { const x = Math.round(p.x), y = Math.round(p.y); pc(x, y, 5, '#2b1b24'); pc(x, y, 4, '#7c7484'); fr(x - 2, y - 2, 2, 2, '#a8a0b0'); fr(x + 1, y + 1, 1, 1, '#4a4452'); };
const leafP = p => { ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate(p.rot); fr(-6, -2, 12, 4, '#2b1b24'); fr(-5, -1, 10, 2, '#cfeefa'); fr(-5, -1, 4, 1, '#ffffff'); ctx.restore(); };
/** 던졌다가 돌아오는 모자 */
function hatBoom(e, a, len) { const x0 = e.x, y0 = e.y - 14; G.fx.push({ k: 'hatB', x: x0, y: y0, t: 0, dur: 2.2, hit: 0, fd: hatFx, onTick(f, dt) { const p = f.t / f.dur, q = Math.sin(p * 3.1416), w = Math.sin(p * 6.283) * 34; if (e.dead) { f.dur = f.t; return; } f.x = x0 + (e.x - x0) * p + Math.cos(a) * len * q - Math.sin(a) * w; f.y = y0 + (e.y - 14 - y0) * p + Math.sin(a) * len * q * 0.8 + Math.cos(a) * w; f.hit -= dt; if (f.hit <= 0 && Math.hypot(G.P.x - f.x, G.P.y - 6 - f.y) < 14) { f.hit = 0.7; hurtPlayer(e.atk * 1.15, e); } } }); }
/** 혼자 도는 작은 회오리 */
function tor11(e, x, y, dur) { G.fx.push({ k: 'tor11', x, y, t: 0, dur, hit: 0.6, a: rand(0, 6.28), layer(f) { const s = Math.min(1, f.t * 3, (f.dur - f.t) * 3); shadow(f.x, f.y, 12); for (let i = 0; i < 6; i++) { const w = (4 + i * 2.2) * s, d = Math.sin(f.t * 12 + i) * 2; pEll(ctx, Math.round(f.x + d), Math.round(f.y - 3 - i * 5), Math.round(w) + 1, 3, '#5a9ab8'); pEll(ctx, Math.round(f.x + d), Math.round(f.y - 3 - i * 5), Math.max(1, Math.round(w)), 2, '#cfeefa'); } }, onTick(f, dt) { if (e.dead) { f.dur = f.t; return; } const P = G.P, b = Math.atan2(P.y - f.y, P.x - f.x), d = Math.atan2(Math.sin(b - f.a), Math.cos(b - f.a)); f.a += clamp(d, -1.5 * dt, 1.5 * dt); f.x += Math.cos(f.a) * 58 * dt; f.y += Math.sin(f.a) * 58 * dt; f.hit -= dt; if (f.hit <= 0 && Math.hypot(P.x - f.x, P.y - f.y) < 15) { f.hit = 0.9; hurtPlayer(e.atk * 1.1, e); P.kbx = Math.cos(f.a) * 130; P.kby = Math.sin(f.a) * 130; } } }); }
/** 가로줄로 굴러오는 귤: 예고 줄 → 큰 귤이 끝에서 끝까지 */
function roll11(e, y, dir, wait) { G.fx.push({ k: 'line', x: 16, y, a: 0, len: G.world.W - 32, w: 26, t: 0, dur: wait, onEnd() { if (e.dead) return; sfx('gohome'); G.fx.push({ k: 'roll11', x: dir > 0 ? 10 : G.world.W - 10, y: y + 6, t: 0, dur: 1.5, hit: 0, layer(f) { shadow(f.x, f.y + 2, 15); ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y - 11)); ctx.rotate(f.t * 9 * dir); pc(0, 0, 14, '#2b1b24'); pc(0, 0, 13, '#ff9a2e'); pc(-4, -4, 4, '#ffc06a'); fr(-2, -14, 4, 4, '#4f9a3f'); for (let i = 0; i < 6; i++) fr(Math.cos(i * 1.05) * 8, Math.sin(i * 1.05) * 8, 1, 1, '#d87418'); ctx.restore(); }, onTick(f, dt) { if (e.dead) { f.dur = f.t; return; } f.x += dir * 400 * dt; f.hit -= dt; if (f.hit <= 0 && Math.abs(G.P.x - f.x) < 17 && Math.abs(G.P.y - 4 - y) < 16) { f.hit = 1; hurtPlayer(e.atk * 1.5, e); G.P.kbx = dir * 160; } } }); } }); }
/** 다 같이 쓰는 순서표: 돌아다니다 stT 가 되면 다음 패턴 */
export const next11 = (e, list) => { e.cyc = (e.cyc == null ? -1 : e.cyc) + 1; return e.st = list[e.cyc % list.length]; };
export const calm11 = (e, enr) => { e.st = 'roam'; e.stT = enr ? 0.8 : 1.4; };
const DIR11 = [[0, tt('chapters/ch11.468')], [Math.PI, tt('chapters/ch11.469')], [-Math.PI / 2, tt('chapters/ch11.470')], [Math.PI / 2, tt('chapters/ch11.471')]];

/** 내비 대마왕: 가라는 쪽이 안전 (보라색으로 지지직거리면 거짓말 → 반대쪽) */
function arrowPat(e, enr) {
  const P = G.P, W = G.world, lie = Math.random() < (enr ? 0.5 : 0.34) && e.cyc > 0, ok = DIR11.filter(([a]) => { const x = P.x + Math.cos(+a) * 92, y = P.y + Math.sin(+a) * 80; return x > 26 && x < W.W - 26 && y > o9Top() + 6 && y < W.H - 34; }), d = choice(ok.length ? ok : DIR11), real = +d[0], shown = lie ? real + Math.PI : real, name = lie ? DIR11.find(([a]) => Math.abs(Math.cos(+a) - Math.cos(shown)) < 0.1 && Math.abs(Math.sin(+a) - Math.sin(shown)) < 0.1) : d, x0 = P.x, y0 = P.y, cx = Math.cos(real), cy = Math.sin(real), dur = enr ? 1.35 : 1.6; e.stT = dur + 0.3;
  bubble(e, lie ? tt('chapters/ch11.472') + (name || d)[1] + tt('chapters/ch11.473') : (name || d)[1] + tt('chapters/ch11.474'), dur); sfx(lie ? 'warn' : 'select'); G.fx.push({ k: 'arrow11', ent: P, a: shown, lie, x: 0, y: 0, t: 0, dur, fd: arrow11 });
  G.fx.push({ k: 'half11', x: x0, y: y0, t: 0, dur, goto: { x: x0 + cx * 50, y: y0 + cy * 44 }, gd(f) { const p = f.t / f.dur, c = lie ? '192,74,255' : '58,134,255'; for (let i = 0; i < 9; i++) { const q = (i - 4) * 40, X = x0 - cy * q, Y = y0 + cx * q; ctx.globalAlpha = 0.25 + p * 0.5; for (let k = 0; k < 4; k++) { const s = ((f.t * 1.4 + k / 4) % 1) * 26; ctx.fillStyle = `rgba(${c},0.8)`; ctx.fillRect(Math.round(X + Math.cos(shown) * (s - 13)) - 2, Math.round(Y + Math.sin(shown) * (s - 13)) - 2, 4, 4); } } ctx.globalAlpha = 1; },
    onEnd() { if (e.dead || G.state !== 'play') return; const far = (P.x - x0) * cx + (P.y - y0) * cy; G.shake = 6; sfx('slam'); for (let i = 0; i < 12; i++) { const q = rand(-150, 150), r = rand(0, 130); burst(x0 - cy * q - cx * r, y0 + cx * q - cy * r, i % 2 ? '#ff5a6e' : '#ffd84a', 5, 90); } if (far < 22) { hurtPlayer(e.atk * 1.7, e); word(P.x, P.y - 36, lie ? tt('chapters/ch11.475') : tt('chapters/ch11.476'), '#ff5a6e', 1.6); } else word(P.x, P.y - 36, tt('chapters/ch11.477'), '#7cf07c', 1.4); } });
}
/** 과속 단속: 셋을 세고 찰칵 — 그 순간 멈춰 있어야 함 */
function camPat(e, enr) {
  const dur = enr ? 1.5 : 1.8; e.stT = dur + 0.7; bubble(e, tt('chapters/ch11.478'), dur); sfx('warn');
  G.fx.push({ k: 'cam11', x: 0, y: 0, t: 0, dur: dur + 0.55, hit: 0, fd(f) { const P = G.P, on = f.t > dur; ctx.globalAlpha = 0.95; pc(P.x, P.y - 48, 11, '#2b1b24'); pc(P.x, P.y - 48, 10, on ? '#e8414f' : '#ffffff'); if (!on) pc(P.x, P.y - 48, 8, '#e8414f'), pc(P.x, P.y - 48, 6, '#ffffff'); ctx.globalAlpha = 1; txt(on ? '0' : String(Math.ceil((dur - f.t) / dur * 3)), P.x, P.y - 45, 9, on ? '#ffffff' : '#2b1b24', null); },
    onTick(f) { const P = G.P; if (f.t < 0.1) e.fast11 = 0; if (f.t > dur - 0.75) f.goto = { x: P.x, y: P.y }; if (f.t > dur && !f.fl) { f.fl = 1; G.fx.push({ k: 'snap10', t: 0, dur: 0.3 }); sfx('ding'); } if (!f.hit && f.t > dur + 0.05 && P.moving && !e.dead) { f.hit = e.fast11 = 1; hurtPlayer(e.atk * 1.5, e); word(P.x, P.y - 40, tt('chapters/ch11.479'), '#ff5a6e', 1.6); } }, onEnd() { if (!e.dead && G.state === 'play' && !e.fast11) word(G.P.x, G.P.y - 40, tt('chapters/ch11.480'), '#7cf07c', 1.3); } });
}
/** 귤 상자 감옥: 빙 둘러 쌓인 상자, 한 칸만 비어 있음 → 그 사이로 나가야 함 */
function cagePat(e, enr) {
  const P = G.P, c = o9In(P.x, P.y), n = 10, gap = Math.floor(rand(0, n)), dur = enr ? 1.9 : 2.3, rx = 58, ry = 44, L = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; if (i !== gap) L.push({ x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry }); }
  const ga = gap / n * 6.2832, out = { x: c.x + Math.cos(ga) * (rx + 30), y: c.y + Math.sin(ga) * (ry + 26) }; e.stT = dur + 0.3; bubble(e, choice([tt('chapters/ch11.481'), tt('chapters/ch11.482')]), 1.4); sfx('slam');
  L.forEach((b, i) => G.fx.push({ k: 'boxw', x: b.x, y: b.y, n: 1 + (i % 2), t: 0, dur: dur + 0.2, layer: boxDraw, onTick(f) { if (f.t < 0.3) return; const dx = G.P.x - f.x, dy = (G.P.y - f.y) * 1.25, d = Math.hypot(dx, dy); if (d < 17 && d > 0.1) { G.P.x = f.x + dx / d * 17; G.P.y = f.y + dy / d * 17 / 1.25; } } }));
  G.fx.push({ k: 'circle', x: c.x, y: c.y, r: 60, t: 0, dur, goto: out, onEnd() { if (e.dead) return; e.x = c.x; e.y = c.y; o9Slam(e, 60, 1.9, '#ffa62e'); for (const b of L) burst(b.x, b.y - 8, '#ffd23e', 6, 90); } }); e.tx = c.x; e.ty = c.y; e.jx = e.x; e.jy = e.y; e.jT = dur;
}
/** 돌하르방: 희수가 보고 있는지 */
const look11 = e => { const P = G.P, d = Math.hypot(e.x - P.x, e.y - P.y) || 1; return (e.x - P.x) / d * P.fx + (e.y - P.y) / d * P.fy > 0.3; };
/** 형·아우 공통: 보고 있으면 굳음, 등을 돌리면 쿵쿵 다가와서 내려찍기 */
function haruMove(e, dt, sp, enr) {
  e.see11 = look11(e); if (!e.eye11) { e.eye11 = 1; G.fx.push({ k: 'eye11', ent: e, t: 0, dur: 1e9, fd: stare11, onTick(f) { if (e.dead) f.dur = f.t; } }); }
  if (e.st === 'leap') { e.stT -= dt; o9LeapMove(e, 62); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 54, 1.6, '#8a8296'); calm11(e, enr); } return true; }
  if (e.st === 'press') { e.stT -= dt; e.hopY = Math.max(0, (0.5 - e.stT) * 60); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 50, 1.8, '#8a8296'); word(G.P.x, G.P.y - 36, tt('chapters/ch11.483'), '#ff5a6e', 1.1); calm11(e, enr); e.pz = 1.4; } return true; }
  if (e.pz > 0) e.pz -= dt; if (e.see11) { e.hopY = 0; return false; } const d = Math.hypot(G.P.x - e.x, G.P.y - e.y); if (d < 42 && !(e.pz > 0)) { e.st = 'press'; e.stT = enr ? 0.42 : 0.55; G.fx.push({ k: 'circle', x: e.x, y: e.y, r: 50, t: 0, dur: e.stT }); return true; }
  if (d > 30) { roam9(e, sp * (enr ? 4.6 : 3.8), dt); e.hopY = Math.abs(Math.sin(e.t * 9)) * 7; } return false;
}

regChapter({
  c: 11, name: tt('chapters/ch11.484'), title: tt('chapters/ch11.485'), pick: [tt('chapters/ch11.484'), tt('chapters/ch11.484')], lv: 50, baseL: 52, slow: 1,
  onZone: ch11OnZone,
  zones: [
    { name: tt('chapters/ch11.486'), sub: 'STAGE 42', quota: 54, max: 15, spawnInt: 1.0, mons: [['jcar11', 4], ['jcone11', 3], ['jlens11', 3], ['jback11', 4]], boss: 'navi11', theme: 'rent11', next: tt('chapters/ch11.487') },
    { name: tt('chapters/ch11.487'), sub: 'STAGE 43', quota: 56, max: 15, spawnInt: 1.0, mons: [['jgyul11', 4], ['jgreen11', 3], ['jbox11', 4], ['jpeel11', 3]], boss: 'crate11', theme: 'farm11', next: tt('chapters/ch11.488') },
    { name: tt('chapters/ch11.488'), sub: 'STAGE 44', quota: 58, max: 15, spawnInt: 0.95, mons: [['jrock11', 4], ['jpony11', 3], ['jbee11', 4], ['jgecko11', 3]], boss: 'haru11', theme: 'wall11', next: tt('chapters/ch11.489') },
    { name: tt('chapters/ch11.489'), sub: 'FINAL STAGE', quota: 60, max: 16, spawnInt: 0.95, mons: [['jhat11', 4], ['jumb11', 4], ['jkite11', 3], ['jball11', 3]], boss: 'wind11', theme: 'wind11', next: '' },
  ],
  mons: {
    jcar11:   { name: tt('chapters/ch11.490'), spr: 'jcar11', hp: 2350, atk: 190, def: 26, spd: 70, xp: 420, gold: [104, 134], r: 7, ai: 'charge', col: '#ffffff' },
    jcone11:  { name: tt('chapters/ch11.491'), spr: 'jcone11', hp: 3050, atk: 186, def: 34, spd: 45, xp: 424, gold: [104, 134], r: 6, ai: 'hop', col: '#ff8a3c' },
    jlens11:  { name: tt('chapters/ch11.492'), spr: 'jlens11', hp: 2250, atk: 188, def: 25, spd: 36, xp: 426, gold: [104, 134], r: 6, ai: 'ranged', proj: 'flash', col: '#8a94a8' },
    jback11:  { name: tt('chapters/ch11.493'), spr: 'jback11', hp: 2800, atk: 187, def: 32, spd: 47, xp: 424, gold: [104, 134], r: 7, ai: 'chase', col: '#5a9ad0' },
    jgyul11:  { name: tt('chapters/ch11.494'), spr: 'jgyul11', hp: 2750, atk: 194, def: 31, spd: 46, xp: 438, gold: [108, 139], r: 6, ai: 'hop', col: '#ff9a2e' },
    jgreen11: { name: tt('chapters/ch11.495'), spr: 'jgreen11', hp: 2450, atk: 198, def: 28, spd: 38, xp: 440, gold: [108, 139], r: 6, ai: 'ranged', proj: 'pebble', col: '#8ac04a' },
    jbox11:   { name: tt('chapters/ch11.496'), spr: 'jbox11', hp: 3600, atk: 195, def: 39, spd: 46, xp: 442, gold: [108, 139], r: 7, ai: 'chase', col: '#ffd23e' },
    jpeel11:  { name: tt('chapters/ch11.497'), spr: 'jpeel11', hp: 2500, atk: 199, def: 28, spd: 71, xp: 440, gold: [108, 139], r: 6, ai: 'charge', col: '#ffb04a' },
    jrock11:  { name: tt('chapters/ch11.498'), spr: 'jrock11', hp: 3900, atk: 201, def: 43, spd: 44, xp: 456, gold: [112, 144], r: 7, ai: 'hop', col: '#7c7484' },
    jpony11:  { name: tt('chapters/ch11.499'), spr: 'jpony11', hp: 3000, atk: 206, def: 33, spd: 73, xp: 458, gold: [112, 144], r: 7, ai: 'charge', col: '#b07a4a' },
    jbee11:   { name: tt('chapters/ch11.500'), spr: 'jbee11', hp: 2600, atk: 203, def: 29, spd: 66, xp: 456, gold: [112, 144], r: 6, ai: 'float', col: '#ffd84a', fly: 1 },
    jgecko11: { name: tt('chapters/ch11.501'), spr: 'jgecko11', hp: 3100, atk: 202, def: 34, spd: 49, xp: 456, gold: [112, 144], r: 6, ai: 'chase', col: '#7cbc5a' },
    jhat11:   { name: tt('chapters/ch11.502'), spr: 'jhat11', hp: 2800, atk: 211, def: 31, spd: 70, xp: 474, gold: [116, 150], r: 6, ai: 'float', col: '#f2d08a', fly: 1 },
    jumb11:   { name: tt('chapters/ch11.503'), spr: 'jumb11', hp: 3200, atk: 213, def: 35, spd: 72, xp: 474, gold: [116, 150], r: 7, ai: 'charge', col: '#6fb8ff' },
    jkite11:  { name: tt('chapters/ch11.504'), spr: 'jkite11', hp: 2850, atk: 212, def: 31, spd: 38, xp: 478, gold: [116, 150], r: 7, ai: 'ranged', proj: 'star10', col: '#ff7ab8', fly: 1 },
    jball11:  { name: tt('chapters/ch11.505'), spr: 'jball11', hp: 3700, atk: 210, def: 40, spd: 47, xp: 476, gold: [116, 150], r: 7, ai: 'hop', col: '#ffffff' },
    navi11:   { name: tt('chapters/ch11.506'), spr: 'navi11', scale: 3, crown: 1, hp: 96000, atk: 206, def: 47, spd: 32, xp: 26000, gold: [5200, 5700], r: 25, ai: 'navi11', boss: 1, col: '#3a86ff', drops: ['p10_stick', 'p10_band'] },
    crate11:  { name: tt('chapters/ch11.507'), spr: 'crate11', scale: 3, crown: 1, hp: 112000, atk: 214, def: 50, spd: 30, xp: 29000, gold: [5600, 6100], r: 26, ai: 'crate11', boss: 1, col: '#ffd23e', drops: ['p10_sweat', 'b_team10'] },
    haru11:   { name: tt('chapters/ch11.508'), spr: 'haru11', scale: 3, crown: 1, hp: 160000, atk: 222, def: 53, spd: 30, xp: 32000, gold: [5900, 6500], r: 24, ai: 'haru11', boss: 1, col: '#7c7484', drops: ['p10_lens', 'p10_shoes'] },
    harub11:  { name: tt('chapters/ch11.509'), spr: 'harub11', scale: 2.7, crown: 1, hp: 160000, atk: 222, def: 53, spd: 32, xp: 0, gold: [0, 0], r: 21, ai: 'harub11', boss: 1, col: '#8a8296' },
    wind11:   { name: tt('chapters/ch11.510'), spr: 'wind11', scale: 3, crown: 1, hp: 176000, atk: 232, def: 56, spd: 35, xp: 39000, gold: [0, 0], r: 25, ai: 'wind11', boss: 1, col: '#8ad0ec', drops: ['p10_album', 'p10_glove', 'toy_cam10'] },
  },
  ai: {
    // 내비 대마왕: 가라는 쪽으로(보라색은 거짓말) · 유턴 돌진 · 과속 단속(멈추기) · X 서른두 개 · 사과하세요(내려찍기) · 호출
    navi11(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt; if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.4; e.cyc = -1; }
      if (e.st === 'roam') { roam9(e, sp, dt); if (e.stT > 0) return; const pat = next11(e, ['arrow', 'uturn', 'xs', 'arrow', 'cam', 'sorry', 'arrow', 'call']);
        if (pat === 'arrow') { e.n = enr ? 3 : 2; arrowPat(e, enr); }
        if (pat === 'uturn') { e.st = 'tele'; e.n = enr ? 4 : 3; e.stT = 0.65; aimDash(e, 280, e.r * 1.2, tt('chapters/ch11.511')); }
        if (pat === 'xs') { e.n = 4; e.stT = 0; bubble(e, tt('chapters/ch11.512'), 1.5); }
        if (pat === 'cam') camPat(e, enr);
        if (pat === 'sorry') { e.n = enr ? 3 : 2; o9Leap(e, 62, enr ? 0.85 : 1.05); bubble(e, tt('chapters/ch11.451'), 1.1); }
        if (pat === 'call') o9Call(e, 'jcar11', 'jcone11', enr ? 5 : 4, tt('chapters/ch11.513')); return; }
      if (e.st === 'arrow' && e.stT <= 0 && --e.n > 0) { arrowPat(e, enr); return; }
      if (e.st === 'xs' && e.stT <= 0 && e.n-- > 0) { const P = G.P, M = [o9In(P.x, P.y)]; for (let i = 0; i < 7; i++) M.push(o9In(P.x + rand(-130, 130), P.y + rand(-95, 95))); boom10(e, M, 25, 0.95, 1.35, '#e8414f'); for (const m of M) G.fx.push({ k: 'x11', x: m.x, y: m.y, t: 0, dur: 0.95, gd(f) { for (const d of [-1, 1]) pxLine(f.x - 9, f.y - 7 * d, f.x + 9, f.y + 7 * d, '#e8414f', 3); } }); e.stT = enr ? 0.6 : 0.75; return; }
      if (e.st === 'sorry') { o9LeapMove(e, 70); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 62, 1.7, '#3a86ff'); if (--e.n > 0) { o9Leap(e, 62, 0.75); return; } } else return; }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.85; } return; }
      if (e.st === 'dash') { if (dashStep(e, 330, dt) || e.stT <= 0) { G.shake = 4; if (--e.n > 0) { e.st = 'tele'; e.stT = 0.42; aimDash(e, 280, e.r * 1.2, tt('chapters/ch11.511')); } else calm11(e, enr); } return; }
      if (e.stT <= 0) calm11(e, enr);
    },
    // 한 상자만 더 대마왕: 상자 감옥(빈칸으로 나가기) · 귤 부채꼴 · 굴러오는 귤(가로줄) · 덤이야(내려찍기) · 귤껍질(미끄러짐) · 호출
    crate11(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5, P = G.P; e.stT -= dt; if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.4; e.cyc = -1; }
      e.slipT = (e.slipT || 0) - dt; if (e.slipT <= 0 && !(P.inv > 1)) for (const f of G.fx) if (f.k === 'peel11' && f.t > 0.5 && Math.hypot(P.x - f.x, (P.y - f.y) * 1.5) < 13) { e.slipT = 1.1; const a = P.moving ? Math.atan2(P.fy, P.fx) : rand(0, 6.28); P.kbx = Math.cos(a) * 250; P.kby = Math.sin(a) * 250; hurtPlayer(e.atk * 0.6, { pmin: e.pmin, pct: e.pct, atk: e.atk, noKb: 1, x: f.x, y: f.y }); word(P.x, P.y - 32, tt('chapters/ch11.514'), '#ffb04a', 1.3); f.dur = f.t; break; }
      if (e.st === 'roam') { roam9(e, sp, dt); if (e.stT > 0) return; const pat = next11(e, ['cage', 'fan', 'roll', 'peel', 'bonus', 'cage', 'fan', 'call']);
        if (pat === 'cage') cagePat(e, enr);
        if (pat === 'fan') { e.n = enr ? 4 : 3; e.stT = 0.4; bubble(e, tt('chapters/ch11.231'), 1.3); }
        if (pat === 'roll') { e.stT = 2.6; const n = enr ? 5 : 4; for (let i = 0; i < n; i++) roll11(e, clamp(P.y + (i - (n - 1) / 2) * 52, o9Top(), G.world.H - 30), i % 2 ? 1 : -1, 1 + i * 0.22); bubble(e, tt('chapters/ch11.515'), 1.2); }
        if (pat === 'peel') { e.stT = 0.8; const n = enr ? 9 : 6; for (let i = 0; i < n; i++) { const m = o9In(P.x + (i ? rand(-120, 120) : 0), P.y + (i ? rand(-90, 90) : 30)); G.fx.push({ k: 'peel11', x: m.x, y: m.y, t: 0, dur: 9, gd(f) { const s = Math.min(1, f.t * 4, (f.dur - f.t) * 2); ctx.globalAlpha = s; for (let q = 0; q < 5; q++) { const a = q * 1.257 + f.x; pEll(ctx, Math.round(f.x + Math.cos(a) * 7), Math.round(f.y + Math.sin(a) * 4), 5, 3, '#2b1b24'); pEll(ctx, Math.round(f.x + Math.cos(a) * 7), Math.round(f.y + Math.sin(a) * 4), 4, 2, q % 2 ? '#ff9a2e' : '#ffb85a'); } pEll(ctx, f.x, f.y, 4, 2, '#fff0d0'); ctx.globalAlpha = 1; } }); } bubble(e, tt('chapters/ch11.516'), 1.2); sfx('pop'); }
        if (pat === 'bonus') { e.n = enr ? 4 : 3; o9Leap(e, 58, enr ? 0.75 : 0.95); bubble(e, tt('chapters/ch11.517'), 1); }
        if (pat === 'call') o9Call(e, 'jbox11', 'jgyul11', enr ? 5 : 4, tt('chapters/ch11.518')); return; }
      if (e.st === 'cage') { if (e.jT) o9LeapMove(e, 84); if (e.stT <= 0) { e.hopY = 0; calm11(e, enr); } return; }
      if (e.st === 'fan' && e.stT <= 0 && e.n-- > 0) { const a = aim10(e), n = enr ? 9 : 7; for (let i = 0; i < n; i++) shot11(e, a + (i - (n - 1) / 2) * 0.2 + (e.n % 2 ? 0.1 : 0), 104, gyulP, 4); sfx('swing'); e.stT = 0.5; return; }
      if (e.st === 'bonus') { o9LeapMove(e, 72); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 58, 1.65, '#ffa62e'); if (--e.n > 0) { o9Leap(e, 58, 0.68); return; } } else return; }
      if (e.stT <= 0) calm11(e, enr);
    },
    // 돌하르방 형: 아우를 불러 둘이 앞뒤로 섬. 보고 있으면 굳고(그래도 돌은 던짐), 등을 돌리면 다가와 내려찍음
    haru11(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5, P = G.P; if (e.st === 'idle') { e.st = 'roam'; e.stT = 2.2; e.cyc = -1; }
      if (!e.bro || e.bro.dead) { if (!e.bro) { const p = o9In(P.x * 2 - e.x, P.y * 2 - e.y); e.bro = spawnEnemy('harub11', p.x, p.y); e.bro.main = e; e.bro.maxHp = e.maxHp; e.bro.hp = e.maxHp; e.bro.pct = e.pct; e.bro.pmin = e.pmin; e.bro.atk = e.atk; e.bro.spawnT = 0.8; e.bro.last = e.maxHp; bubble(e.bro, tt('chapters/ch11.314'), 1.8); } }
      if (haruMove(e, dt, sp, enr)) return; e.stT -= dt; if (e.stT > 0) return;
      const pat = next11(e, ['rocks', 'both', 'gaze', 'rocks', 'both', 'call']); e.stT = enr ? 2.4 : 3.2; const b = e.bro && !e.bro.dead ? e.bro : null; e.st = 'roam';
      if (pat === 'rocks') { bubble(e, tt('chapters/ch11.519'), 1.1); for (const q of b ? [e, b] : [e]) for (let i = 0; i < (enr ? 9 : 7); i++) shot11(q, Math.atan2(P.y - q.y, P.x - q.x) + (i - (enr ? 4 : 3)) * 0.26, 96, rockP, 4); sfx('slam'); }
      if (pat === 'both') { bubble(e, tt('chapters/ch11.520'), 1.1); o9Leap(e, 54, enr ? 0.85 : 1.05); e.st = 'leap'; if (b && b.st === 'roam') { const a = rand(0, 6.28), p = o9In(P.x + Math.cos(a) * 56, P.y + Math.sin(a) * 42); o9Leap(b, 54, enr ? 1.15 : 1.4); G.fx[G.fx.length - 1].x = b.tx = p.x; G.fx[G.fx.length - 1].y = b.ty = p.y; b.st = 'leap'; } }
      if (pat === 'gaze') { bubble(e, tt('chapters/ch11.521'), 1.1); const a = aim10(e); for (const d of enr ? [-0.4, 0, 0.4] : [-0.22, 0.22]) beam10(e, a + d, 300, 24, 0.95, 1.4); if (b) beam10(b, aim10(b), 300, 24, 1.15, 1.4); }
      if (pat === 'call') o9Call(e, 'jrock11', 'jgecko11', enr ? 4 : 3, tt('chapters/ch11.522')), e.st = 'roam', e.stT = 2;
    },
    /** 아우: 맞으면 형 체력이 깎임. 형이 지면 같이 짐 */
    harub11(e, dt, sp) {
      const m = e.main; if (!m || m.dead) { if (!e.dead) { e.dead = true; e.deadT = 0.25; burst(e.x, e.y - 20, '#8a8296', 24, 110); } return; } e.hpMin = 1; if (e.last != null && e.hp < e.last) { const d = e.last - e.hp; if (m.hp - d <= (m.hpMin || 0) + 1) dealDamage(m, Math.max(1, m.hp - (m.hpMin || 0)) + 5, { trueDmg: 1, noCrit: 1 }); else m.hp -= d; } e.hp = e.last = m.dead ? 1 : Math.max(2, m.hp); if (e.st === 'idle') { e.st = 'roam'; e.stT = 1; }
      haruMove(e, dt, sp, m.hp < m.maxHp * 0.5);
    },
    // 바람 대마왕: 돌풍(방향을 말해 줌, 바람 따라 나뭇잎) · 모자 던지기(돌아옴) · 돌담 뒤로(전체 돌풍) · 작은 회오리 · 돌진 · 호출
    wind11(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5, w = windOf(e), P = G.P, W = G.world; e.stT -= dt; if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.4; e.cyc = -1; }
      if (e.st === 'roam') { roam9(e, sp, dt); if (e.stT > 0) return; const pat = next11(e, ['gust', 'hats', 'lee', 'dash', 'tors', 'gust', 'hats', 'call']); e.shT = 0;
        if (pat === 'gust' || (pat === 'lee' && !W.lee)) { e.st = 'gust'; e.n = enr ? 3 : 2; e.stT = 0; }
        if (pat === 'hats') { e.n = enr ? 3 : 2; e.stT = 0.3; bubble(e, tt('chapters/ch11.523'), 1.3); }
        if (pat === 'lee' && W.lee) { const L2 = LEE11.map(([x, y]) => ({ x, y: y + 16 })).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)), dur = enr ? 2.8 : 3.2; e.stT = dur + 1.2; bubble(e, tt('chapters/ch11.524'), 1.8); sfx('warn'); w.ga = Math.PI / 2 * choice([0, 2]);
          G.fx.push({ k: 'lee11', x: 0, y: 0, t: 0, dur, goto: L2[0], onTick(f) { if (f.t > dur - 0.4 && !(w.gust > 0)) { w.gust = 1.4; w.gk = 1; } }, gd(f) { for (const q of L2) { ctx.globalAlpha = 0.45 + Math.sin(f.t * 8) * 0.25; pEll(ctx, q.x, q.y, 36, 15, 'rgba(124,240,124,0.6)'); } ctx.globalAlpha = 1; }, fd(f) { txt(tt('chapters/ch11.525'), P.x, P.y - 44, 10, '#ffffff', '#2b1b24'); fr(P.x - 22, P.y - 41, 44, 4, '#2b1b24'); fr(P.x - 21, P.y - 40, 42 * (1 - f.t / f.dur), 2, '#7cf07c'); goto11(P.x, P.y, f.goto, f.t, '#7cf07c'); }, onEnd() { if (e.dead || G.state !== 'play') return; G.shake = 11; sfx('slam'); if (W.lee(P.x, P.y)) { word(P.x, P.y - 40, tt('chapters/ch11.526'), '#7cf07c', 1.6); e.stun = Math.max(e.stun, 1.6); } else { hurtPlayer(e.atk * 2.4, e); P.kbx = Math.cos(w.ga) * 320; word(P.x, P.y - 40, tt('chapters/ch11.527'), '#ff5a6e', 1.5); } } }); }
        if (pat === 'tors') { e.stT = 1; const n = enr ? 5 : 3; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rand(0, 1), q = o9In(e.x + Math.cos(a) * 46, e.y + Math.sin(a) * 34); tor11(e, q.x, q.y, 6.5); } bubble(e, tt('chapters/ch11.528'), 1.1); sfx('gohome'); }
        if (pat === 'dash') { e.st = 'tele'; e.n = enr ? 4 : 3; e.stT = 0.62; aimDash(e, 300, e.r * 1.3, tt('chapters/ch11.529')); }
        if (pat === 'call') o9Call(e, 'jumb11', 'jhat11', enr ? 5 : 4, tt('chapters/ch11.530')); return; }
      if (e.st === 'gust' && e.stT <= 0 && e.n-- > 0) { const i = choice([0, 1, 2, 3]), a = i * Math.PI / 2, dur = 2; w.ga = a; w.gk = enr ? 1 : 0.85; w.gust = dur + 0.4; e.stT = dur; bubble(e, [tt('chapters/ch11.531'), tt('chapters/ch11.532'), tt('chapters/ch11.533'), tt('chapters/ch11.534')][i], 1.4); sfx('gohome'); e.sw = 0.55; return; }
      if (e.st === 'gust' && w.gust > 0) { e.sw -= dt; if (e.sw <= 0) { e.sw = enr ? 0.16 : 0.22; const a = w.ga, q = rand(-150, 150), p = shot11(e, a, 150, leafP, 4); p.x = clamp(P.x - Math.cos(a) * 190 - Math.sin(a) * q, 4, W.W - 4); p.y = clamp(P.y - 8 - Math.sin(a) * 170 + Math.cos(a) * q, 4, W.H - 4); p.life = 2.4; } }
      if (e.st === 'hats' && e.stT <= 0 && e.n-- > 0) { const a = aim10(e), n = enr ? 5 : 3; for (let i = 0; i < n; i++) hatBoom(e, a + (i - (n - 1) / 2) * 0.5, 170); sfx('swing'); e.stT = 1.15; return; }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.85; } return; }
      if (e.st === 'dash') { if (dashStep(e, 350, dt) || e.stT <= 0) { G.shake = 4; for (let i = 0; i < (enr ? 10 : 7); i++) shot11(e, i / (enr ? 10 : 7) * 6.2832, 88, leafP, 4); if (--e.n > 0) { e.st = 'tele'; e.stT = 0.42; aimDash(e, 300, e.r * 1.3); } else calm11(e, enr); } return; }
      if (e.stT <= 0) calm11(e, enr);
    }
  },
  themes: {
    rent11: { bg: '#5a6a4a', bare: 1, hedge: ['#6cae4a', '#a0d870', '#4a8a34'], tint: [255, 244, 220, 0.03], glow: 0.05, ground: groundRent11, decor: decorRent11, drawOver: overJeju },
    farm11: { bg: '#5a8a3a', bare: 1, hedge: ['#6cae4a', '#a0d870', '#4a8a34'], tint: [255, 230, 150, 0.06], glow: 0.1, ground: groundFarm11, decor: decorFarm11, drawOver: overJeju },
    wall11: { bg: '#8aa43a', bare: 1, hedge: ['#6cae4a', '#a0d870', '#4a8a34'], winding: 1, tint: [255, 220, 160, 0.06], glow: 0.1, ground: groundWall11, decor: decorWall11, drawOver: overJeju },
    wind11: { bg: '#8aa452', bare: 1, hedge: ['#6cae4a', '#a0d870', '#4a8a34'], tint: [255, 190, 130, 0.08], glow: 0.08, ground: groundWind11, decor: decorWind11, drawOver: overJeju },
  },
  hair: { k: 'gyul', name: tt('chapters/ch11.535'), H: '#e8761e', h: '#ffc06a', need: 'ch11', cond: tt('chapters/ch11.536') },
  ach: [
    { id: 'jj11b', t: tt('chapters/ch11.537'), d: tt('chapters/ch11.538'), tier: 2, v: pd => pd.ch11 && (pd.ch11.cleared || (pd.ch11.seen || {})[CH_Z0[11] + 1]) ? 1 : 0, g: 1 },
    { id: 'jj11h', t: tt('chapters/ch11.539'), d: tt('chapters/ch11.540'), tier: 4, v: pd => (pd.ch11 && pd.ch11.cleared) || 0, g: 1 },
    { id: 'jj11x5', t: tt('chapters/ch11.541'), d: tt('chapters/ch11.542'), tier: 4, v: pd => (pd.ch11 && pd.ch11.cleared) || 0, g: 5 },
  ],
  cut: { scenes: ['jgate11', 'jrent11', 'jride11', 'jfarm11', 'jwall11', 'jhill11'], draw: (SW, SH, mid, gy, T, mode) => drawJeju11(SW, SH, mid, gy, T, mode, A_()), actors: drawJejuActors },
  story: {
    prologue: [tt('chapters/ch11.543'), CH11_PROLOGUE],
    stages: { 0: [tt('chapters/ch11.544'), CH11_RENT], 1: [tt('chapters/ch11.537'), CH11_FARM], 2: [tt('chapters/ch11.545'), CH11_WALL], 3: [tt('chapters/ch11.546'), CH11_WIND] },
    mid: { 0: [[tt('chapters/ch11.547'), CH11_MAP, 'map'], [tt('chapters/ch11.548'), CH11_NAVI3, 'win0']], 1: [[tt('chapters/ch11.403'), CH11_TREE, 'tree'], [tt('chapters/ch11.549'), CH11_CRATE3, 'win1']], 2: [[tt('chapters/ch11.406'), CH11_FOOT, 'foot'], [tt('chapters/ch11.550'), CH11_HARU3, 'win2']], 3: [[tt('chapters/ch11.551'), CH11_STRAP, 'strap'], [tt('chapters/ch11.552'), CH11_GALE3, 'win3']] },
    ending: [tt('chapters/ch11.541'), CH11_ENDING]
  },
  end: { stats: lv => tt('chapters/ch11.553', { lv }), again: tt('chapters/ch11.554') }
});
