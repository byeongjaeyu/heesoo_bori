// ===================== 오빠 기강잡기 — 규칙 (12/29 사용자 「길드 랭킹전 같은 느낌으로 · 월드 보스는 기강잡기로 바꾸자」) =====================
// 샌드백 인형 옷을 입은 오뚝이 오빠를 60초 동안 때린 점수를 길드원끼리 합산(한 사람이 하루에 가장 높은 점수 하나) → 길드 순위 1·2·3등은 다음 주 내내 버프.
// 숫자는 core/rules.js RULES.sand (서버와 같이 씀). 진행·화면은 net/sand.js, 그림은 draw/sandart.js.
// 세이브 pd.sb = 이번 주 버프 사본(서버 hb_guild_info 가 줌) · pd.sand = 내 기록(급수·최고 피해) 사본
import { RULES } from './rules.js';
import { G } from './state.js';
import { tt } from '../sys/i18n.js';

export const SAND = RULES.sand;
/** 1·2·3등 길드 버프: atk 공격력·최대 HP, gold 골드·경험치 */
export const SAND_BUFF = [{ atk: 0.05, gold: 0.1 }, { atk: 0.03, gold: 0.07 }, { atk: 0.02, gold: 0.05 }];
/** 한 판: 초 · 말대꾸(그동안 두 배) 길이 · 보리가 막는 길이 · 사이 쉬는 시간[짧게, 길게] · 쓰다듬는 데 걸리는 시간 · 콤보 한 번마다 +%·최대 · 콤보가 끊기는 시간 */
export const SBAG = { time: 60, talk: 2.6, mul: 2, block: 3, gap: [3.6, 5.2], pet: 0.4, per: 0.005, max: 0.5, keep: 1.6 };
/** 태도 막대(세기와 상관없이 얼마나 잘 몰아붙이는지): 때리는 동안 1초마다 hit, 말대꾸할 때 때리면 talk, 보리를 쓰다듬으면 pet. 태도가 바뀔 때마다 피해 +mood */
export const SGA = { hit: 0.8, talk: 2.2, pet: 3, mood: 0.1 };
/** 태도가 바뀌는 막대 값 — 자동으로도 설거지까지, 쓰다듬고 몰아치면 끝까지 (시뮬레이션) */
export const SAND_MOOD = [9, 23, 40, 68];

export const sandFrom = () => Date.parse(SAND.from + 'T00:00:00+09:00');
/** 문을 열었는지 (그 전까지는 월드 보스) */
export const sandOn = (now = Date.now()) => now >= sandFrom();
/** 이번 주 월요일 (한국, 서버 hb_guild_wk 와 같은 값) */
export function sandWk(now = Date.now()) { const d = new Date(now + 9 * 3600000); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }
export const sandScore = d => Math.floor(SAND.sc * Math.pow(Math.max(0, Number(d) || 0), SAND.pow));
/** 한 판 피해 → 급수 번호 (0 = 19급 … 18 = 1급, 19 = 초단 … 27 = 9단, 아직 없으면 -1) */
export const sandGr = d => SAND.grade.filter(n => d >= n).length - 1;
export const sandGrName = i => i < 0 ? tt('core/sand.1') : i < SAND.kyu ? tt('core/sand.2', { v1: SAND.kyu - i }) : i === SAND.kyu ? tt('core/sand.3') : tt('core/sand.4', { v1: i - SAND.kyu + 1 });
/** 다음 급수까지 찬 정도 0~1 (점수처럼 눌러서 셈 — 피해 그대로면 막대가 늘 비어 보임). 다 올랐으면 1 */
export function sandStep(d) { const i = sandGr(d); if (i >= SAND.grade.length - 1) return 1; if (i < 0) return 0; const a = Math.log(SAND.grade[i]), b = Math.log(SAND.grade[i + 1]); return Math.max(0, Math.min(1, (Math.log(Math.max(1, d)) - a) / (b - a))); }
/** 지금 붙는 버프 (없으면 null). 기강잡기 안에서는 안 붙음 — 이긴 길드가 계속 유리해지지 않게 */
export function sandBuff(pd, now = Date.now()) { const s = pd && pd.sb; return s && s.w === sandWk(now) && !(G.raid && G.raid.sand) ? SAND_BUFF[s.r - 1] || null : null; }
