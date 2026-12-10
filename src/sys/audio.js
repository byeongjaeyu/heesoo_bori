// ===================== 소리 (효과음 · 따뜻한 멀티트랙 신스 BGM) =====================
// 16비트 인디 RPG 감성(스타듀밸리·메이플풍): 로우패스 필터 + 룸 리버브 + 부드러운 ADSR 악기(EP·마림바·벨·패드·베이스·소프트 퍼커션)
export const SND = { ac: null, on: true, master: null, bgmG: null, bgmWet: null, sfxG: null, song: null, songName: '', step: 0, next: 0, lastHit: 0 };

function makeReverb(a) {
  try {
    const len = Math.floor(a.sampleRate * 0.9), buf = a.createBuffer(2, len, a.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    const cv = a.createConvolver(); cv.buffer = buf; return cv;
  } catch (e) { return null; }
}

export function audioInit() {
  if (SND.ac) { if (SND.ac.state === 'suspended') SND.ac.resume().catch(() => { }); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const a = SND.ac = new AC();
    SND.master = a.createGain(); SND.master.gain.value = SND.on ? 0.72 : 0; SND.master.connect(a.destination);
    // BGM 버스: 따뜻한 로우패스 + 은은한 공간 리버브
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.6;
    SND.bgmG = a.createGain(); SND.bgmG.gain.value = 0.42;
    SND.bgmG.connect(lp); lp.connect(SND.master);
    const rv = makeReverb(a);
    if (rv) { SND.bgmWet = a.createGain(); SND.bgmWet.gain.value = 0.24; lp.connect(rv); rv.connect(SND.bgmWet); SND.bgmWet.connect(SND.master); }
    SND.sfxG = a.createGain(); SND.sfxG.gain.value = 0.46; SND.sfxG.connect(SND.master);
    setInterval(bgmTick, 40);
    if (SND.pending) { const p = SND.pending; SND.pending = null; playBgm(p); }
  } catch (e) { SND.ac = null; }
}
export function setSound(on) { SND.on = on; if (SND.master) SND.master.gain.value = on ? 0.72 : 0; try { localStorage.setItem('hb_sound', on ? '1' : '0'); } catch (e) { } }

export function tone(f, d, type, v, f2, delay, dest) {
  const a = SND.ac; if (!a) return;
  const t = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
  const vv = v == null ? 0.18 : v;
  g.gain.setValueAtTime(0.0008, t);
  g.gain.linearRampToValueAtTime(vv, t + Math.min(0.012, d * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g); g.connect(dest || SND.sfxG); o.start(t); o.stop(t + d + 0.04);
}

let NOISEBUF = null;
export function noise(d, v, delay, freq) {
  const a = SND.ac; if (!a) return;
  if (!NOISEBUF) { NOISEBUF = a.createBuffer(1, a.sampleRate * 0.6, a.sampleRate); const ch = NOISEBUF.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const t = a.currentTime + (delay || 0);
  const s = a.createBufferSource(); s.buffer = NOISEBUF;
  const fl = a.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq || 1200;
  const g = a.createGain(); g.gain.setValueAtTime(v || 0.18, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  s.connect(fl); fl.connect(g); g.connect(SND.sfxG); s.start(t); s.stop(t + d + 0.03);
}

const SFX = {
  swing: () => noise(0.05, 0.1, 0, 2200),
  punch: () => { noise(0.06, 0.2, 0, 850); tone(190, 0.07, 'triangle', 0.14, 85); },
  hit: () => tone(310, 0.07, 'triangle', 0.12, 150),
  crit: () => { tone(660, 0.09, 'triangle', 0.15, 240); tone(990, 0.08, 'sine', 0.1, null, 0.02); noise(0.07, 0.14, 0, 2400); },
  hurt: () => tone(220, 0.18, 'sawtooth', 0.1, 75),
  coin: () => { tone(988, 0.06, 'sine', 0.12); tone(1319, 0.12, 'sine', 0.12, null, 0.05); },
  eat: () => { tone(523, 0.07, 'triangle', 0.18); tone(659, 0.07, 'triangle', 0.18, null, 0.07); tone(784, 0.12, 'sine', 0.18, null, 0.14); },
  lvl: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.14, null, i * 0.08)); tone(1568, 0.4, 'sine', 0.15, null, 0.32); },
  bark: () => { tone(680, 0.08, 'triangle', 0.18, 360); tone(740, 0.1, 'triangle', 0.18, 390, 0.13); },
  smash: () => { noise(0.14, 0.35, 0, 720); tone(160, 0.16, 'triangle', 0.2, 60); },
  nag: () => { for (let i = 0; i < 4; i++) tone(680 + Math.random() * 380, 0.06, 'triangle', 0.08, null, i * 0.045); },
  flash: () => { noise(0.22, 0.25, 0, 3800); tone(1400, 0.14, 'sine', 0.14, 800); },
  gohome: () => { tone(659, 0.18, 'triangle', 0.14, 523); tone(523, 0.28, 'triangle', 0.14, 349, 0.16); noise(0.25, 0.2, 0.04, 340); },
  ult: () => { tone(130, 1.1, 'triangle', 0.18, 65); [880, 830, 784, 740].forEach((f, i) => tone(f, 0.28, 'sine', 0.1, null, 0.2 + i * 0.15)); noise(0.7, 0.24, 0.75, 420); },
  boss: () => { [0, 0.24, 0.48].forEach(d => tone(110, 0.24, 'sawtooth', 0.11, 82, d)); },
  open: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.15, 'sine', 0.14, null, i * 0.065)); },
  select: () => tone(784, 0.055, 'sine', 0.08, 880),
  pop: () => tone(440, 0.08, 'sine', 0.1, 780),
  ding: () => { tone(1047, 0.12, 'sine', 0.15); tone(1568, 0.28, 'sine', 0.12, null, 0.07); },
  thunder: () => { noise(1.0, 0.36, 0, 200); tone(65, 0.7, 'triangle', 0.14, 40); },
  slam: () => { noise(0.32, 0.38, 0, 160); tone(75, 0.32, 'triangle', 0.22, 36); },
  warn: () => tone(240, 0.12, 'triangle', 0.1, 180)
};
export function sfx(n) { if (!SND.ac || !SND.on) return; if (n === 'hit' || n === 'punch') { const now = performance.now(); if (now - SND.lastHit < 45) return; SND.lastHit = now; } try { SFX[n] && SFX[n](); } catch (e) { } }

// ===================== 따뜻한 신스 악기 (BGM 전용) =====================
const NOTEI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function nf(s) { const m = s && s.match(/^([A-G]#?)(\d)$/); if (!m) return 0; const n = NOTEI[m[1]] + (+m[2] + 1) * 12; return 440 * Math.pow(2, (n - 69) / 12); }

function voice(inst, f, dur, t, v) {
  const a = SND.ac; if (!a || !f) return;
  if (inst === 'epiano') {
    const o1 = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain();
    o1.type = 'triangle'; o1.frequency.setValueAtTime(f, t);
    o2.type = 'sine'; o2.frequency.setValueAtTime(f * 2, t);
    const g2 = a.createGain(); g2.gain.setValueAtTime(0.22, t); g2.gain.exponentialRampToValueAtTime(0.02, t + Math.min(0.28, dur));
    g.gain.setValueAtTime(0.0005, t); g.gain.linearRampToValueAtTime(v, t + 0.014); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.14);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(SND.bgmG);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.18); o2.stop(t + dur + 0.18);
  } else if (inst === 'bell') {
    const o1 = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain();
    o1.type = 'sine'; o1.frequency.setValueAtTime(f, t);
    o2.type = 'sine'; o2.frequency.setValueAtTime(f * 3, t);
    const g2 = a.createGain(); g2.gain.setValueAtTime(0.12, t); g2.gain.exponentialRampToValueAtTime(0.005, t + 0.12);
    g.gain.setValueAtTime(0.0005, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.25);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(SND.bgmG);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.28); o2.stop(t + dur + 0.28);
  } else if (inst === 'marimba') {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.012);
    g.gain.setValueAtTime(0.0005, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + Math.min(0.45, dur + 0.12));
    o.connect(g); g.connect(SND.bgmG); o.start(t); o.stop(t + Math.min(0.5, dur + 0.15));
  } else if (inst === 'brass') {
    const o = a.createOscillator(), fl = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(1650, t); fl.frequency.exponentialRampToValueAtTime(900, t + dur);
    g.gain.setValueAtTime(0.0005, t); g.gain.linearRampToValueAtTime(v * 0.72, t + 0.018); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.08);
    o.connect(fl); fl.connect(g); g.connect(SND.bgmG); o.start(t); o.stop(t + dur + 0.1);
  } else if (inst === 'pad') {
    const o1 = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain();
    o1.type = 'triangle'; o1.frequency.setValueAtTime(f, t);
    o2.type = 'sine'; o2.frequency.setValueAtTime(f * 1.003, t);
    g.gain.setValueAtTime(0.0005, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.14, dur * 0.35)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.25);
    o1.connect(g); o2.connect(g); g.connect(SND.bgmG);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.28); o2.stop(t + dur + 0.28);
  } else if (inst === 'bass') {
    const o = a.createOscillator(), fl = a.createBiquadFilter(), g = a.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(520, t);
    g.gain.setValueAtTime(0.0005, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.08);
    o.connect(fl); fl.connect(g); g.connect(SND.bgmG); o.start(t); o.stop(t + dur + 0.1);
  }
}

function drum(k, t, v) {
  const a = SND.ac; if (!a) return;
  if (k === 'K') {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.09);
    g.gain.setValueAtTime(v * 0.9, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
    o.connect(g); g.connect(SND.bgmG); o.start(t); o.stop(t + 0.13);
  } else if (k === 'H' || k === 'S') {
    if (!NOISEBUF) { NOISEBUF = a.createBuffer(1, a.sampleRate * 0.6, a.sampleRate); const ch = NOISEBUF.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(); s.buffer = NOISEBUF;
    const fl = a.createBiquadFilter(); fl.type = k === 'H' ? 'highpass' : 'bandpass'; fl.frequency.value = k === 'H' ? 6800 : 1800;
    const g = a.createGain(); g.gain.setValueAtTime(k === 'H' ? v * 0.22 : v * 0.45, t); g.gain.exponentialRampToValueAtTime(0.0008, t + (k === 'H' ? 0.04 : 0.1));
    s.connect(fl); fl.connect(g); g.connect(SND.bgmG); s.start(t); s.stop(t + 0.12);
  }
}

// 5곡 멀티트랙 편곡: mel(주선율) · arp(반주) · chords(화음 패드, 8스텝당 1코드) · bass(베이스) · perc(K 킥 · S 스네어 · H 하이햇)
const SONGS = {
  // 로비·광장: 스타듀밸리·헤네시스풍 따스하고 포근한 어쿠스틱 그루브 (C Maj7 - Am7 - F Maj7 - G6)
  home: {
    bpm: 108, lead: 'marimba', arpI: 'bell', v: 0.18, bv: 0.19, pv: 0.06, dv: 0.12,
    mel:    'E5 . G5 . B5 . A5 . G5 . E5 . D5 . . . C5 . E5 . G5 . E5 . D5 . . . . . . . A4 . C5 . E5 . G5 . F5 . E5 . D5 . C5 . D5 . E5 . G5 . A5 . G5 . . . . . . .',
    arp:    '. G4 B4 . E5 . B4 . . E4 A4 . C5 . A4 . . F4 A4 . C5 . A4 . . G4 B4 . D5 . B4 .',
    chords: ['C4,E4,G4,B4', 'A3,C4,E4,G4', 'F3,A3,C4,E4', 'G3,B3,D4,E4'],
    bass:   'C3 . . G2 C3 . . . A2 . . E2 A2 . . . F2 . . C3 F2 . . . G2 . . D3 G2 . . .',
    perc:   'K . H . . . H . K . H . S . H .'
  },
  // 필드 모험: 밝고 경쾌한 메이플/인디 어드벤처 (C - G - Am - F - Dm - G - C)
  field: {
    bpm: 124, lead: 'epiano', arpI: 'bell', v: 0.17, bv: 0.2, pv: 0.055, dv: 0.15,
    mel:    'G5 . E5 . C5 . D5 E5 G5 . A5 . G5 . . . A5 . G5 . F5 . E5 D5 E5 . G5 . C6 . . . D6 . C6 . B5 . A5 G5 A5 . F5 . D5 . E5 F5 G5 . B5 . D6 . B5 . C6 . . . . . . .',
    arp:    'C5 . E5 . G5 . E5 . B4 . D5 . G5 . D5 . C5 . E5 . A5 . E5 . A4 . C5 . F5 . C5 .',
    chords: ['C4,E4,G4', 'G3,B3,D4', 'A3,C4,E4', 'F3,A3,C4', 'D3,F3,A3', 'G3,B3,D4', 'C4,E4,G4', 'G3,B3,D4'],
    bass:   'C3 . G2 . C3 . G2 . G2 . D3 . G2 . D3 . A2 . E2 . A2 . E2 . F2 . C3 . F2 . C3 . D2 . A2 . D2 . A2 . G2 . D3 . G2 . D3 . C3 . G2 . C3 . G2 . G2 . D3 . G2 . . .',
    perc:   'K . H . S . H . K H K . S . H .'
  },
  // 보스전: 박진감 넘치지만 귀 아프지 않은 JRPG 보스 테마 (Am - F - G - Em)
  boss: {
    bpm: 146, lead: 'brass', arpI: 'epiano', v: 0.16, bv: 0.24, pv: 0.05, dv: 0.22,
    mel:    'A4 . C5 . E5 . A5 G5 E5 . C5 . E5 . . . F4 . A4 . C5 . F5 E5 D5 . B4 . G4 . . . A4 . E5 . C6 . B5 A5 G5 . E5 . D5 . C5 B4 C5 . E5 . G#5 . B5 . A5 . . . . . . .',
    arp:    'A4 E5 C5 E5 A4 E5 C5 E5 F4 C5 A4 C5 G4 D5 B4 D5',
    chords: ['A3,C4,E4', 'A3,C4,E4', 'F3,A3,C4', 'G3,B3,D4', 'A3,C4,E4', 'F3,A3,C4', 'E3,G#3,B3', 'A3,C4,E4'],
    bass:   'A2 A2 E2 A2 A2 E2 A2 G2 F2 F2 C2 F2 G2 G2 D2 G2 A2 A2 E2 A2 F2 F2 C2 F2 E2 E2 B1 E2 A2 E2 A2 .',
    perc:   'K H S H K K S H K H S H K S K S'
  },
  // 스토리·컷신·5장 꿈: 감성적인 오르골 + 펠트 피아노 발라드 (F Maj7 - G6 - Em7 - Am7)
  story: {
    bpm: 88, lead: 'bell', arpI: 'epiano', v: 0.17, bv: 0.15, pv: 0.065, dv: 0,
    mel:    'A5 . . G5 F5 . E5 . D5 . . E5 G5 . . . G5 . . F5 E5 . D5 . C5 . . . . . . . A5 . . B5 C6 . G5 . A5 . . G5 E5 . . . D5 . E5 . G5 . E5 . C5 . . . . . . .',
    arp:    'F4 . A4 . C5 . E5 . G4 . B4 . D5 . . . E4 . G4 . B4 . D5 . A4 . C5 . E5 . . .',
    chords: ['F3,A3,C4,E4', 'G3,B3,D4,E4', 'E3,G3,B3,D4', 'A3,C4,E4,G4'],
    bass:   'F2 . . . C3 . . . G2 . . . D3 . . . E2 . . . B2 . . . A2 . . . E2 . . .',
    perc:   '.'
  },
  // 밤낚시·보스 던전·위기: 신비롭고 몽환적인 셀레스타 & 딥 펄스 (Dm - Bb - Gm - A7)
  dark: {
    bpm: 94, lead: 'bell', arpI: 'marimba', v: 0.15, bv: 0.19, pv: 0.06, dv: 0.09,
    mel:    'D5 . . . F5 . E5 . D5 . A4 . . . . . A#4 . . . D5 . C5 . A#4 . G4 . . . . . A4 . . . C#5 . E5 . G5 . F5 . E5 . C#5 . D5 . . . . . . . . . . . . . . .',
    arp:    'D4 . F4 . A4 . F4 . A#3 . D4 . F4 . D4 . G3 . A#3 . D4 . A#3 . A3 . C#4 . E4 . C#4 .',
    chords: ['D3,F3,A3', 'D3,F3,A3', 'A#2,D3,F3', 'A#2,D3,F3', 'G2,A#2,D3', 'A2,C#3,E3', 'D3,F3,A3', 'A2,C#3,E3'],
    bass:   'D2 . . A2 D2 . . . A#1 . . F2 A#1 . . . G1 . . D2 G1 . . . A1 . . E2 A1 . . .',
    perc:   'K . . . . . H . . . . . H . . .'
  }
};

export function playBgm(name) {
  if (!SND.ac) { SND.pending = name; return; }
  if (SND.songName === name && SND.song) return;
  SND.songName = name; const s = SONGS[name];
  if (!s) { SND.song = null; return; }
  if (!s.m) { s.m = s.mel.split(/\s+/); s.a = s.arp.split(/\s+/); s.b = s.bass.split(/\s+/); s.p = s.perc.split(/\s+/); s.c = s.chords.map(ch => ch.split(',').map(nf)); }
  SND.song = s; SND.step = 0; SND.next = SND.ac.currentTime + 0.12;
}

function bgmTick() {
  const a = SND.ac, s = SND.song; if (!a || !s || !SND.on) { if (a && s) SND.next = a.currentTime + 0.1; return; }
  const sd = 60 / s.bpm / 2; // 8분음표 스텝
  if (SND.next < a.currentTime - 0.5) SND.next = a.currentTime + 0.05;
  while (SND.next < a.currentTime + 0.24) {
    const t = SND.next, st = SND.step;
    // 1. 주선율
    const mn = s.m[st % s.m.length];
    if (mn && mn !== '.') {
      let len = 1; while (len < 4 && s.m[(st + len) % s.m.length] === '.') len++;
      voice(s.lead, nf(mn), sd * Math.min(len, 3) * 0.92, t, s.v);
    }
    // 2. 아르페지오 반주
    const an = s.a[st % s.a.length];
    if (an && an !== '.') voice(s.arpI, nf(an), sd * 1.4, t, s.v * 0.42);
    // 3. 화음 패드 (8스텝마다 부드럽게 깔림)
    if (st % 8 === 0 && s.c.length) {
      const ch = s.c[Math.floor(st / 8) % s.c.length];
      for (const f of ch) voice('pad', f, sd * 7.6, t, s.pv);
    }
    // 4. 베이스
    const bn = s.b[st % s.b.length];
    if (bn && bn !== '.') voice('bass', nf(bn), sd * 1.8, t, s.bv);
    // 5. 소프트 퍼커션
    if (s.dv > 0) { const pk = s.p[st % s.p.length]; if (pk && pk !== '.') drum(pk, t, s.dv); }
    SND.step++; SND.next += sd;
  }
}
