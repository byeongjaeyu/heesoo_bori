// ===================== 화면 바탕: DOM 찾기 $ · 캔버스(cv·ctx) · 숫자 쉼표 =====================
// ===================== ENGINE =====================

export const $ = s => document.querySelector(s);
// ---------- 숫자 쉼표 (화면에 보이는 숫자는 전부 1,234 처럼) ----------
export const numF = (/** @type {any} */ n) => { const v = Number(n); return Number.isFinite(v) ? v.toLocaleString('ko-KR') : String(n); };
/** 글 속 4자리 이상 숫자에 쉼표. 글자 바로 뒤(닉네임 속 숫자)·날짜(-, :, /, 년)·소수점·장비 키(#)는 건드리지 않음 */
const NUM_RE = /(?<![\p{L}\d.,:\-#/_])(\d{4,})(?![\d\-:/년.,]\d|[\d년])/gu;
export const fmtNumText = (/** @type {string} */ s) => String(s).replace(NUM_RE, d => Number(d).toLocaleString('ko-KR'));
/** 화면 글(텍스트 노드)에 쉼표를 자동으로 — data-raw 안(옮기기 코드·채팅)·입력칸은 제외 */
function numFmtNode(/** @type {Node} */ n) {
  if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest('[data-raw],script,style,textarea')) return; const v = n.nodeValue || '', w = fmtNumText(v); if (w !== v) n.nodeValue = w; }
  else if (n.nodeType === 1) { const tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; while ((t = tw.nextNode())) numFmtNode(t); }
}
export function numFmtBoot() {
  numFmtNode(document.body);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') numFmtNode(m.target); else m.addedNodes.forEach(numFmtNode); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}
export const cv = $('#cv'), ctx = cv.getContext('2d');
export let DPR = 1, S = 4, VW = 200, VH = 200, CW = 0, CH = 0;
/** 화면 크기가 바뀔 때마다 부름. 유튜브·인스타 같은 앱 안 브라우저는 창이 올라오거나 주소줄이 들락날락하면서 높이가 1초에 수십 번 바뀜
 *  → 예전엔 그때마다 도화지를 새로 깔고 화면을 다시 짜서 심하게 깜빡였음(12/26). 넓이가 바뀌거나 더 길어질 때만 바로 맞추고, 짧아진 건 가만히 있을 때까지 기다림(그동안은 아래만 조금 가려짐). */
let RSZ_T = 0, RSZ_LOG = /** @type {number[]} */ ([]);
export function resize() {
  clearTimeout(RSZ_T); const w = window.innerWidth, h = window.innerHeight, now = Date.now();
  if (w !== CW || h > CH) { fitCanvas(); return; }
  if (h === CH) return;
  RSZ_LOG = RSZ_LOG.filter(t => now - t < 2000); RSZ_LOG.push(now); RSZ_T = setTimeout(fitCanvas, RSZ_LOG.length > 3 ? 1000 : 180);
}
function fitCanvas() {
  const d = Math.min(window.devicePixelRatio || 1, 3); if (d === DPR && window.innerWidth === CW && window.innerHeight === CH) return;
  DPR = d; CW = window.innerWidth; CH = window.innerHeight;
  cv.width = Math.round(CW * DPR); cv.height = Math.round(CH * DPR);
  cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
  S = Math.max(2, Math.round(Math.min(cv.width, cv.height) / 170));
  VW = cv.width / S; VH = cv.height / S;
  ctx.imageSmoothingEnabled = false;
  document.documentElement.style.setProperty('--vh', CH + 'px'); dispatchEvent(new Event('hb-fit')); // 로비(#title)도 같은 높이로 (style.css), 자리 다시 잡기는 ui/lobby.js titleLayout
}
/** 잠깐 다른 배율로 그리기 (메뉴 속 스킬 연습장 play/trdemo.js) — viewZoom(k) 로 바꾸고 다 그린 뒤 viewZoom(0) 으로 꼭 되돌릴 것 */
let VIEW0 = /** @type {number[] | null} */ (null);
export function viewZoom(k) { if (VIEW0) { [S, VW, VH] = VIEW0; VIEW0 = null; } if (k) { VIEW0 = [S, VW, VH]; S = Math.max(2, Math.floor(S * k)); VW = cv.width / S; VH = cv.height / S; } }
