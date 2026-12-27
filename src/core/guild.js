// ===================== 길드 — 규칙 (12/27 사용자 「길드시스템만들어줘」) =====================
// 숫자는 core/rules.js RULES.guild (서버와 같이 씀). 세이브 pd.gd = 서버에서 받은 내 길드 {i 번호, n 이름, e 문장, c 색, l 레벨} — 화면·효과용 사본이고 진짜는 서버(net/guild.js guildSync 가 맞춤).
import { RULES } from './rules.js';

export const GUILD = RULES.guild, GUILD_MAX = GUILD.xp.length + 1;
/** 레벨마다 길드원 모두 공격력·최대 HP·골드·경험치 */
export const GUILD_PER = 0.01;
export const guildLv = xp => 1 + GUILD.xp.filter(n => xp >= n).length;
/** 지금 레벨에서 다음 레벨까지 [모은 것, 필요한 것] (다 컸으면 null) */
export function guildStep(xp) { const l = guildLv(xp); if (l >= GUILD_MAX) return null; const a = l > 1 ? GUILD.xp[l - 2] : 0; return [xp - a, GUILD.xp[l - 1] - a]; }
/** 문장 그림 (ICONS 이름) · 색 — 순서를 바꾸면 있던 길드 문장이 바뀜. 가짓수는 RULES.guild.embs·cols */
export const GEMB = ['paw', 'heart', 'rod', 'swords', 'cake', 'house', 'bolt', 'trophy', 'pumpkin', 'fire', 'rose', 'popcorn'];
export const GCOL = ['#ff6fa8', '#e0404c', '#ee8a2c', '#d8a81c', '#3aa85a', '#3a96d8', '#6a5ae0', '#4a4458'];
/** 남이 보낸 값(광장)·세이브 값을 안전하게: 모르는 모양이면 null */
export function guildRead(g) {
  if (!g || typeof g !== 'object' || typeof g.n !== 'string' || !g.n) return null; const q = (v, m) => Math.max(0, Math.min(m, Math.floor(Number(v) || 0)));
  return { i: q(g.i, 1e12), n: g.n.replace(/[^가-힣a-zA-Z0-9 ]/g, '').slice(0, 10), e: q(g.e, GEMB.length - 1), c: q(g.c, GCOL.length - 1), l: Math.max(1, q(g.l, GUILD_MAX)) };
}
/** 길드 효과 (0.05 = +5%) */
export const guildMul = pd => { const g = pd && pd.gd; return g && g.l ? Math.max(0, Math.min(GUILD_MAX, Math.floor(Number(g.l) || 0))) * GUILD_PER : 0; };
/** 지금 받을 수 있는 이번 주 상자 수. I = 서버 hb_guild_info */
export const guildBoxes = I => I && I.g && (I.mine || 0) >= GUILD.mine ? GUILD.box.filter((b, i) => I.tot >= b.n && !(I.got || []).includes(i + 1)).length : 0;
