// ===================== 소리 (효과음·배경음) =====================
// 배경음악 악보·악기는 sys/music.js (12/24). 여기는 틀기·바꾸기·크기.
import { MUS_LV, SONGS, mNote, musBus, songBuild } from './music.js';
// ---------- audio ----------
export const SND = { hush: false, up: 0, ac: null, on: true, master: null, bgmG: null, sfxG: null, song: null, songName: '', lastHit: 0, bus: null, trk: null, ei: 0, t0: 0, pos: {}, vol: [7, 7], vb: null };
export function audioInit() {
  if (SND.ac) { if (SND.ac.state === 'suspended') SND.ac.resume().catch(() => { }); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const a = SND.ac = new AC();
    SND.master = a.createGain(); SND.master.gain.value = SND.on ? 0.7 : 0; SND.master.connect(a.destination);
    SND.bgmG = a.createGain(); SND.bgmG.gain.value = 0.052; SND.bgmG.connect(SND.master); SND.bus = musBus(a, SND.bgmG);
    SND.sfxG = a.createGain(); SND.sfxG.gain.value = 0.5; SND.sfxG.connect(SND.master); volApply();
    setInterval(bgmTick, 40);
    if (SND.pending) { const p = SND.pending; SND.pending = null; playBgm(p); }
  } catch (e) { SND.ac = null; }
}
/** 음악·효과음 크기 0~10 (7 = 보통). i 0 음악 · 1 효과음. V2 판은 소리 길을 따로 만들어서 처음 크기(vb)를 기억해 두고 곱함 */
export function volSet(i, v) { SND.vol[i] = Math.max(0, Math.min(10, Math.round(v))); try { localStorage.setItem('hb_vol', SND.vol.join(',')); } catch (e) { } volApply(); }
function volApply() {
  if (!SND.bgmG || !SND.sfxG) return; if (!SND.vb) SND.vb = [SND.bgmG.gain.value, SND.sfxG.gain.value];
  [SND.bgmG, SND.sfxG].forEach((g, i) => { g.gain.value = SND.vb[i] * Math.pow(SND.vol[i] / 7, 2); });
}
try { const v = (localStorage.getItem('hb_vol') || '').split(',').map(Number); if (v.length === 2 && v.every(x => x >= 0 && x <= 10)) SND.vol = v; } catch (e) { }
document.addEventListener('pointerdown', () => { if (!SND.vb) setTimeout(volApply, 80); });
export function setSound(on) { SND.on = on; if (SND.master) SND.master.gain.value = on ? 0.7 : 0; try { localStorage.setItem('hb_sound', on ? '1' : '0'); } catch (e) { } }
export function tone(f, d, type, v, f2, delay, dest) {
  const a = SND.ac; if (!a) return;
  const t = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
  g.gain.setValueAtTime(v == null ? 0.2 : v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g); g.connect(dest || SND.sfxG); o.start(t); o.stop(t + d + 0.03);
}
let NOISEBUF = null;
export function noise(d, v, delay, freq) {
  const a = SND.ac; if (!a) return;
  if (!NOISEBUF) { NOISEBUF = a.createBuffer(1, a.sampleRate * 0.6, a.sampleRate); const ch = NOISEBUF.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const t = a.currentTime + (delay || 0);
  const s = a.createBufferSource(); s.buffer = NOISEBUF;
  const fl = a.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq || 1200;
  const g = a.createGain(); g.gain.setValueAtTime(v || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  s.connect(fl); fl.connect(g); g.connect(SND.sfxG); s.start(t); s.stop(t + d + 0.03);
}
const SFX = {
  swing: () => noise(0.05, 0.12, 0, 2500),
  punch: () => { noise(0.06, 0.25, 0, 900); tone(180, 0.06, 'square', 0.08, 90); },
  hit: () => tone(320, 0.07, 'square', 0.08, 140),
  crit: () => { tone(620, 0.08, 'square', 0.1, 200); noise(0.08, 0.2, 0, 2200); },
  hurt: () => tone(240, 0.18, 'sawtooth', 0.14, 70),
  coin: () => { tone(988, 0.05, 'square', 0.06); tone(1319, 0.1, 'square', 0.06, null, 0.05); },
  eat: () => { tone(523, 0.06, 'triangle', 0.2); tone(659, 0.06, 'triangle', 0.2, null, 0.08); tone(784, 0.1, 'triangle', 0.2, null, 0.16); },
  lvl: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.1, null, i * 0.09)); tone(1568, 0.35, 'triangle', 0.15, null, 0.36); },
  bark: () => { tone(720, 0.09, 'square', 0.14, 380); tone(780, 0.1, 'square', 0.14, 400, 0.14); },
  smash: () => { noise(0.16, 0.45, 0, 700); tone(150, 0.16, 'square', 0.15, 60); },
  nag: () => { for (let i = 0; i < 5; i++) tone(700 + Math.random() * 500, 0.05, 'square', 0.05, null, i * 0.04); },
  flash: () => { noise(0.25, 0.35, 0, 4500); tone(1800, 0.12, 'sine', 0.15, 900); },
  gohome: () => { tone(660, 0.18, 'square', 0.1, 520); tone(560, 0.3, 'square', 0.1, 330, 0.18); noise(0.3, 0.3, 0.05, 300); tone(120, 0.25, 'square', 0.12, 60, 0.05); },
  ult: () => { tone(110, 1.3, 'sawtooth', 0.16, 55); tone(166, 1.3, 'sawtooth', 0.1, 82); [880, 830, 784, 740].forEach((f, i) => tone(f, 0.25, 'square', 0.07, null, 0.25 + i * 0.16)); noise(0.9, 0.35, 0.85, 400); },
  boss: () => { [0, 0.25, 0.5].forEach(d => tone(98, 0.22, 'sawtooth', 0.16, 85, d)); },
  open: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.15, null, i * 0.07)); },
  select: () => tone(880, 0.05, 'square', 0.05),
  pop: () => tone(420, 0.08, 'square', 0.05, 820),
  ding: () => { tone(1047, 0.1, 'triangle', 0.15); tone(1568, 0.25, 'triangle', 0.12, null, 0.08); },
  thunder: () => { noise(1.2, 0.5, 0, 200); tone(60, 0.8, 'sawtooth', 0.1, 40); },
  slam: () => { noise(0.4, 0.5, 0, 150); tone(70, 0.35, 'square', 0.2, 35); },
  warn: () => tone(200, 0.12, 'square', 0.06, 160),
  // 재련 공방 (12/22): 망치 · 줄 멈춤 · 두근두근 · 신화
  anvil: () => { noise(0.05, 0.3, 0, 4200); tone(1900 + Math.random() * 260, 0.13, 'triangle', 0.12, 1500); tone(2900, 0.07, 'square', 0.025, 2400); },
  tick: () => { tone(300, 0.05, 'square', 0.08, 190); noise(0.04, 0.12, 0, 1500); },
  drum: () => { for (let i = 0; i < 6; i++) tone(120 + i * 14, 0.07, 'square', 0.05 + i * 0.012, 80, i * 0.075); },
  myth: () => { noise(0.3, 0.4, 0, 3000); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.18, 'square', 0.09, null, i * 0.06)); tone(2093, 0.6, 'triangle', 0.16, null, 0.38); tone(1047, 0.6, 'triangle', 0.12, null, 0.38); },
  fizz: () => { noise(0.3, 0.14, 0, 900); tone(210, 0.16, 'triangle', 0.09, 120); },
  // 한계 돌파 (12/26): 유리 천장에 쿵 · 와장창
  clonk: () => { noise(0.06, 0.3, 0, 2600); tone(980, 0.22, 'triangle', 0.16, 720); tone(140, 0.2, 'square', 0.12, 80); },
  shatter: () => { noise(0.5, 0.5, 0, 3600); for (let i = 0; i < 7; i++) tone(1800 + Math.random() * 1900, 0.16, 'triangle', 0.06, null, 0.03 + i * 0.05); },
  // 스킬 강화 (12/26): 누를 때마다 다음 변신에 가까울수록 음이 올라감 (SND.up = 반음)
  up: () => { const f = 440 * Math.pow(2, SND.up / 12); tone(f, 0.08, 'square', 0.07); tone(f * 2, 0.08, 'triangle', 0.08, null, 0.03); },
  // 직업별 스킬 (12/22)
  keys: () => { for (let i = 0; i < 6; i++) { noise(0.03, 0.22, i * 0.035, 3200 + Math.random() * 1500); tone(900 + Math.random() * 400, 0.02, 'square', 0.04, null, i * 0.035); } },
  bat: () => { noise(0.07, 0.5, 0, 1900); tone(1250, 0.14, 'triangle', 0.22, 620); },
  bell: () => { [0, 0.22].forEach(d => { tone(1175, 0.7, 'sine', 0.2, null, d); tone(1760, 0.5, 'sine', 0.1, null, d); tone(2349, 0.35, 'sine', 0.06, null, d); }); },
  splash: () => { noise(0.5, 0.5, 0, 700); noise(0.35, 0.3, 0.12, 2600); },
  beat: () => { tone(78, 0.13, 'sine', 0.5, 46); tone(66, 0.16, 'sine', 0.42, 40, 0.13); }, // 멘헤라: 두근
  stare: () => { tone(330, 0.7, 'sine', 0.13, 318); tone(349, 0.7, 'sine', 0.11, 336); },
  hush: () => { noise(0.5, 0.16, 0, 700); tone(520, 0.6, 'sine', 0.1, 130); },
  crack: () => { noise(0.09, 0.4, 0, 3600); noise(0.2, 0.24, 0.05, 2400); [1900, 1430, 2350].forEach((f, i) => tone(f, 0.09, 'triangle', 0.1, f * 0.6, i * 0.04)); },
  chime: () => { [784, 659, 523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, null, i * 0.12)); },
  train: () => { [370, 466, 554].forEach(f => tone(f, 0.55, 'sawtooth', 0.07, f * 0.94)); noise(0.8, 0.4, 0, 420); for (let i = 0; i < 6; i++) noise(0.05, 0.3, 0.12 + i * 0.1, 180); },
  stamp: () => { noise(0.18, 0.55, 0, 260); tone(95, 0.22, 'square', 0.2, 42); }
};
export function sfx(n) { if (!SND.ac || !SND.on || SND.hush) return; // hush = 스킬 강화 연습장 안
  if (n === 'hit' || n === 'punch') { const now = performance.now(); if (now - SND.lastHit < 45) return; SND.lastHit = now; } try { SFX[n] && SFX[n](); } catch (e) { } }

/** 노래 바꾸기: 하던 노래는 0.35초 동안 작아지고, 사냥 노래로 돌아오면 멈췄던 마디 묶음부터 이어서 (늘 첫 마디만 듣지 않게) */
export function playBgm(name) {
  if (!SND.ac) { SND.pending = name; return; }
  if (SND.songName === name && SND.song) return;
  const a = SND.ac, now = a.currentTime;
  if (SND.trk) { const g = SND.trk, G0 = g.gain; if (SND.song) SND.pos[SND.songName] = { s: secAt(SND.song, SND.ei), at: Date.now() }; try { G0.cancelScheduledValues(now); G0.setValueAtTime(G0.value, now); G0.linearRampToValueAtTime(0, now + 0.35); } catch (e) { } setTimeout(() => { try { g.disconnect(); } catch (e) { } }, 900); SND.trk = null; }
  SND.songName = name; const s = SONGS[name]; if (!s) { SND.song = null; return; }
  const B = s.built || (s.built = songBuild(s)), P = SND.pos[name], k = P && Date.now() - P.at < 600000 ? P.s % B.sec.length : 0;
  SND.trk = a.createGain(); SND.trk.gain.value = MUS_LV[name] || 1; SND.trk.connect(SND.bus); SND.song = B; SND.ei = B.sec[k][1]; SND.t0 = now + 0.15 - B.sec[k][0];
}
const secAt = (B, ei) => { let k = 0; while (k + 1 < B.sec.length && B.sec[k + 1][1] <= ei) k++; return k; };
function bgmTick() {
  const a = SND.ac, B = SND.song; if (!a || !B || !SND.trk) return; const now = a.currentTime, E = B.ev;
  if (!SND.on || document.hidden || SND.t0 + E[SND.ei][0] < now - 0.5) { SND.t0 = now + 0.08 - E[SND.ei][0]; if (!SND.on || document.hidden) return; } // 꺼 두었거나 화면이 꺼졌던 만큼은 멈춰 있다가 그 자리부터
  for (let n = 0; n < 200 && SND.t0 + E[SND.ei][0] < now + 0.25; n++) {
    const e = E[SND.ei]; mNote(a, SND.trk, e, Math.max(now + 0.005, SND.t0 + e[0]));
    if (++SND.ei >= E.length) { SND.ei = 0; SND.t0 += B.len; }
  }
}
