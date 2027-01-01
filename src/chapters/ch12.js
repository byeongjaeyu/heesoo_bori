// ===================== 12장 · 마흔한 번 옮긴 의자 (1/2 사용자 「ㅇㅇ 게임까지 12 만들어」) =====================
// 「오빠의 수상한 낚시」 두 번째 현장 = 겨울 장박 캠핑장의 하룻밤. 증거물 2호 = 고리 달린 랜턴. 물음 하나: 그 남자는 왜 의자 하나를 마흔한 번이나 옮겼을까?
// 그날 진짜로 있었던 일(15장까지 안 밝힘): 오빠가 보리만 데리고 답사를 와서, 희수가 앉을 「연기 안 오는 자리」를 찾느라 보리를 의자에 앉혀 놓고 마흔한 번 옮김 → 밤 11시에 부스럭 소리에 놀라 신발 한 짝 놓고 도망.
//   그래서 오빠는 이 캠핑장의 밤 11시 뒤를 모름 → 11장은 하나도 안 망했는데 12장은 두 개가 망함(고기 대신 미끼 · 새벽 2시에 꺼지는 야광찌). 랜턴 고리는 2장 밤낚시 때 희수만 깜깜한 데 앉아 있던 게 미안해서 단 것.
// 장 규칙 = 밝은 곳이 점점 줄어듦: 낮 → 노을 → 모닥불 둘레 → 랜턴 하나. 고르기는 세이브 pd.ch12.pick {night 0 손 잡기·1 앞장서, marsh 0 노릇·1 새까맘·2 하얌}. marsh 는 15장에 오빠 가방에서 다시 나옴.
// 실제 에피소드가 아님 — 희수네 캠핑 이야기를 받으면 고칠 것(고칠 곳은 대사뿐). 플랜: https://claude.ai/artifact/2z7ZgtcEoTVVLi3MYDjqMy

import { clamp, mulberry, rand } from '../core/util.js';
import { sfx } from '../sys/audio.js';
import { CH_Z0, chClr, regChapter } from '../core/chapter.js';
import { G } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { ZONES } from '../core/data.js';
import { emit } from '../core/events.js';
import { fr, pc, pRingE, pxLine, shadow, txt } from '../draw/render.js';
import { pEll } from '../draw/sprite.js';
import { solidNear } from '../draw/world.js';
import { ctx } from '../sys/dom.js';
import { bubble, burst, hurtPlayer, word } from '../play/player.js';
import { aimDash, dashStep, shootAt } from '../play/enemies.js';
import { o9Call, o9In, o9Leap, o9LeapMove, o9Slam, o9Top, roam9 } from './ch9.js';
import { aim10, beam10, boom10 } from './ch10.js';
import { L, LEG, calm11, cut11, next11, nt, pho11, say11, shot11, spot11, unsay, up11, wind11Tick } from './ch11.js';
import { BLOT12, FIRE12, HERE12, ONE12, SHOE12, STEP12, cpPebble, decorBrook12, decorFire12, decorPitch12, decorWood12, groundBrook12, groundFire12, groundPitch12, groundWood12, lee12, overCamp } from '../draw/camp.js';
import { goto11, hus11Draw } from '../draw/ch11fx.js';
import { PICK12, drawCamp12Scene, drawCampActors, leafBall } from '../draw/ch12fx.js';
import { drawCamp12 } from '../draw/ch12play.js';
import { notebook, stroll } from '../story/playscene.js';
import { bench, marsh } from '../story/playcamp.js';
import { A_, CUT, clearA } from '../story/story.js';
import { tt } from '../sys/i18n.js';

const pick12 = (k, i) => { PICK12[k] = i; if (!CUT.replay && G.pd && G.pd.ch12) { const C = G.pd.ch12; C.pick = C.pick || {}; C.pick[k] = i; saveGame(); } };
const sync12 = () => { const C = G.pd && G.pd.ch12, p = (C && C.pick) || {}; PICK12.night = p.night || 0; PICK12.marsh = p.marsh || 0; };
/** 세 식구 자리 */
const trio = (A, h, u, b, o) => { clearA(A); sync12(); Object.assign(A, { hee: { x: h, pose: 'idle', dir: 'right' }, hus: { x: u }, bori: { x: b, pose: 'sit', face: 1, y: 8 } }, o || {}); };
/** 조약돌 크게 보기: 번호 · 글 · 까맣게 칠한 이름 */
const stone = (n, rows, blot) => { A_().stone12 = { n, rows, blot, t0: G.time }; sfx('ding'); };
const unstone = () => { A_().stone12 = null; };

// ---------- 여는 이야기 ----------
// · 여는 이야기 · 짐이 일곱 개
const CH12_PROLOGUE = [
  { scene: 'hliving', bgm: 'story', update: up11,
    init(A) { trio(A, -18, -58, 34, { lan11: { x: 4 }, bags12: 1 }); A.hee.dir = 'down'; },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch12.1')),
      L('hee', tt('chapters/ch12.2')),
      L('hee', tt('chapters/ch12.3'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch12.4')),
      L('hee', tt('chapters/ch12.5')),
      L('hus', tt('chapters/ch12.6')),
      L('hee', tt('chapters/ch12.7'), () => { A_().chemb12 = { x: -38 }; }),
      L('hus', tt('chapters/ch12.8')),
      L('note11', tt('chapters/ch12.9'), () => { A_().chemb12 = null; nt([tt('chapters/ch12.10'), tt('chapters/ch12.11')], tt('chapters/ch12.12')); }),
      L('hee', tt('chapters/ch12.13')),
      L('hus', tt('chapters/ch12.14'), () => { A_().hus.x = -76; sfx('open'); }),
      L('sys', tt('chapters/ch12.15'), () => { const A = A_(); A.hus.x = -44; A.cool12 = { x: -66, n: 2, tie: 1 }; sfx('pop'); }),
      L('hee', tt('chapters/ch12.16'), () => { A_().hee.dir = 'down'; }),
      L('hus', tt('chapters/ch12.17')),
      L('hee', tt('chapters/ch12.18')),
      L('sys', tt('chapters/ch12.19'), () => { const A = A_(); A.bori = null; A.bagb12 = 1; sfx('bark'); })] },
  { dur: 0.4 },
  { scene: 'cgate12', bgm: 'home', update: up11,
    init(A) { trio(A, -34, -66, -14); },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch12.20')),
      L('hee', tt('chapters/ch12.21')),
      L('sys', tt('chapters/ch12.22'), () => { const A = A_(); A.folk = [{ k: 'mgr12', x: 30, flip: 1 }, { k: 'next12', x: 56, flip: 1 }, { k: 'shop12', x: 80, flip: 1 }]; A.bori.pant = true; A.paw11 = [{ x: 30, y: 40 }, { x: 56, y: 40 }, { x: 80, y: 40 }]; sfx('ding'); }),
      L('hee', tt('chapters/ch12.23'), say11),
      L('mgr12', tt('chapters/ch12.24'), unsay),
      L('hus', tt('chapters/ch12.25')),
      L('next12', tt('chapters/ch12.26')),
      L('hus', tt('chapters/ch12.25')),
      L('kid12', tt('chapters/ch12.27'), () => { const A = A_(); A.folk = A.folk.concat([{ k: 'kid12', x: 6, flip: 1 }]); G.shake = 3; }),
      L('hus', tt('chapters/ch12.28')),
      L('hee', tt('chapters/ch12.29')),
      L('hee', tt('chapters/ch12.30')),
      L('note11', tt('chapters/ch12.31'), () => nt([tt('chapters/ch12.32'), tt('chapters/ch12.33')], tt('chapters/ch12.34'))),
      L('hee', tt('chapters/ch12.35'), () => { const A = A_(); A.hee.fist = true; sfx('smash'); })] },
  { play: () => stroll(CAMP12()) },
  { scene: 'cgate12', update: up11,
    init(A) { trio(A, -20, -52, 6); A.hee.dir = 'down'; A.map12 = { t0: G.time, n: 0 }; sfx('open'); },
    delay: 0.4, lines: [
      L('sys', tt('chapters/ch12.36'), () => { A_().map12.go = G.time; }),
      L('sys', tt('chapters/ch12.37'), () => { A_().map12.line = G.time; sfx('swing'); }),
      L('hee', tt('chapters/ch12.38')),
      L('sys', tt('chapters/ch12.39'), () => { A_().map12.hot = 1; sfx('ding'); }),
      L('hus', tt('chapters/ch12.40'), () => { const A = A_(); A.hus.x = 46; G.shake = 3; sfx('gohome'); }),
      L('note11', tt('chapters/ch12.41'), () => { A_().map12 = null; nt([tt('chapters/ch12.42'), tt('chapters/ch12.43')]); })] },
  { dur: 0.4 }
];
// · 탐문 (걸어 다니며 말 걸기, 싸움 없음)
/** 캠핑장 탐문: 이번엔 아무한테도 안 짖음 = 전부 목격자 */
const CAMP12 = () => ({
  w: 560, from: 40, need: 4, paw: 1, bg: drawCamp12, look: () => ({}),
  full: tt('chapters/ch12.44'),
  intro: [L('hee', tt('chapters/ch12.45'))],
  spots: [{ x: 292, r: 24, fear: 1, lines: [L('sys', tt('chapters/ch12.46')), L('hee', tt('chapters/ch12.47'))] }],
  npcs: [
    { k: 'mgr12', x: 112, name: tt('chapters/ch12.48'), lines: () => [
      L('mgr12', tt('chapters/ch12.49')),
      L('hee', tt('chapters/ch12.50')),
      L('mgr12', tt('chapters/ch12.51')),
      L('hee', tt('chapters/ch12.52')),
      { who: 'sys', text: tt('chapters/ch12.53'), opts: [tt('chapters/ch12.54'), tt('chapters/ch12.55')], pick: i => i
        ? [L('mgr12', tt('chapters/ch12.56')), L('hee', tt('chapters/ch12.57'))]
        : [L('mgr12', tt('chapters/ch12.58')), L('hee', tt('chapters/ch12.59'))] }], again: () => [L('mgr12', tt('chapters/ch12.60'))] },
    { k: 'next12', x: 210, name: tt('chapters/ch12.61'), lines: () => [
      L('next12', tt('chapters/ch12.62')), L('hee', tt('chapters/ch12.63')),
      L('next12', tt('chapters/ch12.64')),
      L('hee', tt('chapters/ch12.65'), () => { G.shake = 4; sfx('warn'); }),
      L('next12', tt('chapters/ch12.66')),
      L('note11', tt('chapters/ch12.67'))], again: () => [L('next12', tt('chapters/ch12.68'))] },
    { k: 'shop12', x: 366, name: tt('chapters/ch12.69'), lines: () => [
      L('shop12', tt('chapters/ch12.70')),
      L('hee', tt('chapters/ch12.71')),
      L('shop12', tt('chapters/ch12.72')),
      L('hee', tt('chapters/ch12.73')),
      L('hus', tt('chapters/ch12.74'))], again: () => [L('shop12', tt('chapters/ch12.75'))] },
    { k: 'kid12', x: 470, name: tt('chapters/ch12.76'), lines: () => [
      L('kid12', tt('chapters/ch12.77')), L('hus', tt('chapters/ch12.25')),
      L('kid12', tt('chapters/ch12.78')), L('hee', tt('chapters/ch12.79')),
      L('sys', tt('chapters/ch12.80')),
      L('kid12', tt('chapters/ch12.81')),
      L('hee', tt('chapters/ch12.82')),
      L('hus', tt('chapters/ch12.83'))], again: () => [L('kid12', tt('chapters/ch12.84')), L('hus', tt('chapters/ch12.85'))] }
  ],
  outro: [L('hee', tt('chapters/ch12.86'))]
});

// ---------- STAGE 46 텐트 자리 ----------
// · STAGE 46 · 텐트 자리 (오후 3시)
const CH12_PITCH = [
  { scene: 'cpitch12', bgm: 'story', update: up11,
    init(A) { trio(A, -18, 14, -38); A.pole12 = { x: -2 }; },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch12.87')),
      L('hee', tt('chapters/ch12.88'), () => { A_().hee.dir = 'down'; }),
      L('hus', tt('chapters/ch12.89')),
      L('hee', tt('chapters/ch12.90'), () => { A_().hee.dir = 'right'; }),
      L('hus', tt('chapters/ch12.91')),
      L('sys', tt('chapters/ch12.92'), () => { const A = A_(); A.pole12 = null; A.tent12 = { x: 62, t0: G.time }; sfx('lvl'); }),
      L('hee', tt('chapters/ch12.93'), () => { G.shake = 3; A_().hee.fist = true; }),
      L('hus', tt('chapters/ch12.94'), () => { A_().hee.fist = false; }),
      L('mgr12', tt('chapters/ch12.95'), () => { A_().folk = [{ k: 'mgr12', x: -72 }]; A_().hee.dir = 'left'; }),
      L('hee', tt('chapters/ch12.96'), say11),
      L('mgr12', tt('chapters/ch12.97'), unsay),
      L('hus', tt('chapters/ch12.98')),
      L('note11', tt('chapters/ch12.99'), () => { A_().folk = null; nt([tt('chapters/ch12.100'), tt('chapters/ch12.101')]); }),
      L('sys', tt('chapters/ch12.102'), () => { const A = A_(); A.hee.dir = 'right'; A.man12 = { x: 40 }; sfx('pop'); }),
      L('hee', tt('chapters/ch12.103')),
      L('sys', tt('chapters/ch12.104'), () => { const A = A_(), t = G.time; A.tent12 = null; A.man12 = null; G.shake = 7; A.mons = [{ type: 'tent12', x: 60, y: 4, t0: t, sc: 1.8 }, { type: 'cpeg12', x: 30, y: 20, t0: t + 0.3 }, { type: 'csock12', x: 96, y: 20, t0: t + 0.5 }]; sfx('boss'); }),
      L('tent12', tt('chapters/ch12.105')),
      L('hee', tt('chapters/ch12.106'), () => { const A = A_(); A.hee.fist = true; sfx('smash'); })] },
  { dur: 0.4 }
];
// · 가는 길에 · 1번 조약돌
const CH12_ONE = [
  { scene: 'cpitch12', bgm: 'story', update: up11,
    init(A) { trio(A, -14, -48, 12); A.bori.face = -1; },
    delay: 0.4, lines: [
      L('sys', tt('chapters/ch12.107'), () => stone(1, [])),
      L('hee', tt('chapters/ch12.108')),
      L('sys', tt('chapters/ch12.109'), () => stone(1, [tt('chapters/ch12.110'), tt('chapters/ch12.111')])),
      L('hee', tt('chapters/ch12.112'), () => { unstone(); G.shake = 3; sfx('lvl'); }),
      L('hus', tt('chapters/ch12.113')),
      L('hee', tt('chapters/ch12.114')),
      L('bori', tt('chapters/ch12.115'), () => { A_().bori.jump = true; sfx('bark'); }),
      L('note11', tt('chapters/ch12.116'), () => { A_().bori.jump = false; nt([tt('chapters/ch12.117'), tt('chapters/ch12.118')]); })] }
];
// · 보스 · 설명서 없는 텐트 대마왕
const tentIn = A => { trio(A, -46, -76, -24, { mons: [{ type: 'tent12', x: 58, y: 6, t0: G.time - 1, sc: 1.9 }] }); };
const CH12_TENT = [{ scene: 'cpitch12', bgm: 'dark', init: tentIn, delay: 0.4, lines: [
  L('tent12', tt('chapters/ch12.119')), L('hee', tt('chapters/ch12.120')), L('tent12', tt('chapters/ch12.121')), L('hee', tt('chapters/ch12.122')),
  L('tent12', tt('chapters/ch12.123'), () => { G.shake = 7; sfx('boss'); })] }];
const CH12_TENT2 = [{ scene: 'cpitch12', bgm: 'dark', init: tentIn, delay: 0.3, lines: [
  L('tent12', tt('chapters/ch12.124'), () => { G.shake = 6; sfx('slam'); }), L('tent12', tt('chapters/ch12.125')),
  L('hus', tt('chapters/ch12.126')), L('hee', tt('chapters/ch12.127'), () => { A_().hee.dir = 'left'; }), L('hus', tt('chapters/ch12.128'))] }];
const CH12_TENT3 = [
  { scene: 'cpitch12', bgm: 'story', update: up11,
    init(A) { trio(A, 4, -38, -16, { tent12: { x: 58, flat: 1 } }); },
    delay: 0.6, lines: [
      L('sys', tt('chapters/ch12.129')),
      L('hee', tt('chapters/ch12.130')),
      L('sys', tt('chapters/ch12.131'), () => { const A = A_(); A.hee.dir = 'down'; A.man12 = { x: 4, open: 1 }; sfx('open'); }),
      L('hee', tt('chapters/ch12.132')),
      L('sys', tt('chapters/ch12.133'), () => { const A = A_(); A.duskT = G.time; A.zz12 = { x: -16 }; }),
      L('hee', tt('chapters/ch12.134')),
      L('tent12', tt('chapters/ch12.135')),
      L('sys', tt('chapters/ch12.136'), () => { const A = A_(); A.tent12 = { x: 62, t0: G.time }; A.zz12 = null; A.man12 = null; A.hee.dir = 'right'; sfx('lvl'); }),
      L('hee', tt('chapters/ch12.137')),
      L('tent12', tt('chapters/ch12.138')),
      L('hee', tt('chapters/ch12.139'), say11),
      L('hus', tt('chapters/ch12.140'), () => { unsay(); A_().hus.x = -120; G.shake = 4; sfx('gohome'); }),
      L('note11', tt('chapters/ch12.141'), () => nt([tt('chapters/ch12.142'), tt('chapters/ch12.143')]))] }
];

// ---------- STAGE 47 계곡 ----------
// · STAGE 47 · 계곡 (해 질 무렵)
const CH12_BROOK = [
  { scene: 'cbrook12', bgm: 'story', update: up11,
    init(A) { trio(A, -22, 8, -44, { cool12: { x: 44, n: 2, tie: 1, sea: 1 } }); },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch12.144')),
      L('hus', tt('chapters/ch12.145')),
      L('hee', tt('chapters/ch12.5')),
      L('hus', tt('chapters/ch12.146')),
      L('hee', tt('chapters/ch12.147')),
      L('hus', tt('chapters/ch12.148')),
      L('sys', tt('chapters/ch12.149'), () => { const A = A_(); A.cool12 = { x: 30, n: 2, open: 1, bag: 1 }; sfx('open'); }),
      L('hee', tt('chapters/ch12.150'), () => { A_().hee.dir = 'down'; }),
      L('sys', tt('chapters/ch12.151')),
      L('hus', tt('chapters/ch12.152')),
      L('hee', tt('chapters/ch12.153'), () => { const A = A_(); A.hee.dir = 'right'; A.hee.fist = true; G.shake = 6; sfx('lvl'); }),
      L('sys', tt('chapters/ch12.154'), () => { A_().hee.fist = false; }),
      L('hus', tt('chapters/ch12.155')),
      L('hee', tt('chapters/ch12.156')),
      L('hus', tt('chapters/ch12.157')),
      L('hee', tt('chapters/ch12.158')),
      L('hee', tt('chapters/ch12.159'), () => { A_().cup12 = { x: -6 }; sfx('pop'); }),
      L('note11', tt('chapters/ch12.160'), () => { A_().cup12 = null; nt([tt('chapters/ch12.161'), tt('chapters/ch12.162')], tt('chapters/ch12.163')); }),
      L('sys', tt('chapters/ch12.164'), () => { const A = A_(), t = G.time; G.shake = 5; A.cool12 = { x: 34, n: 2, tie: 1 }; A.mons = [{ type: 'cool12', x: 74, y: 8, t0: t, sc: 1.8 }]; sfx('splash'); }),
      L('cool12', tt('chapters/ch12.165')),
      L('cool12', tt('chapters/ch12.166'), () => { const A = A_(), t = G.time; G.shake = 8; A.mons = A.mons.concat([{ type: 'cduck12', x: 34, y: 22, t0: t }, { type: 'cbait12', x: 100, y: 20, t0: t + 0.2 }]); sfx('boss'); }),
      L('hus', tt('chapters/ch12.167')),
      L('hee', tt('chapters/ch12.168'), say11),
      L('hus', tt('chapters/ch12.169'), unsay),
      L('hee', tt('chapters/ch12.170'), () => { const A = A_(); A.hee.fist = true; sfx('smash'); })] },
  { dur: 0.4 }
];
// · 가는 길에 · 이름을 지운 조약돌
const CH12_BLOT = [
  { scene: 'cbrook12', bgm: 'story', update: up11,
    init(A) { trio(A, -12, 22, -42); },
    delay: 0.4, lines: [
      L('sys', tt('chapters/ch12.171'), () => stone(17, [])),
      L('sys', tt('chapters/ch12.172'), () => stone(17, [tt('chapters/ch12.173'), tt('chapters/ch12.174'), tt('chapters/ch12.175')], 1)),
      L('hee', tt('chapters/ch12.176'), () => { G.shake = 4; sfx('warn'); }),
      L('hus', tt('chapters/ch12.177')),
      L('hee', tt('chapters/ch12.178')),
      L('hus', tt('chapters/ch12.179')),
      L('hee', tt('chapters/ch12.180'), unstone),
      L('hee', tt('chapters/ch12.181')),
      L('hus', tt('chapters/ch12.182')),
      L('sys', tt('chapters/ch12.183'), () => { const A = A_(); A.hee.dir = 'left'; A.bori.jump = true; }),
      L('hee', tt('chapters/ch12.184'), () => { const A = A_(); A.bori.jump = false; say11(); G.shake = 6; sfx('lvl'); }),
      L('bori', tt('chapters/ch12.185'), unsay),
      L('note11', tt('chapters/ch12.186'), () => nt([tt('chapters/ch12.187'), tt('chapters/ch12.188')]))] }
];
// · 보스 · 떠내려간 아이스박스 대마왕
const coolIn = A => { trio(A, -46, -76, -24, { mons: [{ type: 'cool12', x: 58, y: 8, t0: G.time - 1, sc: 1.9 }] }); };
const CH12_COOL = [{ scene: 'cbrook12', bgm: 'dark', init: coolIn, delay: 0.4, lines: [
  L('cool12', tt('chapters/ch12.189')), L('hee', tt('chapters/ch12.190')), L('cool12', tt('chapters/ch12.191'), () => { G.shake = 8; sfx('boss'); })] }];
const CH12_COOL2 = [{ scene: 'cbrook12', bgm: 'dark', init: coolIn, delay: 0.3, lines: [
  L('cool12', tt('chapters/ch12.192'), () => { G.shake = 6; sfx('splash'); }), L('hee', tt('chapters/ch12.193')), L('cool12', tt('chapters/ch12.194'), () => { G.shake = 7; sfx('slam'); }),
  L('hus', tt('chapters/ch12.195')), L('hee', tt('chapters/ch12.196'), () => { A_().hee.dir = 'left'; }), L('hus', tt('chapters/ch12.197'))] }];
const CH12_COOL3 = [
  { scene: 'cbrook12', bgm: 'story', update: up11,
    init(A) { trio(A, -12, -46, -30, { cool12: { x: 26, n: 1, open: 1, tilt: 1 } }); },
    delay: 0.6, lines: [
      L('sys', tt('chapters/ch12.198')),
      L('cool12', tt('chapters/ch12.199')),
      L('hee', tt('chapters/ch12.200')),
      L('sys', tt('chapters/ch12.201'), () => { const A = A_(); A.cool12 = { x: 26, n: 1, open: 1, cup: 1 }; sfx('pop'); }),
      L('cool12', tt('chapters/ch12.202')),
      L('hee', tt('chapters/ch12.203')),
      L('sys', tt('chapters/ch12.204'), () => { A_().cool12 = { x: 26, n: 1 }; sfx('ding'); }),
      L('sys', tt('chapters/ch12.205'), () => { const A = A_(); A.hus.x = 50; A.cool12 = { x: 26, n: 1, tie: 1 }; }),
      L('hee', tt('chapters/ch12.206')),
      L('hus', tt('chapters/ch12.207'))] }
];

// ---------- STAGE 48 모닥불 (앞에 보리의 기억) ----------
// · STAGE 48 · 보리의 기억 → 모닥불 (밤 9시)
const CH12_FIRE = [
  { scene: 'cfire12', bgm: 'story', update: up11,
    init(A) { trio(A, -22, 44, 2, { nofire: 1, dusk: 1 }); A.bori.face = -1; A.chair12 = [{ x: 20 }]; },
    delay: 0.6, lines: [
      L('sys', tt('chapters/ch12.208')),
      L('hee', tt('chapters/ch12.209')),
      L('sys', tt('chapters/ch12.210'), () => { A_().hazeT = 1; })] },
  { play: () => bench({ L: {
    a: [L('sys', tt('chapters/ch12.211')), LEG(tt('chapters/ch12.212'))],
    spots: [
      { n: 3, go: [LEG(tt('chapters/ch12.213'))], no: [L('sys', tt('chapters/ch12.214'))] },
      { n: 4, go: [LEG(tt('chapters/ch12.215'))], no: [L('sys', tt('chapters/ch12.216'))] },
      { n: 12, go: [LEG(tt('chapters/ch12.217'))], no: [L('sys', tt('chapters/ch12.218'))] },
      { n: 25, go: [LEG(tt('chapters/ch12.219'))], no: [L('sys', tt('chapters/ch12.220'))] },
      { n: 30, go: [LEG(tt('chapters/ch12.221'))], no: [L('sys', tt('chapters/ch12.222'))] },
      { n: 40, go: [LEG(tt('chapters/ch12.223'))], no: [L('sys', tt('chapters/ch12.220')), LEG('….')] },
      { n: 41, go: [LEG(tt('chapters/ch12.224'))], no: [] }],
    good: [L('sys', tt('chapters/ch12.225')), L('sys', tt('chapters/ch12.226'))],
    wag: [LEG(tt('chapters/ch12.227')), LEG(tt('chapters/ch12.228')), L('sys', tt('chapters/ch12.229'))],
    hook: [L('sys', tt('chapters/ch12.230')), LEG(tt('chapters/ch12.231')), L('sys', tt('chapters/ch12.232'))],
    rus: [L('sys', tt('chapters/ch12.233')), LEG(tt('chapters/ch12.234')), L('sys', tt('chapters/ch12.233')), LEG(tt('chapters/ch12.235'))],
    run: [L('sys', tt('chapters/ch12.236')), L('sys', tt('chapters/ch12.237'))]
  } }) },
  { scene: 'cfire12', bgm: 'home', update: up11,
    init(A) { trio(A, -30, 46, -54, { chair12: [{ x: -30, b: 1 }, { x: 46, b: 1 }], cup12: { x: -18 } }); },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch12.238')),
      L('hee', tt('chapters/ch12.239')),
      L('hus', tt('chapters/ch12.240')),
      L('sys', tt('chapters/ch12.241'), () => { const A = A_(); A.cup12 = null; A.smk12 = { x: -30, t0: G.time }; }),
      L('hee', tt('chapters/ch12.242'), () => { A_().hee.shake = true; }),
      L('sys', tt('chapters/ch12.243'), () => { const A = A_(); A.hee.shake = false; A.hee.x = 74; A.hee.dir = 'left'; A.chair12[0].x = 74; A.smk12 = { x: 74, t0: G.time }; sfx('swing'); }),
      L('hee', tt('chapters/ch12.244'), () => { A_().hee.shake = true; }),
      L('hus', tt('chapters/ch12.245'), () => { A_().hee.shake = false; }),
      L('hee', tt('chapters/ch12.246')),
      L('hus', '….'),
      L('sys', tt('chapters/ch12.247'), () => { const A = A_(); A.hee.fist = true; }),
      L('hee', tt('chapters/ch12.248')),
      L('smoke12', tt('chapters/ch12.249'), () => { A_().hee.fist = false; }),
      L('sys', tt('chapters/ch12.250'), () => { const A = A_(), t = G.time; A.smk12 = null; G.shake = 7; A.chair12 = null; A.hee.x = -50; A.hee.dir = 'right'; A.hus.x = -78; A.bori.x = -28; A.mons = [{ type: 'smoke12', x: 50, y: 0, t0: t, sc: 1.9 }, { type: 'cember12', x: 22, y: 20, t0: t + 0.3 }, { type: 'cmarsh12', x: 92, y: 22, t0: t + 0.5 }]; sfx('boss'); }),
      L('smoke12', tt('chapters/ch12.251')),
      L('hee', tt('chapters/ch12.252'), () => { const A = A_(); A.hee.fist = true; sfx('smash'); })] },
  { dur: 0.4 }
];
// · 가는 길에 · 41번 조약돌
const CH12_HERE = [
  { scene: 'cspot12', bgm: 'home', update: up11,
    init(A) { trio(A, -22, -54, -40, { night: 1 }); },
    delay: 0.5, lines: [
      L('sys', tt('chapters/ch12.253'), () => stone(41, [])),
      L('hee', tt('chapters/ch12.254')),
      L('sys', tt('chapters/ch12.255'), () => stone(41, [tt('chapters/ch12.256')])),
      L('hee', tt('chapters/ch12.257')),
      L('sys', tt('chapters/ch12.258'), () => { const A = A_(); unstone(); A.hee.x = 14; A.hee.dir = 'down'; }),
      L('sys', tt('chapters/ch12.259'), () => { A_().split12 = G.time; sfx('swing'); }),
      L('hee', tt('chapters/ch12.260'), say11),
      L('sys', tt('chapters/ch12.261'), unsay),
      L('hee', tt('chapters/ch12.262')),
      L('hus', tt('chapters/ch12.263'), () => { G.shake = 3; }),
      L('hee', tt('chapters/ch12.264'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch12.265')),
      L('note11', tt('chapters/ch12.266'), () => nt([tt('chapters/ch12.267'), tt('chapters/ch12.268')], tt('chapters/ch12.269')))] }
];
// · 보스 · 나만 따라오는 연기 대마왕
const smokeIn = A => { trio(A, -46, -76, -24, { mons: [{ type: 'smoke12', x: 58, y: 4, t0: G.time - 1, sc: 1.9 }] }); };
const CH12_SMOKE = [{ scene: 'cfire12', bgm: 'dark', init: smokeIn, delay: 0.4, lines: [
  L('smoke12', tt('chapters/ch12.270')), L('hee', tt('chapters/ch12.271')), L('smoke12', tt('chapters/ch12.272'), () => { G.shake = 7; sfx('boss'); }), L('hee', tt('chapters/ch12.273'))] }];
const CH12_SMOKE2 = [{ scene: 'cfire12', bgm: 'dark', init: smokeIn, delay: 0.3, lines: [
  L('smoke12', tt('chapters/ch12.274')), L('hee', tt('chapters/ch12.275')), L('smoke12', tt('chapters/ch12.276')),
  L('hus', tt('chapters/ch12.277')), L('hee', tt('chapters/ch12.278'), () => { A_().hee.dir = 'left'; }), L('hus', tt('chapters/ch12.279')), L('smoke12', tt('chapters/ch12.280'), () => { G.shake = 8; sfx('slam'); })] }];
const CH12_SMOKE3 = [
  { scene: 'cfire12', bgm: 'story', update: up11,
    init(A) { trio(A, -34, -62, -50, { puff12: { x: 30, sad: 1 } }); },
    delay: 0.6, lines: [
      L('sys', tt('chapters/ch12.281')),
      L('smoke12', tt('chapters/ch12.282')),
      L('hee', tt('chapters/ch12.283')),
      L('smoke12', tt('chapters/ch12.284')),
      L('hee', tt('chapters/ch12.285')),
      L('smoke12', tt('chapters/ch12.286'), () => { A_().puff12.sad = 0; }),
      L('hee', tt('chapters/ch12.287')),
      L('sys', tt('chapters/ch12.288'), () => { const A = A_(); A.puff12.up = G.time; sfx('swing'); }),
      L('sys', tt('chapters/ch12.289'), () => { A_().stars12 = G.time; sfx('lvl'); }),
      L('hee', tt('chapters/ch12.290'), () => { A_().hee.dir = 'up'; })] }
];

// ---------- FINAL 숲길 (앞에 마시멜로 · 새벽 2시) ----------
// · FINAL · 마시멜로 → 숲길 (새벽 2시)
const CH12_WOOD = [
  { scene: 'cfire12', bgm: 'home', update: up11,
    init(A) { trio(A, -30, 36, -8, { chair12: [{ x: -30, b: 1 }, { x: 36, b: 1 }], stars12: 1 }); A.bori.y = 14; },
    delay: 0.7, lines: [L('sys', tt('chapters/ch12.291'))] },
  { play: () => marsh({
    intro: [L('hee', tt('chapters/ch12.292'))],
    one: [[L('hee', tt('chapters/ch12.293'))], [L('hee', tt('chapters/ch12.294')), L('hus', tt('chapters/ch12.295'))], [L('hee', tt('chapters/ch12.296'))]],
    talk: [
      L('hee', tt('chapters/ch12.297')),
      L('hus', '….'),
      L('hee', tt('chapters/ch12.298')),
      L('hus', tt('chapters/ch12.299')),
      L('hee', tt('chapters/ch12.300')),
      L('hus', tt('chapters/ch12.301')),
      L('sys', tt('chapters/ch12.302'), () => pho11('dark12')),
      L('hus', tt('chapters/ch12.303')),
      L('hee', '….', () => pho11(null)),
      L('hee', tt('chapters/ch12.304'))],
    two: [[L('hus', tt('chapters/ch12.305'))], [L('hus', tt('chapters/ch12.306')), L('hee', tt('chapters/ch12.307'))], [L('hus', tt('chapters/ch12.308'))]],
    done: i => pick12('marsh', i),
    end: [L('sys', tt('chapters/ch12.309')), L('hee', tt('chapters/ch12.310')), L('hus', tt('chapters/ch12.311')), L('sys', tt('chapters/ch12.312'))]
  }) },
  { dur: 0.5 },
  { scene: 'cpitch12', bgm: 'story', update: up11,
    init(A) { trio(A, -20, 12, -46, { night: 1, tent12: { x: 64, lit: 1 } }); },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch12.313')),
      L('hee', tt('chapters/ch12.314')),
      L('hus', tt('chapters/ch12.315'), () => { G.shake = 3; }),
      L('hee', tt('chapters/ch12.316')),
      L('hus', tt('chapters/ch12.317')),
      { who: 'sys', text: tt('chapters/ch12.318'), opts: [tt('chapters/ch12.319'), tt('chapters/ch12.320')], pick(i) { pick12('night', i); return i
        ? [L('hee', tt('chapters/ch12.321')), L('hus', tt('chapters/ch12.322'), () => { A_().hus.x = 40; }), L('sys', tt('chapters/ch12.323'))]
        : [L('hee', tt('chapters/ch12.324'), () => { A_().hus.x = -4; }), L('sys', tt('chapters/ch12.325'))]; } }] },
  { dur: 0.3 },
  { scene: 'cwood12', bgm: 'home', update: up11,
    init(A) { trio(A, -40, -66, -18, { chemi12: { n: 9 } }); if (!PICK12.night) A.hus.x = -52; else A.hus.x = -8; },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch12.326'), () => sfx('ding')),
      L('hee', tt('chapters/ch12.327')),
      L('hus', tt('chapters/ch12.328')),
      L('hee', tt('chapters/ch12.329')),
      L('sys', tt('chapters/ch12.330')),
      L('sys', tt('chapters/ch12.331'), () => { const C = A_().chemi12; C.off = G.time; sfx('warn'); }),
      L('hus', tt('chapters/ch12.332'), () => { G.shake = 4; }),
      L('hee', tt('chapters/ch12.333'), () => { A_().hee.dir = 'down'; }),
      L('hus', tt('chapters/ch12.334')),
      L('hee', tt('chapters/ch12.335'), () => { A_().hee.dir = PICK12.night ? 'right' : 'left'; }),
      L('hus', tt('chapters/ch12.336')),
      L('hee', tt('chapters/ch12.337'), () => { G.shake = 5; sfx('lvl'); }),
      L('sys', tt('chapters/ch12.338'), () => { A_().chemi12 = { n: 0 }; A_().blk12 = 1; sfx('gohome'); }),
      L('note11', tt('chapters/ch12.339')),
      L('sys', tt('chapters/ch12.340'), () => { const A = A_(); A.blk12 = 0; A.ring12 = { x: -40, r: 44 }; A.hee.lan = 1; sfx('ding'); }),
      L('hee', tt('chapters/ch12.341'))] },
  { dur: 0.4 },
  { scene: 'cwood12', bgm: 'story', update: up11,
    init(A) { trio(A, 500, -6, -30, { wc12: 1, ring12: { x: 10, r: 58 } }); A.hus.lan = 1; },
    delay: 0.7, lines: [
      L('hee', tt('chapters/ch12.342')),
      L('hus', tt('chapters/ch12.343')),
      L('hee', tt('chapters/ch12.344')),
      L('hus', tt('chapters/ch12.231'), () => { A_().sing12 = 1; }),
      L('hee', tt('chapters/ch12.345')),
      L('hus', tt('chapters/ch12.346')),
      L('sys', tt('chapters/ch12.233'), () => { const A = A_(); A.sing12 = 0; A.rus12 = { x: -70, t0: G.time }; G.shake = 3; sfx('warn'); }),
      L('hee', tt('chapters/ch12.347')),
      L('hus', tt('chapters/ch12.348')),
      L('sys', tt('chapters/ch12.349'), () => { const A = A_(); A.hee.x = 26; A.hee.dir = 'left'; A.hee.fist = true; A.wc12 = 2; G.shake = 9; sfx('slam'); }),
      L('hee', tt('chapters/ch12.350'), () => sfx('smash'))] },
  { dur: 0.4 }
];
// · 가는 길에 · 신발, 양말, 신발, 양말
const CH12_SHOE = [
  { scene: 'cwood12', bgm: 'story', update: up11,
    init(A) { trio(A, -14, -28, -48, { ring12: { x: 4, r: 62 }, foot12: { x: 30 } }); A.hee.lan = 1; },
    delay: 0.5, lines: [
      L('sys', tt('chapters/ch12.351')),
      L('hee', tt('chapters/ch12.352'), () => { A_().hee.dir = 'down'; }),
      L('hee', tt('chapters/ch12.353'), () => { A_().hee.dir = 'right'; }),
      L('hus', '….'),
      L('hus', tt('chapters/ch12.354')),
      L('hee', tt('chapters/ch12.355')),
      L('hus', tt('chapters/ch12.356')),
      L('hee', tt('chapters/ch12.357')),
      L('sys', tt('chapters/ch12.358')),
      L('hus', tt('chapters/ch12.359')),
      L('sys', tt('chapters/ch12.360'))] }
];
// · 보스 · 부스럭 대마왕
const rustIn = A => { trio(A, -40, -68, -20, { ring12: { x: -30, r: 50 }, rus12: { x: 62, t0: G.time - 1, big: 1 } }); A.hee.lan = 1; };
const CH12_RUST = [{ scene: 'cwood12', bgm: 'dark', init: rustIn, delay: 0.5, lines: [
  L('rust12', tt('chapters/ch12.233')), L('hee', tt('chapters/ch12.361')), L('rust12', tt('chapters/ch12.362')), L('hee', tt('chapters/ch12.363')), L('rust12', tt('chapters/ch12.364')),
  L('rust12', tt('chapters/ch12.365')), L('hus', '….'),
  L('rust12', tt('chapters/ch12.366'), () => { G.shake = 8; sfx('boss'); })] }];
const CH12_RUST2 = [{ scene: 'cwood12', bgm: 'dark', init: rustIn, delay: 0.3, lines: [
  L('rust12', tt('chapters/ch12.367'), () => { G.shake = 6; sfx('slam'); }), L('sys', tt('chapters/ch12.368'), () => { A_().ring12.blink = 1; }),
  L('hee', tt('chapters/ch12.369'), () => { A_().hee.dir = 'left'; }), L('hus', tt('chapters/ch12.370')), L('hee', tt('chapters/ch12.371'), () => { const A = A_(); A.ring12.blink = 0; A.sing12 = 2; sfx('lvl'); }), L('hus', tt('chapters/ch12.372')), L('bori', tt('chapters/ch12.373'), () => { A_().bori.jump = true; sfx('bark'); }),
  L('rust12', tt('chapters/ch12.374'), () => { A_().bori.jump = false; })] }];
const CH12_RUST3 = [
  { scene: 'cwood12', bgm: 'story', update: up11,
    init(A) { trio(A, -22, -50, -36, { ring12: { x: 4, r: 62 }, leaf12: { x: 32 } }); A.hee.lan = 1; },
    delay: 0.7, lines: [
      L('sys', tt('chapters/ch12.375')),
      L('rust12', tt('chapters/ch12.376')),
      L('hee', tt('chapters/ch12.377')),
      L('sys', tt('chapters/ch12.378'), () => { A_().hee.dir = 'left'; }),
      L('sys', tt('chapters/ch12.379'), () => { const A = A_(); A.hee.dir = 'right'; A.leaf12.glow = 1; sfx('ding'); }),
      L('hee', tt('chapters/ch12.380')),
      L('rust12', tt('chapters/ch12.381')),
      L('hee', tt('chapters/ch12.382'), () => { sfx('lvl'); }),
      L('rust12', tt('chapters/ch12.383'), () => { A_().leaf12.hop = 1; }),
      L('hus', '….'),
      L('hus', tt('chapters/ch12.384')),
      L('hee', tt('chapters/ch12.385'), () => { const A = A_(); A.hee.dir = 'left'; say11(); G.shake = 6; sfx('warn'); }),
      L('hus', tt('chapters/ch12.386'), unsay)] }
];

// ---------- 엔딩: 수첩 정리 → 41번 자리 → 집 ----------
// · 엔딩 · 수첩 정리
const CH12_ENDING = [
  { scene: 'cfire12', bgm: 'home', update: up11,
    init(A) { trio(A, -34, 30, -12, { chair12: [{ x: -34, b: 1 }, { x: 30, b: 1 }], leaf12: { x: 66, glow: 1 } }); A.bori.y = 14; },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch12.387')),
      L('hee', tt('chapters/ch12.388'))] },
  { play: () => notebook({
    intro: tt('chapters/ch12.389'),
    pairs: [
      { a: tt('chapters/ch12.390'), b: tt('chapters/ch12.391'), c: tt('chapters/ch12.392') },
      { a: tt('chapters/ch12.393'), b: tt('chapters/ch12.394'), c: tt('chapters/ch12.395') },
      { a: tt('chapters/ch12.396'), b: tt('chapters/ch12.397'), c: tt('chapters/ch12.398') },
      { a: tt('chapters/ch12.399'), b: tt('chapters/ch12.400'), c: tt('chapters/ch12.401') }],
    extra: { b: tt('chapters/ch12.402'), c: tt('chapters/ch12.403'), left: tt('chapters/ch12.404') },
    wrong: (a, b) => { const n = NB12.n++; return a === 1 && b === 3 ? ['hee', tt('chapters/ch12.405')] : n % 3 === 0 ? ['hee', tt('chapters/ch12.406')] : n % 3 === 1 ? ['hus', tt('chapters/ch12.407')] : ['hee', tt('chapters/ch12.408')]; }
  }) },
  { scene: 'cfire12', update: up11, init(A) { A.hee.dir = 'right'; },
    delay: 0.2, lines: [
      L('hee', tt('chapters/ch12.409')),
      L('hus', tt('chapters/ch12.410')),
      L('hee', tt('chapters/ch12.411')),
      L('note11', tt('chapters/ch12.412'), () => nt([tt('chapters/ch12.413'), tt('chapters/ch12.414')], tt('chapters/ch12.415')))] },
  { dur: 0.6 },
  // 해 뜨기 전, 41번 자리
  { scene: 'cspot12', bgm: 'home', update: up11,
    init(A) { trio(A, -40, -66, -22, { dawn12: 0.15, chair12: [{ x: 10 }] }); },
    delay: 1.2, lines: [
      L('sys', tt('chapters/ch12.416')),
      L('sys', tt('chapters/ch12.417')),
      L('hee', tt('chapters/ch12.418')),
      L('hus', tt('chapters/ch12.419')),
      L('hee', tt('chapters/ch12.420'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch12.421')),
      L('hee', tt('chapters/ch12.422')),
      L('hus', tt('chapters/ch12.423')),
      L('sys', tt('chapters/ch12.424'), () => { A_().hee.dir = 'down'; }),
      L('sys', tt('chapters/ch12.425'), () => { const A = A_(); A.chair12 = [{ x: -12 }, { x: 34 }]; A.cush12 = { x: 11 }; A.hee.x = 58; sfx('slam'); }),
      L('hee', tt('chapters/ch12.426')),
      L('hee', tt('chapters/ch12.427')),
      L('sys', tt('chapters/ch12.428'), () => { const A = A_(); A.hee = null; A.hus = null; A.bori = null; A.sit12 = { hee: -12, bori: 11, hus: 34 }; A.cush12 = null; A.chair12 = null; }),
      L('sys', tt('chapters/ch12.429'), () => { A_().sit12.lan = G.time; sfx('ding'); }),
      L('hus', tt('chapters/ch12.430')),
      L('hee', tt('chapters/ch12.431')),
      L('sys', tt('chapters/ch12.432')),
      L('hus', tt('chapters/ch12.433')),
      L('hee', tt('chapters/ch12.434')),
      L('hus', tt('chapters/ch12.435')),
      L('hee', tt('chapters/ch12.436')),
      L('hus', tt('chapters/ch12.437')),
      L('hee', tt('chapters/ch12.438')),
      L('sys', tt('chapters/ch12.439'), () => { A_().dawnT = G.time; sfx('lvl'); }),
      L('sys', tt('chapters/ch12.440'))] },
  { dur: 1 },
  // 집
  { scene: 'hliving', bgm: 'story', update: up11,
    init(A) { trio(A, -14, -50, 20, { night: 1, shoe12: { x: 48 } }); A.bori.face = -1; },
    delay: 0.8, lines: [
      L('sys', tt('chapters/ch12.441')),
      L('hee', tt('chapters/ch12.442'), () => { A_().hee.dir = 'left'; }),
      L('hus', tt('chapters/ch12.443')),
      L('hee', tt('chapters/ch12.444'), () => { const A = A_(); A.hee.dir = 'down'; A.lift12 = 1; sfx('ding'); }),
      L('hee', tt('chapters/ch12.445')),
      L('hus', tt('chapters/ch12.446')),
      L('hee', tt('chapters/ch12.447'), () => { const A = A_(); A.lift12 = 0; A.hee.dir = 'left'; }),
      L('sys', tt('chapters/ch12.448'), () => { G.shake = 3; sfx('lvl'); }),
      L('hus', tt('chapters/ch12.449')),
      L('hee', tt('chapters/ch12.450'))] },
  { dur: 0.6 }
];
const NB12 = { n: 0 };

// ---------- 필드: 걸으면서 · 번호 조약돌 ----------
// · 걸으면서 하는 말
const WALK12 = [
  [[6, 'hee', tt('chapters/ch12.451')], [9, 'hus', tt('chapters/ch12.452')], [12, 'hee', tt('chapters/ch12.453')], [14.5, 'hus', tt('chapters/ch12.454')], [27, 'kid', tt('chapters/ch12.455')], [30, 'hus', tt('chapters/ch12.28')]],
  [[6, 'hee', tt('chapters/ch12.456')], [9, 'hus', tt('chapters/ch12.457')], [12, 'hee', tt('chapters/ch12.458')], [14.5, 'hus', tt('chapters/ch12.459')], [26, 'hee', tt('chapters/ch12.460')]],
  [[6, 'hee', tt('chapters/ch12.461')], [9, 'hus', tt('chapters/ch12.462')], [12, 'hee', tt('chapters/ch12.463')], [22, 'bori', tt('chapters/ch12.464')], [25, 'hee', tt('chapters/ch12.465')]],
  [[5, 'hee', tt('chapters/ch12.466')], [7.5, 'hus', tt('chapters/ch12.231')], [13, 'hee', tt('chapters/ch12.467')], [16, 'hus', tt('chapters/ch12.468')], [24, 'hee', tt('chapters/ch12.469')]]
];
// · 번호 조약돌 1번 ~ 40번 (스테이지마다 열 개, 지나가면 주움)
const STONE12 = [
  tt('chapters/ch12.470'), tt('chapters/ch12.471'), tt('chapters/ch12.472'), tt('chapters/ch12.473'), tt('chapters/ch12.474'), tt('chapters/ch12.475'), tt('chapters/ch12.476'), tt('chapters/ch12.477'), tt('chapters/ch12.478'), tt('chapters/ch12.479'),
  tt('chapters/ch12.480'), tt('chapters/ch12.481'), tt('chapters/ch12.482'), tt('chapters/ch12.483'), tt('chapters/ch12.484'), tt('chapters/ch12.485'), tt('chapters/ch12.486'), tt('chapters/ch12.487'), tt('chapters/ch12.488'), tt('chapters/ch12.489'),
  tt('chapters/ch12.490'), tt('chapters/ch12.491'), tt('chapters/ch12.492'), tt('chapters/ch12.493'), tt('chapters/ch12.494'), tt('chapters/ch12.495'), tt('chapters/ch12.496'), tt('chapters/ch12.497'), tt('chapters/ch12.498'), tt('chapters/ch12.499'),
  tt('chapters/ch12.500'), tt('chapters/ch12.501'), tt('chapters/ch12.502'), tt('chapters/ch12.503'), tt('chapters/ch12.504'), tt('chapters/ch12.505'), tt('chapters/ch12.506'), tt('chapters/ch12.507'), tt('chapters/ch12.508'), tt('chapters/ch12.509')];

// ---------- 필드: 따라다니는 오빠 · 걸으면서 · 가는 길에 · 보스 앞뒤 이야기 · 불빛 ----------
/** 스테이지마다: 가는 길에 [자리, 이야기, 기록 이름] · 보스 만나면 · 절반 · 이기면 */
const FIELD12 = () => [
  { at: ONE12, spot: 'one', cut: CH12_ONE, meet: CH12_TENT, half: CH12_TENT2, win: CH12_TENT3 },
  { at: BLOT12, spot: 'blot', cut: CH12_BLOT, meet: CH12_COOL, half: CH12_COOL2, win: CH12_COOL3 },
  { at: HERE12, spot: 'here', cut: CH12_HERE, meet: CH12_SMOKE, half: CH12_SMOKE2, win: CH12_SMOKE3 },
  { at: SHOE12, spot: 'shoe', cut: CH12_SHOE, meet: CH12_RUST, half: CH12_RUST2, win: CH12_RUST3 }
];
const mark12 = k => { const C = G.pd.ch12; C.seen = C.seen || {}; C.seen[k] = 1; saveGame(); };
/** 번호 조약돌: 세이브 pd.ch12.peb = 주운 번호들 */
const pebs = () => { const C = G.pd.ch12; return C.peb || (C.peb = []); };
function getPeb(n) { const B = pebs(); if (B.includes(n)) return; B.push(n); saveGame(); sfx('ding'); emit('toast', tt('chapters/ch12.510', { n, v1: STONE12[n - 1], length: B.length }), 'good'); if (B.length === 40) emit('toast', tt('chapters/ch12.511'), 'lv'); }
/** 시작 자리에서 걸어서 갈 수 있는 곳인지 (숲 속·집 뒤에 물건이 놓이지 않게) */
function reach12(W) {
  const C = 10, w = Math.ceil(W.W / C), h = Math.ceil(W.H / C), ok = new Uint8Array(w * h), free = (i, j) => { const x = i * C + 5, y = j * C + 5; return x > 18 && x < W.W - 18 && y > 60 && y < W.H - 18 && !W.solids.some(s => solidNear(s, x, y, 7)); }, q = [[Math.floor(W.start.x / C), Math.floor(W.start.y / C)]]; ok[q[0][1] * w + q[0][0]] = 1;
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, k = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || ok[k] || !free(x, y)) continue; ok[k] = 1; q.push([x, y]); } }
  return (x, y) => !!ok[Math.floor(y / C) * w + Math.floor(x / C)];
}
/** 이 스테이지의 조약돌 자리 (늘 같은 자리) */
function pebSpots(n) { const R = mulberry(1200 + n * 77), W = G.world, go = reach12(W), out = []; for (let i = 0; i < 10; i++) for (let k = 0; k < 400; k++) { const x = 40 + R() * (W.W - 80), y = 120 + R() * (W.H - 200), far = k < 200 ? 62 : 34; if (!go(x, y) || out.some(q => Math.hypot(q.x - x, q.y - y) < far) || Math.hypot(x - W.start.x, y - W.start.y) < 50) continue; out.push({ x, y }); break; } return out; }
const pebDraw = f => { const u = Math.abs(Math.sin(f.t * 2.2 + f.n)) * 1.5; pEll(ctx, Math.round(f.x), Math.round(f.y), 8, 4, 'rgba(255,240,170,0.35)'); const i = cpPebble(); ctx.drawImage(i, Math.round(f.x - i.width / 2), Math.round(f.y - i.height + 4 - u)); if (Math.sin(f.t * 3 + f.n) > 0.6) { fr(f.x + 5, f.y - 10 - u, 1, 3, '#ffffff'); fr(f.x + 4, f.y - 9 - u, 3, 1, '#ffffff'); } };
/** 장작: 주우면 불이 커짐 */
const logDraw = f => { const y = f.y - Math.abs(Math.sin(f.t * 3)) * 2; pEll(ctx, Math.round(f.x), Math.round(f.y + 1), 11, 5, 'rgba(255,190,90,0.35)'); ctx.save(); ctx.translate(Math.round(f.x), Math.round(y - 4)); ctx.rotate(-0.25); fr(-9, -3, 18, 7, '#2b1b24'); fr(-8, -2, 14, 5, '#8a5f3e'); fr(-8, -2, 14, 1, '#b08458'); fr(6, -2, 2, 5, '#e4c49a'); ctx.restore(); };
/** 불빛 안인지 (모닥불 · 희수 둘레 · 켜진 야광찌) */
function lit12(x, y) { const W = G.world, P = G.P; if (P && Math.hypot(x - P.x, (y - P.y) * 1.1) < (W.heroR || 62) * 0.86) return true; return (W.lights || []).some(l => Math.hypot(x - l.x, (y - l.y) * 1.1) < l.r * 0.86); }
function ch12OnZone(pd, z) {
  sync12(); const n = z - CH_Z0[12], F = FIELD12()[n], B = WALK12[n], first = !chClr(pd, 12), C = pd.ch12, W = G.world; let i = 0, bye = 0; C.seen = C.seen || {};
  if (n === 1) { W.wind = { a: Math.PI / 2, k: 0.3, t: 0, base: 0.34, nx: 1e9 }; G.fx.push({ k: 'mgr12', t: 0, dur: 1e9, onTick(f, dt) { const w = W.wind; if (!(w.gust > 0)) w.a = Math.PI / 2; wind11Tick(dt); if (!lee12(G.P.x, G.P.y) && G.P.y < 640) G.P.y += w.k * 20 * dt; } }); }
  if (n === 2) fireCare(W); if (n === 3) lantern(W);
  const hus = { k: 'hus11', x: G.P.x - 32, y: G.P.y + 4, t: 0, dur: 1e9, mv: 0, layer: n === 3 ? f => { hus11Draw(f); if (!W.hush) for (let q = 0; q < 2; q++) { const p = (f.t * 0.5 + q / 2) % 1; ctx.globalAlpha = Math.sin(p * 3.14); txt(q ? '♪' : '♫', f.x + (q ? 8 : -8) + Math.sin(f.t * 3 + q) * 2, f.y - 26 - p * 14, 9, '#ff9fcf', '#2b1b24'); ctx.globalAlpha = 1; } } : hus11Draw, onTick(f, dt) { const P = G.P, s = P.dir === 'left' ? 1 : -1, tx = P.x + (s < 0 ? -30 : 26), ty = P.y + 6, d = Math.hypot(tx - f.x, ty - f.y), k = 1 - Math.exp(-3 * dt); f.mv = d > 7 ? 1 : 0; if (d > 6) { f.x += (tx - f.x) * k; f.y += (ty - f.y) * k; } } }; G.fx.push(hus);
  const B0 = pebs(); pebSpots(n).forEach((p, q) => { const no = n * 10 + q + 1; if (B0.includes(no) || (first && ((no === 1 && !C.seen.one) || (no === 17 && !C.seen.blot)))) return; G.fx.push({ k: 'peb12', n: no, x: p.x, y: p.y, t: 0, dur: 1e9, gd: pebDraw, onTick(f) { const d = Math.hypot(G.P.x - f.x, G.P.y - f.y); f.pick = G.exitOpen && d < 170 ? { x: f.x, y: f.y } : null; if (d < 15 && G.state === 'play') { f.dur = f.t; getPeb(no); } } }); });
  if (!first) return; if (!C.seen['tip' + n] && n) { mark12('tip' + n); emit('toast', ['', tt('chapters/ch12.512'), tt('chapters/ch12.513'), tt('chapters/ch12.514')][n], 'good'); }
  G.fx.push({ k: 'mgr12', t: 0, dur: 1e9, onTick(f) {
    if (G.state !== 'play') return; const b = G.boss && !G.boss.dead ? G.boss : null, calm = !G.ult;
    if (i < B.length && f.t > B[i][0] && !b) { const [, who, s] = B[i++]; if (who === 'hee') bubble(G.P, s, 2.5); else if (who === 'hus') bubble(hus, s, 2.5); else if (who === 'bori' && G.bori) bubble(G.bori, s, 2); else if (who === 'kid') word(G.P.x + 30, G.P.y - 50, s, '#ffd84a', 2.4); }
    if (!b && calm && !C.seen[F.spot] && f.t > 5 && (Math.hypot(G.P.x - F.at.x, G.P.y - F.at.y) < 32 || G.zoneKills >= ZONES[z].quota * 0.6 || G.bossSpawned)) { mark12(F.spot); cut11(F.cut, () => { if (n < 2) getPeb(n ? 17 : 1); }); return; }
    if (b && calm && b.spawnT <= 0 && !C.seen['meet' + n]) { mark12('meet' + n); cut11(F.meet, () => { b.st = 'roam'; b.stT = 1.2; }); return; }
    if (b && !C.seen['half' + n]) { b.hpMin = b.maxHp * 0.5; if (b.hp <= b.hpMin && calm) { b.hpMin = 0; mark12('half' + n); cut11(F.half, () => { b.st = 'roam'; b.stT = 1; if (n === 3) { b.stun = Math.max(b.stun, 5); word(b.x, b.y - b.h - 12, tt('chapters/ch12.515'), '#ff9fcf', 2.2); } }); return; } }
    if (G.bossDefeated && calm && !C.seen['win' + n]) { bye += 1; if (bye > 70) { mark12('win' + n); cut11(F.win); } }
  } });
  if (!C.seen[F.spot]) G.fx.push({ k: 'spot12', x: F.at.x, y: F.at.y, t: 0, dur: 1e9, gd: spot11, onTick(f) { if (C.seen[F.spot]) f.dur = f.t; } });
}
/** 모닥불: 조금씩 작아지고, 장작을 주우면 커짐. W.fire.k 0.35 ~ 1.3 */
function fireCare(W) {
  W.heroR = 50; W.lit = lit12; W.fire.k = 1; W.fuelT = 4; W.go12 = reach12(W); const L = W.lights = [{ x: FIRE12.x, y: FIRE12.y - 8, r: 130 }];
  G.fx.push({ k: 'mgr12', t: 0, dur: 1e9, onTick(f, dt) {
    const K = W.fire; K.k = Math.max(0.35, K.k - dt * 0.011); L[0].r = 62 + K.k * 82 + Math.sin(f.t * 8) * 2; W.fuelT -= dt; if (K.lean && !(K.hold > 0)) K.lean *= Math.exp(-3 * dt); if (K.hold > 0) K.hold -= dt; if (W.fuelT > 0 || G.fx.filter(q => q.k === 'log12').length > 2) return; W.fuelT = G.boss ? 7 : 11;
    let p = null; for (let i = 0; i < 20 && !p; i++) { const a = rand(0, 6.28), r = rand(60, 150), x = FIRE12.x + Math.cos(a) * r, y = FIRE12.y + Math.sin(a) * r * 0.8; if (W.go12(x, y)) p = { x, y }; } if (!p) return; G.fx.push({ k: 'log12', x: p.x, y: p.y, t: 0, dur: 24, gd: logDraw, onTick(q) { const d = Math.hypot(G.P.x - q.x, G.P.y - q.y); q.pick = K.k < 0.75 && d < 190 && !G.fx.some(e => e.goto) ? { x: q.x, y: q.y } : null; if (d < 17) { q.dur = q.t; K.k = Math.min(1.3, K.k + 0.34); sfx('fizz'); word(FIRE12.x, FIRE12.y - 44, tt('chapters/ch12.516'), '#ffb43c', 2); burst(FIRE12.x, FIRE12.y - 20, '#ffb43c', 16, 90); } } });
  } });
}
/** 랜턴: 희수 둘레만 밝음. 손을 잡으면 더 넓고, 야광찌는 들어서자마자 하나씩 꺼짐 */
function lantern(W) {
  W.lanR = PICK12.night ? 74 : 92; W.heroR = W.lanR; W.lit = lit12; W.hush = 0; W.lights = W.chemi.map(c => ({ x: c.x, y: c.y - 24, r: 30, c })); for (const c of W.chemi) c.on = 1;
  G.fx.push({ k: 'mgr12', t: 0, dur: 1e9, onTick(f, dt) { W.chemi.forEach((c, i) => { if (c.on && f.t > 2.5 + i * 1.1) { c.on = 0; W.lights = W.lights.filter(l => l.c !== c); if (i % 3 === 0) sfx('warn'); } }); if (W.flick > 0) W.flick -= dt; const to = W.flick > 0 ? 34 + Math.abs(Math.sin(f.t * 15)) * 14 : W.lanR; W.heroR += (to - W.heroR) * Math.min(1, dt * 6); } });
}

// ---------- 보스 공용 ----------
const PEG12 = p => { ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate(Math.atan2(p.vy, p.vx)); fr(-7, -2, 13, 4, '#2b1b24'); fr(-6, -1, 11, 2, '#c8d4e4'); fr(-7, -4, 4, 8, '#2b1b24'); fr(-6, -3, 2, 6, '#ffb43c'); ctx.restore(); };
const ICE12 = p => { const x = Math.round(p.x), y = Math.round(p.y); fr(x - 5, y - 5, 10, 10, '#2b1b24'); fr(x - 4, y - 4, 8, 8, '#a8dcf8'); fr(x - 4, y - 4, 8, 2, '#ffffff'); fr(x - 4, y - 4, 2, 8, '#dff6ff'); };
const SMK12 = p => { const x = Math.round(p.x), y = Math.round(p.y); pc(x, y, 6, '#4a4452'); pc(x, y, 5, '#b8b0be'); pc(x - 2, y - 2, 2, '#dcd6e0'); };
const LEAF12 = p => { ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate(p.rot); fr(-5, -3, 10, 6, '#2b1b24'); fr(-4, -2, 8, 4, '#d88a3a'); fr(-4, 0, 8, 1, '#8a4a24'); ctx.restore(); };
/** 안전한 자리 표시 + 가는 길 화살표 */
const safe12 = (p, r, t) => { ctx.globalAlpha = 0.45 + Math.sin(t * 8) * 0.25; pEll(ctx, Math.round(p.x), Math.round(p.y), r, Math.round(r * 0.6), 'rgba(124,240,124,0.6)'); ctx.globalAlpha = 1; pRingE(p.x, p.y, r, r * 0.6, '#3cc85a'); };
const bar12 = (x, y, k, c) => { fr(x - 22, y, 44, 4, '#2b1b24'); fr(x - 21, y + 1, 42 * k, 2, c); };

/** 텐트: 번호 폴대 넷을 1 → 4 순서로 밟기. 다 밟으면 똑바로 서서 굳고, 틀리거나 늦으면 폭삭 */
function polesPat(e, enr) {
  const P = G.P, c = o9In((P.x * 2 + e.x) / 3, (P.y * 2 + e.y) / 3), ord = [1, 2, 3, 4].sort(() => Math.random() - 0.5), dur = enr ? 6 : 7.2, L = [[-64, -46], [64, -46], [64, 46], [-64, 46]].map(([x, y], i) => ({ p: o9In(c.x + x, c.y + y), n: ord[i] })).sort((a, b) => a.n - b.n); e.st = 'poles'; e.stT = dur + 0.2; bubble(e, tt('chapters/ch12.517'), 1.6); sfx('open');
  G.fx.push({ k: 'pole12', x: 0, y: 0, t: 0, dur, i: 0, goto: L[0].p,
    gd(f) { for (const q of L) { const on = q.n <= f.i, cur = q.n === f.i + 1; pEll(ctx, q.p.x, q.p.y, 16, 10, on ? 'rgba(124,240,124,0.45)' : cur ? 'rgba(255,216,74,0.5)' : 'rgba(255,255,255,0.22)'); pRingE(q.p.x, q.p.y, 16, 10, on ? '#3cc85a' : cur ? '#ffd84a' : '#ffffff'); } },
    fd(f) { L.forEach((q, j) => { const on = q.n <= f.i, x = q.p.x, y = q.p.y, h = 32, cur = q.n === f.i + 1, u = cur ? Math.abs(Math.sin(f.t * 6)) * 3 : 0; pxLine(x - 4, y, x + 4, y - h, '#2b1b24', 4); pxLine(x - 4, y, x + 4, y - h, on ? '#7cf07c' : '#b8c4d4', 2); fr(x - 8, y - h - 13 - u, 17, 15, '#2b1b24'); fr(x - 7, y - h - 12 - u, 15, 13, on ? '#7cf07c' : ['#ffd84a', '#ff9fcf', '#8ad0f4', '#ffb43c'][j]); txt(String(q.n), x + 0.5, y - h - 5 - u, 10, '#2b1b24', null); }); bar12(P.x, P.y - 42, 1 - f.t / f.dur, '#ffd84a'); if (L[f.i]) goto11(P.x, P.y, L[f.i].p, f.t, '#ffd84a'); },
    onTick(f) { if (e.dead) { f.ended = true; f.dur = f.t; return; } const q = L.find(a => a.n > f.i && Math.hypot(P.x - a.p.x, (P.y - a.p.y) * 1.3) < 16); if (!q) return; if (q.n === f.i + 1) { f.i++; sfx('ding'); burst(q.p.x, q.p.y - 10, '#7cf07c', 8, 70); if (L[f.i]) f.goto = L[f.i].p; else { f.ok = f.ended = true; f.dur = f.t; e.st = 'stiff'; e.stT = enr ? 4.2 : 5; e.stun = 0; word(e.x, e.y - e.h - 12, tt('chapters/ch12.518'), '#7cf07c', 2.4); sfx('lvl'); } } else { f.ended = true; f.dur = f.t; word(P.x, P.y - 40, tt('chapters/ch12.519'), '#ff5a6e', 1.9); sfx('warn'); flopPat(e, enr); } },
    onEnd() { if (!e.dead && e.st === 'poles') flopPat(e, enr); } });
}
/** 폭삭: 텐트가 통째로 덮침. 지퍼가 열린 쪽으로 빠져나가기 */
function flopPat(e, enr) {
  const P = G.P, c = o9In(P.x, P.y), r = 84, dur = enr ? 1.7 : 2; let z = null; for (let k = 0; k < 12; k++) { const a = rand(0, 6.28), p = { x: c.x + Math.cos(a) * (r + 4), y: c.y + Math.sin(a) * (r * 0.6 + 6) }, q = o9In(p.x, p.y); if (!z || Math.hypot(q.x - p.x, q.y - p.y) < 2) z = q; if (Math.hypot(q.x - p.x, q.y - p.y) < 2) break; } e.st = 'flop'; e.stT = dur; e.tx = c.x; e.ty = c.y; e.jx = e.x; e.jy = e.y; e.jT = dur; bubble(e, tt('chapters/ch12.520'), 1.2); sfx('boss');
  G.fx.push({ k: 'flop12', x: c.x, y: c.y, t: 0, dur, goto: z, gd(f) { const p = f.t / f.dur; pEll(ctx, c.x, c.y, r, r * 0.6, `rgba(224,112,58,${0.2 + p * 0.35})`); pRingE(c.x, c.y, r, r * 0.6, 'rgba(255,60,60,0.95)'); pEll(ctx, c.x, c.y, r * p, r * 0.6 * p, 'rgba(60,20,20,0.3)'); safe12(z, 24, f.t); }, fd(f) { txt(tt('chapters/ch12.521'), z.x, z.y - 22 - Math.abs(Math.sin(f.t * 7)) * 3, 10, '#ffffff', '#1c6a2a'); goto11(P.x, P.y, z, f.t, '#7cf07c'); },
    onEnd() { if (e.dead || G.state !== 'play') return; G.shake = 11; sfx('slam'); G.fx.push({ k: 'ring', x: c.x, y: c.y, r, col: '#e0703a', t: 0, dur: 0.45 }); burst(c.x, c.y, '#f4985a', 26, 130); const out = ((P.x - c.x) / r) ** 2 + ((P.y - c.y) / (r * 0.6)) ** 2 > 1 || Math.hypot(P.x - z.x, P.y - z.y) < 25; if (out) word(P.x, P.y - 38, tt('chapters/ch12.522'), '#7cf07c', 1.7); else { hurtPlayer(e.atk * 2.3, e); P.slowT = Math.max(P.slowT || 0, 1.4); } } });
}
/** 아이스박스: 물살이 세지고 얼음이 떠내려옴. 징검돌이 있는 곳에서는 그 위로 */
function flowPat(e, enr) {
  const W = G.world, P = G.P, brook = !!W.brook, dur = enr ? 3.2 : 2.7, a = brook ? Math.PI / 2 : Math.floor(rand(0, 4)) * Math.PI / 2, st = brook ? STEP12.map(([x, y]) => ({ x, y })).concat([BLOT12]).sort((p, q) => Math.hypot(p.x - P.x, p.y - P.y) - Math.hypot(q.x - P.x, q.y - P.y))[0] : null; e.st = 'flow'; e.stT = dur + 0.5; bubble(e, tt('chapters/ch12.523'), 1.5); sfx('splash'); if (W.wind) { W.wind.ga = a; W.wind.gk = 1; W.wind.gust = dur; }
  G.fx.push({ k: 'flow12', x: 0, y: 0, t: 0, dur, sw: 0.5, goto: st && Math.hypot(st.x - P.x, st.y - P.y) < 130 ? st : null, gd(f) { if (st) safe12(st, 19, f.t); else for (let i = 0; i < 26; i++) { const q = ((f.t * 150 + i * 37) % 320) - 160, s = ((i * 61) % 300) - 150, x = P.x + Math.cos(a) * q - Math.sin(a) * s, y = P.y + Math.sin(a) * q + Math.cos(a) * s; ctx.globalAlpha = 0.5; pxLine(x, y, x + Math.cos(a) * 15, y + Math.sin(a) * 15, '#a8dcf8'); ctx.globalAlpha = 1; } }, fd(f) { if (st) goto11(P.x, P.y, st, f.t, '#7cf07c'); },
    onTick(f, dt) { if (e.dead) { f.dur = f.t; return; } const dry = W.lee && W.lee(P.x, P.y); if (!dry) { P.x += Math.cos(a) * 62 * dt; P.y += Math.sin(a) * 62 * dt; } if (brook) for (const p of G.projs) if (p.ice12 && p.life > 0 && (STEP12.some(([x, y]) => Math.hypot(p.x - x, p.y - y) < 21) || Math.hypot(p.x - BLOT12.x, p.y - BLOT12.y) < 24)) { p.life = 0; burst(p.x, p.y, '#dff6ff', 5, 60); } f.sw -= dt; if (f.sw <= 0) { f.sw = enr ? 0.13 : 0.19; f.no = (f.no || 0) + 1; const s = f.no % 3 ? rand(-130, 130) : rand(-9, 9) + (brook ? 280 - P.x : 0), p = shot11(e, a, 165, ICE12, 5); p.ice12 = 1; p.x = clamp((brook ? 280 : P.x) - Math.cos(a) * 190 - Math.sin(a) * s, 6, W.W - 6); p.y = clamp(P.y - Math.sin(a) * 180 + Math.cos(a) * s, 6, W.H - 6); p.life = 2.4; } } });
}
/** 뚜껑이 열리면 빨려 들어감 → 덥석 */
function bitePat(e, enr) {
  const W = G.world, P = G.P, dur = enr ? 1.9 : 2.2; e.st = 'bite'; e.stT = dur; e.hopY = 0; bubble(e, tt('chapters/ch12.524'), 1.5); sfx('gohome'); const away = () => { const a = Math.atan2(P.y - e.y, P.x - e.x); return o9In(e.x + Math.cos(a) * 150, e.y + Math.sin(a) * 120); };
  G.fx.push({ k: 'bite12', x: e.x, y: e.y, t: 0, dur, goto: away(), gd(f) { const p = f.t / f.dur; pEll(ctx, e.x, e.y, 62, 37, `rgba(74,134,200,${0.2 + p * 0.3})`); pRingE(e.x, e.y, 62, 37, 'rgba(255,60,90,0.95)'); for (let i = 0; i < 18; i++) { const q = 1 - ((f.t * 1.1 + i / 18) % 1), b = i * 2.4; ctx.globalAlpha = 1 - q * 0.7; pxLine(e.x + Math.cos(b) * q * 160, e.y + Math.sin(b) * q * 110, e.x + Math.cos(b) * (q * 160 - 12), e.y + Math.sin(b) * (q * 110 - 8), '#cfeaff', 2); ctx.globalAlpha = 1; } },
    onTick(f, dt) { if (e.dead) { f.dur = f.t; return; } f.goto = away(); const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > 8 && d < 260 && !(W.brook && lee12(P.x, P.y) && P.y > 122 && P.y < 648 && Math.abs(P.x - 280) < 120)) { const k = (enr ? 96 : 82) * dt; P.x += (e.x - P.x) / d * k; P.y += (e.y - P.y) / d * k; } },
    onEnd() { if (e.dead || G.state !== 'play') return; o9Slam(e, 62, 2.1, '#4a86c8'); word(e.x, e.y - e.h - 8, tt('chapters/ch12.525'), '#8ad0f4', 2); sfx('splash'); } });
}
/** 연기: 불꽃이 기우는 쪽 절반이 연기로 뒤덮임 → 반대쪽으로 */
function leanPat(e, enr) {
  const W = G.world, P = G.P, F = W.fire, cx = F ? F.x : clamp(e.x, 120, W.W - 120), d = Math.random() < 0.5 ? -1 : 1, dur = enr ? 1.9 : 2.3, to = () => ({ x: clamp(cx - d * 62, 34, W.W - 34), y: clamp(P.y, o9Top(), W.H - 34) }); e.st = 'lean'; e.stT = dur + 0.4; bubble(e, tt('chapters/ch12.526'), 1.5); sfx('warn'); if (F) { F.lean = d; F.hold = dur + 0.5; }
  G.fx.push({ k: 'lean12', x: cx, y: 0, t: 0, dur, goto: to(), onTick(f) { if (e.dead) { f.dur = f.t; return; } f.goto = to(); }, gd(f) { const p = f.t / f.dur, x0 = d > 0 ? cx : 0, w = d > 0 ? W.W - cx : cx; ctx.fillStyle = `rgba(190,180,200,${0.12 + p * 0.42})`; ctx.fillRect(x0, 0, w, W.H); for (let i = 0; i < 34; i++) { const q = (f.t * 0.5 + i / 34) % 1, x = cx + d * (q * w), y = G.cam.y + ((i * 47) % 300); ctx.globalAlpha = 0.28 * p; pEll(ctx, Math.round(x), Math.round(y), 14, 9, i % 2 ? '#e0dae4' : '#b4acba'); ctx.globalAlpha = 1; } ctx.fillStyle = 'rgba(255,60,90,0.9)'; ctx.fillRect(cx - 1, 0, 2, W.H); ctx.fillStyle = 'rgba(124,240,124,0.13)'; ctx.fillRect(d > 0 ? 0 : cx, 0, d > 0 ? cx : W.W - cx, W.H); },
    fd(f) { txt(tt('chapters/ch12.527'), P.x, P.y - 46, 10, '#ffffff', '#2b1b24'); bar12(P.x, P.y - 40, 1 - f.t / f.dur, '#7cf07c'); if ((P.x - cx) * d > -14) goto11(P.x, P.y, f.goto, f.t, '#7cf07c'); },
    onEnd() { if (e.dead || G.state !== 'play') return; G.shake = 8; sfx('gohome'); if ((P.x - cx) * d > -4) { hurtPlayer(e.atk * 2, e); word(P.x, P.y - 40, tt('chapters/ch12.528'), '#ff5a6e', 1.7); } else word(P.x, P.y - 40, tt('chapters/ch12.529'), '#7cf07c', 1.5); } });
}
/** 따라다니는 연기 구름 하나 */
function cloud12(e, x, y, dur) { G.fx.push({ k: 'cloud12', x, y, t: 0, dur, hit: 0.8, layer(f) { const s = Math.min(1, f.t * 2.5, (f.dur - f.t) * 2.5); shadow(f.x, f.y, 16 * s); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = Math.sqrt(i / 8) * 11 * s; pEll(ctx, Math.round(f.x + Math.cos(a) * r + Math.sin(f.t * 3 + i)), Math.round(f.y - 12 + Math.sin(a) * r * 0.7), Math.max(1, Math.round(8 * s)), Math.max(1, Math.round(6 * s)), i % 3 ? '#b8b0be' : '#dcd6e0'); } fr(f.x - 4, f.y - 14, 2, 3, '#2b1b24'); fr(f.x + 3, f.y - 14, 2, 3, '#2b1b24'); }, onTick(f, dt) { if (e.dead) { f.dur = f.t; return; } const P = G.P, d = Math.hypot(P.x - f.x, P.y - f.y) || 1, v = 52 + f.t * 3; f.x += (P.x - f.x) / d * v * dt; f.y += (P.y - f.y) / d * v * dt; f.hit -= dt; if (f.hit <= 0 && d < 17) { f.hit = 0.9; hurtPlayer(e.atk * 1.1, e); P.slowT = Math.max(P.slowT || 0, 0.8); } } }); }
/** 부스럭: 노래가 뚝 끊기면 바로 뒤에 나타남. 「앞장서」를 골랐으면 오빠가 먼저 놀라서 알려 줌 */
function behindPat(e, enr) {
  const W = G.world, P = G.P, warn = W.lanR && PICK12.night ? 0.35 : 0, dur = enr ? 0.95 : 1.15; e.st = 'gone'; e.stT = dur; e.ghost = 0.1; W.hush = 1; word(P.x, P.y - 48, tt('chapters/ch12.530'), '#ff9fcf', 2); sfx('warn');
  G.fx.push({ k: 'wait12', x: 0, y: 0, t: 0, dur, onEnd() { if (e.dead || G.state !== 'play') return; const q = o9In(P.x - P.fx * 34, P.y - P.fy * 28), wind = (enr ? 0.62 : 0.78) + warn; e.x = q.x; e.y = q.y; e.ghost = 1; e.st = 'boo'; e.stT = wind; bubble(e, tt('chapters/ch12.233'), wind); if (warn) { const h = G.fx.find(f => f.k === 'hus11'); if (h) bubble(h, tt('chapters/ch12.531'), 1.2); } sfx('boss'); const a = Math.atan2(P.y - q.y, P.x - q.x), to = o9In(P.x + Math.cos(a) * 80, P.y + Math.sin(a) * 66); G.fx.push({ k: 'circle', x: q.x, y: q.y, r: 56, t: 0, dur: wind, goto: to }); } });
}

regChapter({
  c: 12, name: tt('chapters/ch12.532'), title: tt('chapters/ch12.533'), pick: [tt('chapters/ch12.532'), tt('chapters/ch12.532')], lv: 50, baseL: 56, slow: 1,
  onZone: ch12OnZone,
  zones: [
    { name: tt('chapters/ch12.534'), sub: 'STAGE 46', quota: 56, max: 15, spawnInt: 1.0, mons: [['cpeg12', 4], ['crope12', 3], ['cant12', 4], ['csock12', 3]], boss: 'tent12', theme: 'pitch12', next: tt('chapters/ch12.535') },
    { name: tt('chapters/ch12.535'), sub: 'STAGE 47', quota: 58, max: 15, spawnInt: 1.0, mons: [['cmoss12', 4], ['cduck12', 3], ['cbait12', 3], ['cnood12', 4]], boss: 'cool12', theme: 'brook12', next: tt('chapters/ch12.536') },
    { name: tt('chapters/ch12.536'), sub: 'STAGE 48', quota: 60, max: 15, spawnInt: 0.95, mons: [['cember12', 4], ['clog12', 4], ['cmarsh12', 3], ['cnut12', 3]], boss: 'smoke12', theme: 'fire12', next: tt('chapters/ch12.537') },
    { name: tt('chapters/ch12.537'), sub: 'FINAL STAGE', quota: 62, max: 16, spawnInt: 0.95, mons: [['cchemi12', 3], ['cleaf12', 4], ['cowl12', 3], ['croot12', 4]], boss: 'rust12', theme: 'wood12', next: '' },
  ],
  mons: {
    cpeg12:   { name: tt('chapters/ch12.538'), spr: 'cpeg12', hp: 3200, atk: 216, def: 36, spd: 46, xp: 492, gold: [120, 155], r: 6, ai: 'hop', col: '#b8c4d4' },
    crope12:  { name: tt('chapters/ch12.539'), spr: 'crope12', hp: 2850, atk: 220, def: 32, spd: 73, xp: 494, gold: [120, 155], r: 7, ai: 'charge', col: '#ff8a3c' },
    cant12:   { name: tt('chapters/ch12.540'), spr: 'cant12', hp: 3000, atk: 217, def: 33, spd: 52, xp: 492, gold: [120, 155], r: 7, ai: 'chase', col: '#6a4038' },
    csock12:  { name: tt('chapters/ch12.541'), spr: 'csock12', hp: 2700, atk: 218, def: 30, spd: 68, xp: 494, gold: [120, 155], r: 6, ai: 'float', col: '#f4f0ea', fly: 1 },
    cmoss12:  { name: tt('chapters/ch12.542'), spr: 'cmoss12', hp: 4200, atk: 223, def: 46, spd: 44, xp: 510, gold: [124, 160], r: 7, ai: 'hop', col: '#6aa84a' },
    cduck12:  { name: tt('chapters/ch12.543'), spr: 'cduck12', hp: 3250, atk: 229, def: 36, spd: 75, xp: 512, gold: [124, 160], r: 7, ai: 'charge', col: '#fffdf4' },
    cbait12:  { name: tt('chapters/ch12.544'), spr: 'cbait12', hp: 2900, atk: 226, def: 31, spd: 39, xp: 514, gold: [124, 160], r: 6, ai: 'ranged', proj: 'pebble', col: '#ffa08a' },
    cnood12:  { name: tt('chapters/ch12.545'), spr: 'cnood12', hp: 3700, atk: 224, def: 40, spd: 48, xp: 510, gold: [124, 160], r: 7, ai: 'chase', col: '#e8525f' },
    cember12: { name: tt('chapters/ch12.546'), spr: 'cember12', hp: 3000, atk: 232, def: 33, spd: 70, xp: 530, gold: [128, 166], r: 6, ai: 'float', col: '#ff8a3c', fly: 1 },
    clog12:   { name: tt('chapters/ch12.547'), spr: 'clog12', hp: 4400, atk: 230, def: 48, spd: 46, xp: 528, gold: [128, 166], r: 8, ai: 'chase', col: '#8a6444' },
    cmarsh12: { name: tt('chapters/ch12.548'), spr: 'cmarsh12', hp: 3500, atk: 233, def: 38, spd: 47, xp: 530, gold: [128, 166], r: 6, ai: 'hop', col: '#4a3a40' },
    cnut12:   { name: tt('chapters/ch12.549'), spr: 'cnut12', hp: 3150, atk: 235, def: 34, spd: 40, xp: 534, gold: [128, 166], r: 6, ai: 'ranged', proj: 'flash', col: '#8a4a2a' },
    cchemi12: { name: tt('chapters/ch12.550'), spr: 'cchemi12', hp: 3150, atk: 239, def: 34, spd: 71, xp: 548, gold: [132, 172], r: 6, ai: 'float', col: '#8ab0a8', fly: 1 },
    cleaf12:  { name: tt('chapters/ch12.551'), spr: 'cleaf12', hp: 3650, atk: 240, def: 39, spd: 48, xp: 548, gold: [132, 172], r: 7, ai: 'hop', col: '#c8783a' },
    cowl12:   { name: tt('chapters/ch12.552'), spr: 'cowl12', hp: 3300, atk: 242, def: 35, spd: 40, xp: 552, gold: [132, 172], r: 7, ai: 'ranged', proj: 'star10', col: '#6a5a6e' },
    croot12:  { name: tt('chapters/ch12.553'), spr: 'croot12', hp: 4100, atk: 243, def: 44, spd: 74, xp: 550, gold: [132, 172], r: 7, ai: 'charge', col: '#7a5a42' },
    tent12:   { name: tt('chapters/ch12.554'), spr: 'tent12', scale: 3, crown: 1, hp: 112000, atk: 236, def: 58, spd: 32, xp: 42000, gold: [6400, 7000], r: 25, ai: 'tent12', boss: 1, col: '#e0703a', drops: ['p10_shoes', 'p10_album'] },
    cool12:   { name: tt('chapters/ch12.555'), spr: 'cool12', scale: 3, crown: 1, hp: 128000, atk: 244, def: 61, spd: 31, xp: 46000, gold: [6800, 7500], r: 26, ai: 'cool12', boss: 1, col: '#4a86c8', drops: ['p10_lens', 'toy_cam10'] },
    smoke12:  { name: tt('chapters/ch12.556'), spr: 'smoke12', scale: 3, crown: 1, hp: 142000, atk: 252, def: 64, spd: 36, xp: 50000, gold: [7200, 7900], r: 25, ai: 'smoke12', boss: 1, col: '#b4aebc', drops: ['p10_band', 'p10_glove'] },
    rust12:   { name: tt('chapters/ch12.557'), spr: 'rust12', scale: 3, crown: 1, hp: 172000, atk: 262, def: 68, spd: 36, xp: 58000, gold: [0, 0], r: 25, ai: 'rust12', boss: 1, col: '#c8783a', drops: ['p10_stick', 'p10_sweat', 'b_team10'] },
  },
  ai: {
    // 텐트: 번호 폴대(순서대로 밟기 → 굳음, 틀리면 폭삭) · 팩 던지기 · 당김줄 사방 · 돌진 · 쿵쿵 · 호출
    tent12(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5; e.stT -= dt; if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.4; e.cyc = -1; }
      if (e.st === 'stiff') { e.hopY = 0; if (e.stT <= 0) calm11(e, enr); return; }
      if (e.st === 'poles') { roam9(e, sp * 0.45, dt); e.shT = (e.shT || 0) - dt; if (enr && e.shT <= 0) { e.shT = 1.5; const a = aim10(e); for (let i = -1; i < 2; i++) shot11(e, a + i * 0.3, 88, PEG12, 4); } return; }
      if (e.st === 'flop') { o9LeapMove(e, 78); if (e.stT <= 0) { e.hopY = 0; e.st = 'flat'; e.stT = 1; } return; }
      if (e.st === 'flat') { if (e.stT <= 0) calm11(e, enr); return; }
      if (e.st === 'roam') { roam9(e, sp, dt); if (e.stT > 0) return; const pat = next11(e, ['poles', 'pegs', 'ropes', 'dash', 'poles', 'hop', 'pegs', 'call']);
        if (pat === 'poles') polesPat(e, enr);
        if (pat === 'pegs') { e.n = enr ? 4 : 3; e.stT = 0.35; bubble(e, tt('chapters/ch12.558'), 1.2); }
        if (pat === 'ropes') { e.n = enr ? 3 : 2; e.stT = 0; bubble(e, tt('chapters/ch12.559'), 1.2); }
        if (pat === 'dash') { e.st = 'tele'; e.n = enr ? 4 : 3; e.stT = 0.62; aimDash(e, 290, e.r * 1.3, tt('chapters/ch12.560')); }
        if (pat === 'hop') { e.n = enr ? 4 : 3; o9Leap(e, 60, enr ? 0.75 : 0.95); bubble(e, tt('chapters/ch12.561'), 1); }
        if (pat === 'call') o9Call(e, 'cpeg12', 'crope12', enr ? 5 : 4, tt('chapters/ch12.562')); return; }
      if (e.st === 'pegs' && e.stT <= 0 && e.n-- > 0) { const a = aim10(e), n = enr ? 9 : 7; for (let i = 0; i < n; i++) shot11(e, a + (i - (n - 1) / 2) * 0.19 + (e.n % 2 ? 0.09 : 0), 118, PEG12, 4); sfx('swing'); e.stT = 0.48; return; }
      if (e.st === 'ropes' && e.stT <= 0 && e.n-- > 0) { const a = aim10(e), n = enr ? 7 : 6; for (let i = 0; i < n; i++) beam10(e, a + i / n * 6.2832 + (e.n % 2 ? 0.45 : 0), 300, 20, 0.9, 1.4); e.stT = 1.05; return; }
      if (e.st === 'hop') { o9LeapMove(e, 70); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 60, 1.7, '#e0703a'); if (--e.n > 0) { o9Leap(e, 60, 0.66); return; } } else return; }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.85; } return; }
      if (e.st === 'dash') { if (dashStep(e, 350, dt) || e.stT <= 0) { G.shake = 4; if (--e.n > 0) { e.st = 'tele'; e.stT = 0.4; aimDash(e, 290, e.r * 1.3); } else calm11(e, enr); } return; }
      if (e.stT <= 0) calm11(e, enr);
    },
    // 아이스박스: 물살(징검돌 위로) · 뚜껑 열기(빨려 들어감) · 얼음 비 · 미끄러져 돌진 · 쿵 · 호출
    cool12(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5, P = G.P; e.stT -= dt; if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.4; e.cyc = -1; }
      if (e.st === 'bite') { if (e.stT <= 0) calm11(e, enr); return; }
      if (e.st === 'roam') { roam9(e, sp, dt); if (e.stT > 0) return; const pat = next11(e, ['flow', 'ice', 'bite', 'slide', 'flow', 'drop', 'bite', 'call']);
        if (pat === 'flow') flowPat(e, enr); if (pat === 'bite') bitePat(e, enr);
        if (pat === 'ice') { e.n = enr ? 5 : 4; e.stT = 0; bubble(e, tt('chapters/ch12.563'), 1.3); }
        if (pat === 'slide') { e.st = 'tele'; e.n = enr ? 4 : 3; e.stT = 0.62; aimDash(e, 300, e.r * 1.3, tt('chapters/ch12.564')); }
        if (pat === 'drop') { e.n = enr ? 4 : 3; o9Leap(e, 62, enr ? 0.75 : 0.95); bubble(e, tt('chapters/ch12.565'), 1); }
        if (pat === 'call') o9Call(e, 'cbait12', 'cduck12', enr ? 5 : 4, tt('chapters/ch12.566')); return; }
      if (e.st === 'flow') { roam9(e, sp * 0.5, dt); if (e.stT <= 0) calm11(e, enr); return; }
      if (e.st === 'ice' && e.stT <= 0 && e.n-- > 0) { const M = [o9In(P.x, P.y)]; for (let i = 0; i < 6; i++) M.push(o9In(P.x + rand(-125, 125), P.y + rand(-90, 90))); boom10(e, M, 25, 0.95, 1.4, '#a8dcf8'); if (e.n % 2) { const a = aim10(e); for (let i = -2; i < 3; i++) shot11(e, a + i * 0.24, 112, ICE12, 5); } e.stT = enr ? 0.58 : 0.74; return; }
      if (e.st === 'drop') { o9LeapMove(e, 76); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 62, 1.75, '#4a86c8'); if (--e.n > 0) { o9Leap(e, 62, 0.68); return; } } else return; }
      if (e.st === 'tele') { if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.85; } return; }
      if (e.st === 'dash') { if (dashStep(e, 360, dt) || e.stT <= 0) { G.shake = 4; for (let i = 0; i < (enr ? 9 : 6); i++) shot11(e, i / (enr ? 9 : 6) * 6.2832, 92, ICE12, 5); if (--e.n > 0) { e.st = 'tele'; e.stT = 0.4; aimDash(e, 300, e.r * 1.3); } else calm11(e, enr); } return; }
      if (e.stT <= 0) calm11(e, enr);
    },
    // 연기: 불꽃 반대쪽(절반이 연기) · 따라오는 구름 · 발밑 연기 연달아 · 불티 비 · 콜록(고리) · 호출
    smoke12(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5, P = G.P; e.stT -= dt; if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.4; e.cyc = -1; }
      if (e.st === 'roam') { roam9(e, sp, dt); if (e.stT > 0) return; const pat = next11(e, ['lean', 'chase', 'ember', 'clouds', 'lean', 'cough', 'chase', 'call']);
        if (pat === 'lean') { e.n = enr ? 2 : 1; leanPat(e, enr); }
        if (pat === 'chase') { e.n = enr ? 8 : 6; e.stT = 0; bubble(e, tt('chapters/ch12.567'), 1.3); }
        if (pat === 'ember') { e.n = enr ? 4 : 3; e.stT = 0; bubble(e, tt('chapters/ch12.568'), 1.2); }
        if (pat === 'clouds') { e.stT = 0.9; const n = enr ? 4 : 3; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rand(0, 1), q = o9In(e.x + Math.cos(a) * 48, e.y + Math.sin(a) * 34); cloud12(e, q.x, q.y, 7); } bubble(e, tt('chapters/ch12.569'), 1.1); sfx('gohome'); }
        if (pat === 'cough') { e.n = enr ? 4 : 3; e.stT = 0.3; bubble(e, tt('chapters/ch12.570'), 1.3); }
        if (pat === 'call') o9Call(e, 'cember12', 'cmarsh12', enr ? 5 : 4, tt('chapters/ch12.571')); return; }
      if (e.st === 'lean') { roam9(e, sp * 0.5, dt); if (e.stT <= 0) { if (--e.n > 0) leanPat(e, enr); else calm11(e, enr); } return; }
      if (e.st === 'chase' && e.stT <= 0 && e.n-- > 0) { boom10(e, [o9In(P.x, P.y)], 32, 0.8, 1.45, '#b8b0be'); e.stT = enr ? 0.36 : 0.46; return; }
      if (e.st === 'ember' && e.stT <= 0 && e.n-- > 0) { const M = [o9In(P.x, P.y)]; for (let i = 0; i < (enr ? 9 : 7); i++) M.push(o9In(P.x + rand(-135, 135), P.y + rand(-100, 100))); boom10(e, M, 23, 0.95, 1.4, '#ff9a4a'); e.stT = enr ? 0.66 : 0.82; return; }
      if (e.st === 'cough' && e.stT <= 0 && e.n-- > 0) { const n = enr ? 18 : 14, o = rand(0, 1); for (let i = 0; i < n; i++) shot11(e, i / n * 6.2832 + o, 90, SMK12, 5); sfx('gohome'); e.hopY = 0; e.stT = 0.6; return; }
      if (e.stT <= 0) calm11(e, enr);
    },
    // 부스럭: 불빛 밖에서는 눈만 보임 · 노래가 끊기면 뒤에 · 낙엽 소용돌이 · 같이 앉아요(내려찍기) · 붙잡기(줄) · 랜턴 깜빡 · 호출
    rust12(e, dt, sp) {
      const enr = e.hp < e.maxHp * 0.5, P = G.P, W = G.world; e.stT -= dt; if (e.st === 'idle') { e.st = 'roam'; e.stT = 1.6; e.cyc = -1; }
      if (!e.eye12) { e.eye12 = 1; G.fx.push({ k: 'eye12', x: e.x, y: e.y, t: 0, dur: 1e9, fd(f) { if (e.dead) return; const g = e.ghost == null ? 1 : e.ghost; if (g > 0.7) return; const y = e.y - e.h * 0.52 - (e.hopY || 0); for (const d of [-1, 1]) { fr(e.x + d * 8 - 2, y - 3, 5, 7, '#2b1b24'); fr(e.x + d * 8 - 1, y - 2, 3, 5, '#ffe9a0'); } for (let i = 0; i < 6; i++) fr(e.x - 20 + i * 8 + Math.sin(f.t * 15 + i) * 2, e.y - 2 - Math.abs(Math.sin(f.t * 9 + i)) * 6, 3, 2, i % 2 ? '#c8783a' : '#8a5434'); }, onTick(f) { if (e.dead) { f.dur = f.t; W.hush = 0; } } }); }
      const on = !W.lit || W.lit(e.x, e.y); if (e.st !== 'gone') e.ghost = on ? 1 : 0.16; e.hid12 = !on || e.st === 'gone';
      if (e.st === 'gone') return;
      if (e.st === 'boo') { if (e.stT <= 0) { o9Slam(e, 56, 2, '#c8783a'); W.hush = 0; if (enr && !e.again) { e.again = 1; behindPat(e, enr); } else { e.again = 0; calm11(e, enr); } } return; }
      if (e.st === 'roam') { roam9(e, sp, dt); if (e.stT > 0) return; const pat = next11(e, ['behind', 'leaves', 'sit', 'flick', 'behind', 'grab', 'sit', 'call']);
        if (pat === 'behind') behindPat(e, enr);
        if (pat === 'leaves') { e.stT = 2.6; e.sw = 0.3; e.an = aim10(e); bubble(e, tt('chapters/ch12.572'), 1.3); }
        if (pat === 'sit') { e.n = enr ? 5 : 4; o9Leap(e, 60, enr ? 0.72 : 0.92); bubble(e, tt('chapters/ch12.573'), 1.1); }
        if (pat === 'flick') { e.n = enr ? 4 : 3; e.stT = 0.4; if (W.lanR) { W.flick = 3.6; word(P.x, P.y - 46, tt('chapters/ch12.574'), '#ffd84a', 1.9); sfx('warn'); } else bubble(e, tt('chapters/ch12.575'), 1.2); }
        if (pat === 'grab') { e.n = enr ? 5 : 4; e.stT = 0; bubble(e, tt('chapters/ch12.576'), 1.3); }
        if (pat === 'call') o9Call(e, 'cleaf12', 'croot12', enr ? 5 : 4, tt('chapters/ch12.577')); return; }
      if (e.st === 'leaves') { e.sw -= dt; e.an += dt * (enr ? 2.3 : 1.9); if (e.sw <= 0) { e.sw = 0.15; for (let i = 0; i < (enr ? 4 : 3); i++) shot11(e, e.an + i * 6.2832 / (enr ? 4 : 3), 96, LEAF12, 4); } if (e.stT <= 0) calm11(e, enr); return; }
      if (e.st === 'sit') { o9LeapMove(e, 74); if (e.stT <= 0) { e.hopY = 0; o9Slam(e, 60, 1.75, '#c8783a'); if (--e.n > 0) { o9Leap(e, 60, enr ? 0.56 : 0.66); return; } } else return; }
      if (e.st === 'flick' && e.stT <= 0 && e.n-- > 0) { const M = [o9In(P.x, P.y)]; for (let i = 0; i < 6; i++) M.push(o9In(P.x + rand(-110, 110), P.y + rand(-80, 80))); boom10(e, M, 25, 1, 1.4, '#d88a3a'); e.stT = 0.85; return; }
      if (e.st === 'grab' && e.stT <= 0 && e.n-- > 0) { const a = aim10(e); for (const d of enr ? [-0.34, 0, 0.34] : [-0.18, 0.18]) beam10(e, a + d, 320, 22, 0.72, 1.45); e.stT = 0.6; return; }
      if (e.stT <= 0) calm11(e, enr);
    }
  },
  themes: {
    pitch12: { bg: '#8a8450', bare: 1, hedge: ['#4a9a62', '#6cbc80', '#2f6a48'], tint: [255, 236, 190, 0.05], glow: 0.06, ground: groundPitch12, decor: decorPitch12, drawOver: overCamp },
    brook12: { bg: '#7a7448', bare: 1, hedge: ['#4a9a62', '#6cbc80', '#2f6a48'], tint: [255, 140, 90, 0.16], glow: 0.14, ground: groundBrook12, decor: decorBrook12, drawOver: overCamp },
    fire12: { bg: '#2c3830', bare: 1, dark: 1, hedge: ['#2c5a4a', '#3a6e58', '#24483e'], tint: [40, 50, 110, 0.1], glow: 0.3, ground: groundFire12, decor: decorFire12, drawOver: overCamp },
    wood12: { bg: '#1e2820', bare: 1, dark: 1, winding: 1, hedge: ['#2c5a4a', '#3a6e58', '#24483e'], tint: [30, 40, 90, 0.12], glow: 0.2, ground: groundWood12, decor: decorWood12, drawOver: overCamp },
  },
  hair: { k: 'dawnb', name: tt('chapters/ch12.578'), H: '#33407a', h: '#8ea0dc', need: 'ch12', cond: tt('chapters/ch12.579') },
  ach: [
    { id: 'cp12w', t: tt('chapters/ch12.580'), d: tt('chapters/ch12.581'), tier: 2, v: pd => pd.ch12 && (pd.ch12.cleared || (pd.ch12.seen || {})[CH_Z0[12] + 2]) ? 1 : 0, g: 1 },
    { id: 'cp12p', t: tt('chapters/ch12.582'), d: tt('chapters/ch12.583'), tier: 3, v: pd => ((pd.ch12 || {}).peb || []).length, g: 40 },
    { id: 'cp12c', t: tt('chapters/ch12.584'), d: tt('chapters/ch12.585'), tier: 4, v: pd => (pd.ch12 && pd.ch12.cleared) || 0, g: 1 },
    { id: 'cp12x5', t: tt('chapters/ch12.586'), d: tt('chapters/ch12.587'), tier: 4, v: pd => (pd.ch12 && pd.ch12.cleared) || 0, g: 5 },
  ],
  cut: { scenes: ['cgate12', 'cpitch12', 'cbrook12', 'cfire12', 'cwood12', 'cspot12'], draw: (SW, SH, mid, gy, T, mode) => drawCamp12Scene(SW, SH, mid, gy, T, mode, A_()), actors: drawCampActors },
  story: {
    prologue: [tt('chapters/ch12.32'), CH12_PROLOGUE],
    stages: { 0: [tt('chapters/ch12.588'), CH12_PITCH], 1: [tt('chapters/ch12.589'), CH12_BROOK], 2: [tt('chapters/ch12.590'), CH12_FIRE], 3: [tt('chapters/ch12.591'), CH12_WOOD] },
    mid: { 0: [[tt('chapters/ch12.592'), CH12_ONE, 'one'], [tt('chapters/ch12.593'), CH12_TENT3, 'win0']], 1: [[tt('chapters/ch12.594'), CH12_BLOT, 'blot'], [tt('chapters/ch12.595'), CH12_COOL3, 'win1']], 2: [[tt('chapters/ch12.596'), CH12_HERE, 'here'], [tt('chapters/ch12.597'), CH12_SMOKE3, 'win2']], 3: [[tt('chapters/ch12.598'), CH12_SHOE, 'shoe'], [tt('chapters/ch12.599'), CH12_RUST3, 'win3']] },
    ending: [tt('chapters/ch12.600'), CH12_ENDING]
  },
  end: { stats: lv => tt('chapters/ch12.601', { lv }), again: tt('chapters/ch12.602') }
});
