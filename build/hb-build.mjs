// 희수와 보리 빌드: src/*.js|ts 를 순서대로 이어 붙인 "전역 스크립트" + CSS + 서브셋 폰트를 HTML 한 파일에 인라인.
// (build.py 를 대체. 파일 간 전역 이름 공유 구조를 그대로 유지하려고 Rollup 모듈 번들링을 쓰지 않는다)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { transformWithEsbuild } from 'vite';
import subsetFont from 'subset-font';
import { loadTexts } from './i18n.mjs';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'src');

/** 이어 붙이는 순서 (앞 파일의 전역을 뒤 파일이 씀). 확장자 없이, .ts 가 있으면 .ts 우선 */
export const ORDER = [
  'sys/i18n', 'draw/sprites', 'draw/sprites2',
  'sys/dom', 'core/util', 'core/rules', 'core/events', 'draw/sprite', 'sys/music', 'sys/audio', 'sys/input',
  'draw/monart', 'draw/boss1', 'draw/boss2', 'draw/boss3', 'draw/mob1', 'draw/mob2', 'draw/mob3', 'draw/mob4', 'draw/mob5', 'draw/mob6', 'draw/sandart', 'draw/hee2', 'draw/costume', 'draw/coswear', 'draw/coswear2', 'draw/coswear3', 'draw/doll', 'draw/neon', 'draw/cartoon', 'draw/seon', 'draw/folk', 'draw/scenery', 'core/data', 'core/costume', 'core/chapter', 'play/chapter-flow',
  'chapters/ch1', 'chapters/ch2', 'chapters/ch3', 'chapters/ch4', 'chapters/ch5', 'chapters/ch6', 'chapters/ch7', 'chapters/ch8', 'chapters/ch9', 'chapters/ch10', 'chapters/ch11', 'chapters/ch12', 'chapters/dg1', 'chapters/dg2', 'chapters/dg3', 'chapters/dg4', 'chapters/dg5', 'chapters/dg6', 'chapters/dg7', 'chapters/dg8', 'chapters/dg9', 'chapters/dg10', 'chapters/sets', 'core/walk', 'chapters/walk9',
  'draw/deco', 'draw/world', 'draw/park', 'draw/town', 'draw/coast', 'draw/jeju', 'draw/camp', 'draw/arena', 'core/refine', 'features/refine',
  'core/state', 'core/boost', 'core/save', 'core/card', 'core/guild', 'core/sand', 'core/friend', 'core/souv', 'core/items', 'play/player', 'play/trait', 'play/skills', 'play/jobskill', 'play/jobform', 'play/third', 'play/borimode', 'play/bori', 'core/loop', 'core/hunt', 'core/loot', 'core/hard', 'core/novice', 'core/diff', 'play/enemies', 'play/drops', 'core/enhance', 'play/food', 'core/progress', 'core/coupon', 'play/zone', 'play/fx', 'play/trdemo',
  'core/job', 'core/trait', 'core/bori', 'core/duel', 'core/detail', 'features/job', 'features/trait', 'draw/render', 'draw/monmove', 'draw/jobfx', 'draw/ch9fx', 'draw/ch10fx', 'draw/cutprop', 'draw/ch11fx', 'draw/ch11play', 'draw/ch12fx', 'draw/ch12play', 'draw/guildart', 'draw/friendart',
  'ui/common', 'ui/dialog', 'ui/hud', 'ui/menu', 'features/jelly', 'ui/lobby', 'ui/lobbyact', 'features/forge', 'features/smith',
  'play/duel', 'net/pvp', 'play/inf', 'play/rage', 'play/auto', 'net/rank', 'net/cloud', 'net/account', 'net/trade', 'net/auction', 'net/xchg',
  'features/daily', 'features/guide', 'features/steps', 'features/share', 'net/raid', 'net/sand', 'net/buddy', 'features/achv', 'features/idle', 'features/pack', 'features/pay', 'features/coupon', 'features/card', 'features/loot', 'ui/itemcard', 'ui/gotshow', 'features/goal', 'features/notes', 'features/teaser', 'features/momq', 'features/dadq',
  'play/tower', 'play/lift', 'play/dbult', 'play/hardboss', 'play/dboss', 'play/hard', 'play/walk', 'play/tale', 'net/plaza', 'ui/townmap', 'ui/hunt', 'ui/herocard', 'net/party', 'net/board', 'net/guild', 'net/friend', 'story/story', 'story/playscene', 'story/playcamp', 'story/replay', 'minigame/ep2core', 'minigame/ep2stages', 'minigame/ep2easy', 'minigame/ep2story', 'main'];

export const BASE_URL = 'https://heesoo.online/';
export const EDITIONS = {
  main: {
    forceEasy: false, out: 'index.html', title: '희수와 보리의 대모험 · 무료 도트 RPG 웹게임',
    desc: '강아지 보리와 함께하는 무료 도트 액션 RPG 웹게임. 설치 없이 브라우저에서 바로! 놀이공원 대탈출부터 바다낚시터·야구장·결혼식·유럽 신혼여행·신혼집·명절을 지나 다시 에버랜드, 제주도와 겨울 캠핑장까지 12장 스토리, 자동사냥·강화·PvP·월드 보스.',
    url: BASE_URL, img: BASE_URL + 'og.png',
    noscript: '<h1>희수와 보리의 대모험</h1><p>아내 희수와 강아지 보리가 주인공인 무료 도트 액션 RPG 웹게임이에요. 휴대폰·PC 브라우저에서 설치 없이 바로 할 수 있어요.</p><ul><li>1장 놀이공원 대탈출 · 2장 바다낚시터 대소동 · 3장 야구장 직관 대소동 · 4장 결혼 대작전 · 5장 신혼여행 전날 밤의 꿈 · 6장 신혼여행 대작전(런던·파리·피렌체·로마) · 7장 신혼집 대소동(마트·대청소·부엌·낚시 대회) · 8장 명절 대작전(귀성길·전 부치기·친정·윷놀이) · 9장 보리의 비밀 외출(눈 온 아파트·애견 미용실·동물병원·뒷산 보물 창고) · 10장 에버랜드, 이번엔 셋이서(정문 광장·매직랜드·사파리·유러피언 어드벤처) · 11장 모자 열 개(제주도 렌터카 주차장·귤밭·돌담길·바람 언덕) · 12장 마흔한 번 옮긴 의자(캠핑장 텐트 자리·계곡·모닥불·숲길)</li><li>자동사냥·방치 보상·장비 강화와 한계 돌파·재련·전직</li><li>PvP 아레나·랭킹·월드 보스·보스 타워·온라인 광장·경매장</li></ul><p>게임을 하려면 자바스크립트를 켜 주세요. <a href="' + BASE_URL + 'landing/">게임 소개 보기</a></p>'
  },
  onetouch: {
    forceEasy: true, out: 'onetouch/index.html', title: '보리 주세요 · 원터치 에디션',
    desc: '탭 한 번이면 끝! 강아지 보리가 사라진 뼈다구를 찾아 떠나는 원터치 미니게임. 큰 글씨로 누구나 쉽게, 설치 없이 브라우저에서 바로.',
    url: BASE_URL + 'onetouch/', img: BASE_URL + 'og_onetouch.png',
    noscript: '<h1>보리 주세요 · 원터치 에디션</h1><p>탭 한 번으로 즐기는 강아지 보리 미니게임이에요. 게임을 하려면 자바스크립트를 켜 주세요. <a href="' + BASE_URL + '">희수와 보리의 대모험 본편</a></p>'
  },
  v2: {
    forceEasy: false, v2: true, out: 'v2/index.html', title: '희수와 보리의 대모험 V2 · 16비트 리뉴얼',
    desc: '16비트 도트 그래픽·4방향 애니메이션·통일 초상화·목재 RPG HUD로 새롭게 단장한 희수와 보리의 대모험 V2! 기존 계정·세이브·랭킹·광장과 100% 연동.',
    url: BASE_URL + 'v2/', img: BASE_URL + 'og.png',
    noscript: '<h1>희수와 보리의 대모험 V2</h1><p>16비트 리뉴얼 버전이에요. 게임을 하려면 자바스크립트를 켜 주세요. <a href="' + BASE_URL + '">기존 버전으로 가기</a></p>'
  }
};
/** 검색 키워드(네이버는 아직 봄) */
const KEYWORDS = '희수와 보리의 대모험, 웹게임, 브라우저 게임, 무료 게임, 도트 게임, 픽셀 RPG, 모바일 웹게임, 방치형 RPG, 자동사냥, 강아지 게임, 커플 게임';

export function sourceFiles() {
  return ORDER.map(n => { const ts = path.join(SRC, n + '.ts'); return fs.existsSync(ts) ? ts : path.join(SRC, n + '.js'); });
}

/** 모듈 문법 걷어내기: 소스는 import/export 로 의존 관계를 적어 두지만(편집기·tsc 검사용), 배포본은 아직 ORDER 순서로 이어 붙인 전역 스크립트.
 *  (HTML 속 onclick="fn()"·e2e 가 전역 이름을 써서. 진짜 번들러로 바꾸려면 그것부터 정리) */
export function stripModule(code, f = '') {
  const out = code.replace(/^import\s*\{[^}]*\}\s*from\s*'[^']+';[ \t]*\n?/gm, '').replace(/^export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm, '');
  if (/^\s*(import|export)\b/m.test(out)) throw new Error('모듈 문법을 못 걷어냄: ' + f + ' — import 는 한 줄 `import { a, b } from \'./x.js\';`, export 는 선언 앞에만 쓸 것');
  return out;
}
/** 파일들을 이어 붙인 JS (TS 는 타입만 제거) */
export async function buildJs({ exclude = [] } = {}) {
  const parts = [];
  for (const f of sourceFiles().filter(f => !exclude.includes(path.basename(f).replace(/\.(js|ts)$/, '')))) {
    let code = fs.readFileSync(f, 'utf8');
    if (f.endsWith('.ts')) code = (await transformWithEsbuild(code, f, { loader: 'ts', target: 'es2022', format: undefined, sourcemap: false })).code.replace(/\n$/, '');
    parts.push(stripModule(code, f));
  }
  // 화면 문구(texts/<언어>/*.json)를 맨 앞에 — sys/i18n.js 의 tt() 가 씀. 폰트 서브셋도 이 글자를 보고 만듦
  return "'use strict';\nconst __TEXTS = " + JSON.stringify(loadTexts()) + ";\n" + parts.join('\n');
}

const EXTRA_CHARS = '♥♪★→↑▼▶✕×·…!?ㅋㅎㅠ%';
const CACHE = path.join(ROOT, 'node_modules', '.cache', 'hb-font');
async function subset(file, text) {
  const key = crypto.createHash('sha1').update(file + '\0' + text).digest('hex').slice(0, 16);
  const cp = path.join(CACHE, path.basename(file) + '.' + key + '.woff2');
  if (fs.existsSync(cp)) return fs.readFileSync(cp);
  const out = await subsetFont(fs.readFileSync(path.join(ROOT, 'fonts', file)), text, { targetFormat: 'woff2' });
  fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(cp, out); return out;
}
/** 게임에 실제로 쓰인 글자만 남긴 Galmuri 폰트 @font-face (V1 / 원터치 전용) */
export async function buildFontCss(text) {
  const set = new Set(text + EXTRA_CHARS); for (let c = 32; c < 127; c++) set.add(String.fromCharCode(c));
  const chars = [...set].filter(c => c.codePointAt(0) >= 32).sort().join('');
  const [reg, bold] = await Promise.all([subset('Galmuri11.ttf', chars), subset('Galmuri11-Bold.ttf', chars)]);
  const face = (b, w) => `@font-face{font-family:'HB';src:url(data:font/woff2;base64,${b.toString('base64')}) format('woff2');font-weight:${w};font-display:block}`;
  return { css: face(reg, 400) + '\n' + face(bold, 700), chars: chars.length, sizes: [reg.length, bold.length] };
}
/** V2 전용 라운드 RPG 폰트 @font-face (나눔스퀘어라운드 + 주아체 — 레거시 도트 폰트 완전 제거) */
export async function buildV2FontCss(text) {
  const set = new Set(text + EXTRA_CHARS); for (let c = 32; c < 127; c++) set.add(String.fromCharCode(c));
  const chars = [...set].filter(c => c.codePointAt(0) >= 32).sort().join('');
  const [reg, bold, title] = await Promise.all([
    subset('NanumSquareRoundB.ttf', chars),
    subset('NanumSquareRoundEB.ttf', chars),
    subset('Jua-Regular.ttf', chars)
  ]);
  const f = (nm, b, w) => `@font-face{font-family:'${nm}';src:url(data:font/woff2;base64,${b.toString('base64')}) format('woff2');font-weight:${w};font-display:swap}`;
  return {
    css: f('V2Game', reg, '400 600') + '\n' + f('V2Game', bold, '700 900') + '\n' + f('V2Title', title, '400 900'),
    chars: chars.length,
    sizes: [reg.length, bold.length, title.length]
  };
}

function ogTags(e) {
  const ld = { '@context': 'https://schema.org', '@type': 'VideoGame', name: e.title.split(' · ')[0], alternateName: e.title, description: e.desc, url: e.url, image: e.img,
    inLanguage: ['ko', 'en'], genre: ['액션 RPG', '방치형 RPG', '도트 게임'], gamePlatform: ['웹 브라우저', 'Android', 'iOS', 'PC'], applicationCategory: 'Game', operatingSystem: '웹 브라우저',
    playMode: ['SinglePlayer', 'MultiPlayer'], isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } };
  const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: '희수와 보리의 대모험', url: BASE_URL, inLanguage: 'ko' };
  return `<meta name="description" content="${e.desc}">\n<meta name="keywords" content="${KEYWORDS}">\n<meta name="robots" content="index,follow,max-image-preview:large">\n`
    + `<meta property="og:type" content="website">\n<meta property="og:site_name" content="희수와 보리의 대모험">\n<meta property="og:locale" content="ko_KR">\n<meta property="og:locale:alternate" content="en_US">\n`
    + `<meta property="og:title" content="${e.title}">\n<meta property="og:description" content="${e.desc}">\n<meta property="og:url" content="${e.url}">\n`
    + `<meta property="og:image" content="${e.img}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${e.title}">\n`
    + `<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${e.title}">\n<meta name="twitter:description" content="${e.desc}">\n<meta name="twitter:image" content="${e.img}">\n`
    + `<link rel="canonical" href="${e.url}">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon.png">\n<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n`
    + `<meta name="apple-mobile-web-app-title" content="희수와 보리">\n<meta name="application-name" content="희수와 보리">\n`
    + `<script type="application/ld+json">${JSON.stringify([ld, site])}</script>\n`;
}

/** HTML 글(texts·src·index.html) 속 onclick="이름(" 같은 인라인 핸들러가 부르는 이름 — 배포본에서 이것만 window 에 연결 */
export function inlineHandlerNames() {
  const files = [path.join(SRC, 'index.html'), ...ORDER.map(n => path.join(SRC, n + '.js')).filter(f => fs.existsSync(f))];
  for (const d of fs.readdirSync(path.join(ROOT, 'texts'))) for (const f of fs.readdirSync(path.join(ROOT, 'texts', d))) files.push(path.join(ROOT, 'texts', d, f));
  const names = new Set();
  for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bon[a-z]+=\\?["']\s*([A-Za-z_$][\w$]*)\s*\(/g)) names.add(m[1]);
  return [...names].sort();
}
/** 배포본: 전체를 함수 하나로 감싸서 콘솔에서 G·pd 같은 이름이 안 보이게 (11/30 「콘솔에서 G.pd.gold = 1e9」). 인라인 핸들러 이름만 window 에 */
export function wrapJs(js) {
  const body = js.replace(/^'use strict';\n/, '');
  return "'use strict';\n(() => {\n'use strict';\n" + body + '\nObject.assign(window, { ' + inlineHandlerNames().join(', ') + ' });\n})();';
}

const V2_HOOKS = [
  'drawPlayer', 'drawHeeAt', 'drawBoriAt', 'drawEnemy', 'drawDrop', 'drawFx', 'renderScreen', 'drawUlt', 'drawPark',
  'renderTitle', 'renderGame', 'doAttack', 'trySkill', 'tryJob', 'hurtPlayer', 'buildWorld', 'faceURL', 'iconURL', 'itemURL', 'boriPreviewURL',
  'dadSpr', 'momSpr', 'papaSpr', 'broSpr',
  'showHUD', 'setHudImages', 'updateHUD', 'showTitle', 'titleLayout',
  'fighterURL', 'pvpFaceURL', 'drawRival', 'drawDoor', 'raidBossURL', 'jobHtml', 'jobSet', 'renderMenu', 'aucRender',
  'playCut', 'endCut', 'drawActors', 'renderCut', 'dialog', 'nextLine', 'replayHtml',
  'audioInit', 'setSound', 'sfx', 'playBgm'
];

/** 에디션 하나의 완성 HTML. globals = 이름을 전역에 둔 판(개발 서버·e2e 용 dist-test) */
export async function renderEdition(name, { globals = false } = {}) {
  const e = EDITIONS[name]; if (!e) throw new Error('unknown edition ' + name);
  let js = await buildJs();
  let css = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
  let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  if (e.v2) {
    for (const fn of V2_HOOKS) {
      const reFn = new RegExp(`^function ${fn}\\(`, 'm');
      const reConst = new RegExp(`^const ${fn} =`, 'm');
      if (reFn.test(js)) js = js.replace(reFn, `function __orig_${fn}(`);
      else if (reConst.test(js)) js = js.replace(reConst, `const __orig_${fn} =`);
      else throw new Error(`v2 hook missing: ${fn}`);
    }
    const v2AudioJs = fs.readFileSync(path.join(ROOT, 'src-v2', 'v2-audio.js'), 'utf8');
    const v2DuckJs = fs.readFileSync(path.join(ROOT, 'src-v2', 'v2-duck.js'), 'utf8');
    const v2ActJs = fs.readFileSync(path.join(ROOT, 'src-v2', 'v2-action.js'), 'utf8');
    const v2UltJs = fs.readFileSync(path.join(ROOT, 'src-v2', 'v2-ult.js'), 'utf8');
    const v2Js = fs.readFileSync(path.join(ROOT, 'src-v2', 'v2-runtime.js'), 'utf8');
    // main.js 의 init() 직전에 v2-audio·v2-duck·v2-action·v2-ult·v2-runtime 을 주입하여 초기화 시점부터 V2가 활성화되게
    const initMarker = '\ninit();\n';
    if (!js.includes(initMarker)) throw new Error('v2: init() marker not found');
    js = js.replace(initMarker, () => '\n' + v2AudioJs + '\n' + v2DuckJs + '\n' + v2ActJs + '\n' + v2UltJs + '\n' + v2Js + '\ninit();\n');
    // V2 캔버스 텍스트(데미지·말풍선·구역명·컷신·공유카드) 및 CSS에서 레거시 도트 폰트(HB/Galmuri11) 완전 제거!
    js = js
      .replace(
        'const FONT = \'"HB", "Galmuri11", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif\';',
        'const FONT = \'"V2Game", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif\';'
      )
      .replace(/Galmuri11/g, 'V2Game')
      .replace(/px HB,\s*sans-serif/g, 'px "V2Game", sans-serif')
      .replace(/px HB'/g, 'px V2Game\'');
    css = css
      .replace(/font-family:"HB","Galmuri11",/g, 'font-family:"V2Game",')
      .replace(/Galmuri11/g, 'V2Game');
    css = css + '\n' + fs.readFileSync(path.join(ROOT, 'src-v2', 'v2.css'), 'utf8');
    html = html.replace('<body>', '<body class="v2">');
  }
  // 12/21 사용자 「v2 이동 링크는 삭제」(디시 공개 전): 메인판에 넣던 V2 소개 모달·이동 버튼(src-v2/v1-v2-promo.js·css)을 더는 넣지 않음.
  // src-v2 파일은 그대로 둠(V2 는 사용자가 직접 작업 중). 다시 넣으려면 여기서 main 에디션일 때 두 파일을 init() 앞·css 뒤에 붙이면 됨.
  const font = e.v2 ? await buildV2FontCss(js + css + html) : await buildFontCss(js + css + html);
  const jsG = js.replace("'use strict';\n", `'use strict';\nconst FORCE_EASY = ${e.forceEasy}, IS_V2 = ${!!e.v2};\n`), jsE = globals ? jsG : wrapJs(jsG);
  html = html.replace('/*@@FONT@@*/', () => font.css).replace('/*@@CSS@@*/', () => css).replace('/*@@JS@@*/', () => jsE);
  html = html.replace('<title>희수와 보리의 에버랜드 대탈출</title>', `<title>${e.title}</title>`);
  html = html.replace('<meta name="theme-color"', ogTags(e) + '<meta name="theme-color"');
  html = html.replace(/<body([^>]*)>/, (_, a) => `<body${a}>\n<noscript><div style="padding:24px;font:16px/1.6 sans-serif;color:#2b1b24;background:#fff6fb">${e.noscript}</div></noscript>`);
  return { html, font };
}

/** Vite 플러그인: web/*.html 요청/빌드 시 완성 HTML 로 바꿔치기 + src 바뀌면 새로고침 */
export function hbPlugin() {
  const editionOf = p => {
    const u = p.replace(/\\/g, '/');
    if (/(^|\/)proto(\/|$)/.test(u)) return null;
    if (u.includes('onetouch')) return 'onetouch';
    if (/(^|\/)v2(\/|$)/.test(u)) return 'v2';
    return 'main';
  };
  const KEEP = '<!--@@HB:%s@@-->';
  let pending = {};
  return {
    name: 'heesoo-bori',
    // pre: Vite 가 HTML 을 건드리기 전에 자리표시자만 남긴 껍데기를 넘기고
    transformIndexHtml: {
      order: 'pre',
      async handler(rawHtml, ctx) {
        const ed = editionOf(ctx.filename || ctx.path);
        if (!ed) return rawHtml;
        const { html } = await renderEdition(ed);
        const id = crypto.randomUUID(); pending[id] = { html, ed };
        return `<!DOCTYPE html><html><head><title>hb</title></head><body>${KEEP.replace('%s', id)}</body></html>`;
      }
    },
    // post: Vite 가 파일을 다 쓴 뒤 통째로 완성 HTML 로 교체 (인라인 CSS/JS 를 Vite 가 변형하지 않게)
    // + e2e 용으로 이름을 전역에 둔 판을 dist-test/ 에 (배포 안 됨 — tests/e2e 가 page.evaluate 로 G 등을 씀)
    async writeBundle(opts, bundle) {
      for (const f of Object.values(bundle)) {
        if (f.type !== 'asset' || !f.fileName.endsWith('.html')) continue;
        if (/(^|\/)proto(\/|$)/.test(f.fileName.replace(/\\/g, '/'))) continue;
        const m = String(f.source).match(/<!--@@HB:([\w-]+)@@-->/); if (!m || !pending[m[1]]) throw new Error('hb: 자리표시자 없음 ' + f.fileName);
        fs.writeFileSync(path.join(opts.dir, f.fileName), pending[m[1]].html);
        const t = path.join(ROOT, 'dist-test', f.fileName); fs.mkdirSync(path.dirname(t), { recursive: true });
        fs.writeFileSync(t, (await renderEdition(pending[m[1]].ed, { globals: true })).html);
      }
      pending = {};
    },
    configureServer(server) {
      server.watcher.add(path.join(SRC, '**')); server.watcher.add(path.join(ROOT, 'texts', '**')); server.watcher.add(path.join(ROOT, 'src-v2', '**'));
      server.watcher.on('change', f => { if (f.startsWith(SRC) || f.startsWith(path.join(ROOT, 'texts')) || f.startsWith(path.join(ROOT, 'src-v2'))) server.ws.send({ type: 'full-reload' }); });
      // dev: 껍데기 대신 완성 HTML 바로 응답
      server.middlewares.use(async (req, res, next) => {
        const u = (req.url || '/').split('?')[0];
        if (u !== '/' && u !== '/index.html' && u !== '/onetouch/' && u !== '/onetouch/index.html' && u !== '/v2/' && u !== '/v2/index.html') return next();
        try { const { html } = await renderEdition(editionOf(u), { globals: true }); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(html.replace('</body>', '<script type="module" src="/@vite/client"></script></body>')); }
        catch (err) { next(err); }
      });
    }
  };
}
