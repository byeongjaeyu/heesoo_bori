// ===================== 16비트 픽셀 아트 에셋 로더 (public/art/) =====================
// 비동기 로드 + 로드 완료 시 Canvas 스프라이트(drawSpr 호환) / DOM URL 제공.
// 로드 전이나 jsdom 테스트 환경에서는 기존 프로시저럴 도트로 자연스럽게 폴백.

import { mkCanvas } from './sprite.js';

const ART_CACHE = /** @type {Record<string, HTMLImageElement>} */ ({});
const ART_SPR = /** @type {Record<string, any>} */ ({});
const ART_DATA = /** @type {Record<string, string>} */ ({});

/** 보스 id(또는 스프라이트 이름) → public/art/bosses/<파일>.png */
export const ART_BOSS = {
  boss4: 'parade',
  evmaster: 'mascot',
  mascot: 'mascot',
  kingbream: 'kingbream',
  raincloud: 'raincloud',
  parrot: 'yesbird',
  gamelord: 'gamemon'
};

/** 초상화 키 → public/art/portraits/<파일>.png */
export const ART_PORTRAIT = {
  hee: 'hee',
  heePh: 'hee',
  heeMad: 'hee_mad',
  bori: 'bori',
  boriShy: 'bori_shy',
  hus: 'hus',
  kid: 'kid',
  mom: 'mom',
  papa: 'papa',
  dad: 'papa'
};

/** 캐릭터·직업 필드 스프라이트 → public/art/chars/<파일>.png */
export const ART_CHAR = {
  hee: 'hee',
  bori: 'bori',
  hus: 'hus',
  dev: 'job_dev',
  career: 'job_career',
  cheer: 'job_cheer',
  bride: 'job_bride',
  fish: 'job_fish'
};

/** 필드 일반 몬스터 16비트 스프라이트 → public/art/mons/<파일>.png */
export const ART_MON = {
  slime: 'slime',
  balloon: 'balloon',
  soldier: 'soldier',
  horse: 'horse',
  raccoon: 'raccoon',
  bear: 'bear',
  coaster: 'coaster',
  clown: 'clown'
};

/** 필드 환경 소품 16비트 스프라이트 → public/art/props/<파일>.png */
export const ART_PROP = {
  fountain: 'fountain',
  tree: 'tree',
  sakura: 'sakura',
  lamp: 'lamp',
  bench: 'bench',
  gate: 'gate'
};

/** 상대 경로('./art/...') 반환 — 루트·서브경로·dist-test(file://) 모두 동작 */
export const artPath = rel => './art/' + rel;

/** 이미지 프리로드 & 캐시 반환 */
export function artImg(rel) {
  if (ART_CACHE[rel]) return ART_CACHE[rel];
  if (typeof Image === 'undefined') return null;
  const img = new Image();
  img.decoding = 'async';
  img.src = artPath(rel);
  ART_CACHE[rel] = img;
  return img;
}

/** 로드 완료된 이미지인지 확인 */
export const artReady = rel => {
  const img = artImg(rel);
  return !!(img && img.complete && img.naturalWidth > 0);
};

/** 로드된 이미지를 drawSpr 호환 스프라이트 객체({ n, f, w, wf, W, H, R })로 변환 */
export function artSpr(rel, targetH) {
  const key = rel + '|' + targetH;
  if (ART_SPR[key]) return ART_SPR[key];
  if (!artReady(rel)) return null;
  const img = ART_CACHE[rel], c = mkCanvas(img.naturalWidth, img.naturalHeight), g = c.getContext('2d');
  if (!g) return null;
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0);
  const r = img.naturalHeight / targetH;
  const s = { n: c, f: null, w: null, wf: null, W: img.naturalWidth / r, H: targetH, R: r };
  ART_SPR[key] = s;
  return s;
}

/** DOM <img>용 URL (초상화·보스 카드·직업 카드) */
export function artURL(rel) {
  if (ART_DATA[rel]) return ART_DATA[rel];
  artImg(rel); // 프리로드 트리거
  return artPath(rel);
}

/** 주요 16비트 픽셀 에셋 선행 프리로드 */
export function artPreload() {
  if (typeof Image === 'undefined') return;
  for (const k of new Set(Object.values(ART_PORTRAIT))) artImg('portraits/' + k + '.png');
  for (const k of new Set(Object.values(ART_CHAR))) artImg('chars/' + k + '.png');
  for (const k of new Set(Object.values(ART_BOSS))) artImg('bosses/' + k + '.png');
  for (const k of new Set(Object.values(ART_MON))) artImg('mons/' + k + '.png');
  for (const k of new Set(Object.values(ART_PROP))) artImg('props/' + k + '.png');
}
