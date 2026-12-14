// ===================== 희수와 보리 V2 전용 코지 16비트 RPG 사운드 & BGM 엔진 =====================
// - V1의 raw 8비트 square/sawtooth 비프음을 완전 대체 (V1 src/sys/audio.js 는 무수정 유지)
// - 따뜻한 16비트 어쿠스틱 신스(오르골·일렉트릭피아노·플루트·하프/기타·스트링·브라스·우드베이스·어쿠스틱 드럼)
// - 프로시저럴 스테레오 콘볼루션 리버브 + 마스터 컴프레서 + 트랙 간 크로스페이드 + 타격음 피치 휴머나이즈

const V2_AUDIO = {
  ready: false,
  timer: null,
  reverb: null,
  bgmBus: null,
  bgmLPF: null,
  sfxBus: null,
  revSendBgm: null,
  revSendSfx: null,
  noiseBuf: null,
  fadeToken: 0,
  track: null,
  step: 0,
  nextTime: 0,
  tracks: ['story', 'field', 'home', 'boss', 'dark']
};

const V2_NOTE_MAP = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4,
  F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11
};

function v2NoteFreq(n) {
  if (!n || n === '.' || n === '-') return 0;
  const m = /^([A-G][#b]?)(\d)$/.exec(n);
  if (!m) return 0;
  const midi = V2_NOTE_MAP[m[1]] + (+m[2] + 1) * 12;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** 1.35초 스테레오 웜 룸 임펄스 응답 생성 (외부 파일 0바이트) */
function v2CreateReverb(ac) {
  const dur = 1.35;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.7);
      const wn = Math.random() * 2 - 1;
      // 부드러운 로우패스 잔향 (고역 치찰음 제거)
      lp = lp * 0.72 + wn * 0.28;
      data[i] = lp * env * 0.65;
    }
  }
  const conv = ac.createConvolver();
  conv.buffer = buf;
  return conv;
}

function v2NoiseBuffer(ac) {
  if (V2_AUDIO.noiseBuf) return V2_AUDIO.noiseBuf;
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 1.4), ac.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  V2_AUDIO.noiseBuf = buf;
  return buf;
}

function audioInit() {
  if (SND.ac) {
    if (SND.ac.state === 'suspended') SND.ac.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = SND.ac = new AC();
    SND.v2 = true;

    // 마스터 체인: master → soft compressor → destination
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.008;
    comp.release.value = 0.16;
    comp.connect(ac.destination);

    SND.master = ac.createGain();
    SND.master.gain.value = SND.on ? 0.82 : 0;
    SND.master.connect(comp);

    // 스테레오 리버브 리턴 버스
    const rev = V2_AUDIO.reverb = v2CreateReverb(ac);
    const revOut = ac.createGain();
    revOut.gain.value = 0.34;
    rev.connect(revOut);
    revOut.connect(SND.master);

    // BGM 버스: bgmBus → 웜 로우패스 → bgmG(페이드/볼륨) → master + reverb
    const bgmLPF = V2_AUDIO.bgmLPF = ac.createBiquadFilter();
    bgmLPF.type = 'lowpass';
    bgmLPF.frequency.value = 4600;
    bgmLPF.Q.value = 0.6;

    SND.bgmG = ac.createGain();
    SND.bgmG.gain.value = 0.32;
    bgmLPF.connect(SND.bgmG);
    SND.bgmG.connect(SND.master);

    const revSendBgm = V2_AUDIO.revSendBgm = ac.createGain();
    revSendBgm.gain.value = 0.42;
    SND.bgmG.connect(revSendBgm);
    revSendBgm.connect(rev);

    V2_AUDIO.bgmBus = bgmLPF;

    // SFX 버스: sfxG → master + subtle reverb
    SND.sfxG = ac.createGain();
    SND.sfxG.gain.value = 0.56;
    SND.sfxG.connect(SND.master);

    const revSendSfx = V2_AUDIO.revSendSfx = ac.createGain();
    revSendSfx.gain.value = 0.16;
    SND.sfxG.connect(revSendSfx);
    revSendSfx.connect(rev);
    V2_AUDIO.sfxBus = SND.sfxG;

    V2_AUDIO.ready = true;
    if (!V2_AUDIO.timer) V2_AUDIO.timer = setInterval(v2BgmTick, 35);

    // 백그라운드 탭 전환 시 잡음/배터리 방지
    if (!V2_AUDIO.visBound && typeof document !== 'undefined') {
      V2_AUDIO.visBound = true;
      document.addEventListener('visibilitychange', () => {
        if (!SND.ac) return;
        if (document.hidden) SND.ac.suspend().catch(() => {});
        else if (SND.on) SND.ac.resume().catch(() => {});
      });
    }

    if (SND.pending) {
      const p = SND.pending;
      SND.pending = null;
      playBgm(p);
    }
  } catch (e) {
    SND.ac = null;
  }
}

function setSound(on) {
  SND.on = !!on;
  if (SND.master && SND.ac) {
    const t = SND.ac.currentTime;
    SND.master.gain.cancelScheduledValues(t);
    SND.master.gain.setTargetAtTime(SND.on ? 0.82 : 0, t, 0.03);
    if (SND.on && SND.ac.state === 'suspended') SND.ac.resume().catch(() => {});
  }
  try { localStorage.setItem('hb_sound', SND.on ? '1' : '0'); } catch (e) {}
}

// ---------- 16비트 코지 RPG 악기 신스 팔레트 ----------
/** 오르골 / 첼레스타 (따뜻한 종소리) */
function v2InstBell(freq, dur, vol, t, dest) {
  const ac = SND.ac; if (!ac || !freq) return;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(vol * 0.35, t + Math.min(dur * 0.45, 0.25));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.45);
  g.connect(dest);

  const o1 = ac.createOscillator();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(freq, t);
  o1.connect(g);
  o1.start(t);
  o1.stop(t + dur + 0.5);

  // 크리스탈 2배음 + 3.01배음 쉬머
  const o2 = ac.createOscillator(), g2 = ac.createGain();
  o2.type = 'sine';
  o2.frequency.setValueAtTime(freq * 2, t);
  g2.gain.setValueAtTime(vol * 0.28, t);
  g2.gain.exponentialRampToValueAtTime(0.0004, t + Math.min(dur, 0.45));
  o2.connect(g2); g2.connect(dest);
  o2.start(t); o2.stop(t + Math.min(dur, 0.5) + 0.05);

  const o3 = ac.createOscillator(), g3 = ac.createGain();
  o3.type = 'sine';
  o3.frequency.setValueAtTime(freq * 3.006, t);
  g3.gain.setValueAtTime(vol * 0.1, t);
  g3.gain.exponentialRampToValueAtTime(0.0004, t + 0.16);
  o3.connect(g3); g3.connect(dest);
  o3.start(t); o3.stop(t + 0.2);
}

/** 따뜻한 로즈 일렉트릭 피아노 (화음·멜로디 공용) */
function v2InstEPiano(freq, dur, vol, t, dest) {
  const ac = SND.ac; if (!ac || !freq) return;
  const lpf = ac.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(Math.min(3400, freq * 6), t);
  lpf.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 2.1), t + Math.min(dur, 0.45));

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.014);
  g.gain.exponentialRampToValueAtTime(vol * 0.55, t + Math.min(dur * 0.5, 0.3));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.28);

  lpf.connect(g); g.connect(dest);

  const o1 = ac.createOscillator(), o2 = ac.createOscillator();
  o1.type = 'triangle'; o1.frequency.setValueAtTime(freq, t);
  o2.type = 'sine'; o2.frequency.setValueAtTime(freq * 2, t);
  const g2 = ac.createGain(); g2.gain.value = 0.22;
  o1.connect(lpf); o2.connect(g2); g2.connect(lpf);
  o1.start(t); o2.start(t);
  o1.stop(t + dur + 0.32); o2.stop(t + dur + 0.32);
}

/** 포근한 목관 플루트 / 오카리나 (지연 비브라토) */
function v2InstFlute(freq, dur, vol, t, dest) {
  const ac = SND.ac; if (!ac || !freq) return;
  const lpf = ac.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(2900, t);

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.042);
  g.gain.setValueAtTime(vol * 0.9, t + Math.max(0.05, dur - 0.06));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.14);

  lpf.connect(g); g.connect(dest);

  const o = ac.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(freq, t);

  const oSub = ac.createOscillator(), gSub = ac.createGain();
  oSub.type = 'sine';
  oSub.frequency.setValueAtTime(freq, t);
  gSub.gain.value = 0.55;

  // 부드러운 비브라토
  if (dur > 0.22) {
    const lfo = ac.createOscillator(), lfoG = ac.createGain();
    lfo.frequency.value = 5.4;
    lfoG.gain.setValueAtTime(0, t);
    lfoG.gain.linearRampToValueAtTime(freq * 0.009, t + 0.16);
    lfo.connect(lfoG);
    lfoG.connect(o.frequency);
    lfoG.connect(oSub.frequency);
    lfo.start(t); lfo.stop(t + dur + 0.18);
  }

  o.connect(lpf); oSub.connect(gSub); gSub.connect(lpf);
  o.start(t); oSub.start(t);
  o.stop(t + dur + 0.18); oSub.stop(t + dur + 0.18);
}

/** 어쿠스틱 하프 / 나일론 기타 플럭 */
function v2InstPluck(freq, dur, vol, t, dest) {
  const ac = SND.ac; if (!ac || !freq) return;
  const lpf = ac.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(Math.min(4200, freq * 7), t);
  lpf.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), t + Math.min(dur, 0.24));

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.22);

  lpf.connect(g); g.connect(dest);

  const o = ac.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(freq, t);
  o.connect(lpf);
  o.start(t);
  o.stop(t + dur + 0.26);
}

/** 따뜻한 앙상블 스트링 패드 */
function v2InstStrings(freq, dur, vol, t, dest) {
  const ac = SND.ac; if (!ac || !freq) return;
  const lpf = ac.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(1650, t);

  const g = ac.createGain();
  const atk = Math.min(0.28, dur * 0.35);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + atk);
  g.gain.setValueAtTime(vol * 0.88, t + Math.max(atk, dur - 0.12));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.35);

  lpf.connect(g); g.connect(dest);

  for (const det of [-6, 0, 6]) {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    o.detune.setValueAtTime(det, t);
    const og = ac.createGain(); og.gain.value = 0.36;
    o.connect(og); og.connect(lpf);
    o.start(t); o.stop(t + dur + 0.4);
  }
}

/** 16비트 오케스트라 호른 / 히로익 브라스 (보스전·팡파레) */
function v2InstBrass(freq, dur, vol, t, dest) {
  const ac = SND.ac; if (!ac || !freq) return;
  const lpf = ac.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.Q.value = 1.4;
  lpf.frequency.setValueAtTime(420, t);
  lpf.frequency.exponentialRampToValueAtTime(Math.min(3200, freq * 5.2), t + 0.055);
  lpf.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 2.4), t + dur + 0.06);

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.028);
  g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.04, dur - 0.05));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.12);

  lpf.connect(g); g.connect(dest);

  for (const det of [-4.5, 4.5]) {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    o.detune.setValueAtTime(det, t);
    const og = ac.createGain(); og.gain.value = 0.52;
    o.connect(og); og.connect(lpf);
    o.start(t); o.stop(t + dur + 0.16);
  }
}

/** 단단하고 포근한 우드 / 핑거 베이스 */
function v2InstBass(freq, dur, vol, t, dest) {
  const ac = SND.ac; if (!ac || !freq) return;
  const lpf = ac.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(520, t);

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(vol * 0.5, t + Math.min(dur * 0.65, 0.25));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.08);

  lpf.connect(g); g.connect(dest);

  const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g2 = ac.createGain();
  o1.type = 'sine'; o1.frequency.setValueAtTime(freq, t);
  o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 2, t);
  g2.gain.value = 0.24;
  o1.connect(lpf); o2.connect(g2); g2.connect(lpf);
  o1.start(t); o2.start(t);
  o1.stop(t + dur + 0.12); o2.stop(t + dur + 0.12);
}

/** 부드러운 어쿠스틱 퍼커션 (K 킥 / S 브러시 스네어 / H 셰이커 / T 팀파니) */
function v2InstDrum(kind, vol, t, dest) {
  const ac = SND.ac; if (!ac) return;
  if (kind === 'K' || kind === 'T') {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(kind === 'T' ? 105 : 132, t);
    o.frequency.exponentialRampToValueAtTime(kind === 'T' ? 54 : 44, t + (kind === 'T' ? 0.24 : 0.11));
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + (kind === 'T' ? 0.28 : 0.15));
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + (kind === 'T' ? 0.3 : 0.18));
    return;
  }
  const src = ac.createBufferSource();
  src.buffer = v2NoiseBuffer(ac);
  const fl = ac.createBiquadFilter();
  const g = ac.createGain();
  if (kind === 'H') {
    fl.type = 'highpass'; fl.frequency.value = 7800;
    g.gain.setValueAtTime(vol * 0.42, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.045);
    src.connect(fl); fl.connect(g); g.connect(dest);
    src.start(t); src.stop(t + 0.06);
  } else if (kind === 'S') {
    fl.type = 'bandpass'; fl.frequency.value = 2400; fl.Q.value = 0.9;
    g.gain.setValueAtTime(vol * 0.55, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.11);
    src.connect(fl); fl.connect(g); g.connect(dest);
    src.start(t); src.stop(t + 0.14);
    const body = ac.createOscillator(), bg = ac.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, t);
    body.frequency.exponentialRampToValueAtTime(115, t + 0.06);
    bg.gain.setValueAtTime(vol * 0.38, t);
    bg.gain.exponentialRampToValueAtTime(0.0006, t + 0.08);
    body.connect(bg); bg.connect(dest);
    body.start(t); body.stop(t + 0.1);
  }
}

function v2PlayChord(notes, instFn, dur, vol, t, dest) {
  if (!notes || !notes.length) return;
  const per = vol / Math.sqrt(notes.length);
  notes.forEach((n, idx) => {
    const f = v2NoteFreq(n);
    if (f) instFn(f, dur, per, t + idx * 0.012, dest);
  });
}

// ---------- V2 전용 5대 풀 편곡 멀티트랙 BGM ----------
const V2_SONGS = {
  // 1) 로비 & 이야기: "햇살 아래 희수와 보리" (F장조 · 92 BPM · 64스텝 8마디)
  story: {
    bpm: 92,
    leadInst: v2InstBell, leadVol: 0.24,
    arpInst: v2InstPluck, arpVol: 0.11,
    padInst: v2InstEPiano, padVol: 0.16,
    bassVol: 0.22,
    drumVol: 0.08,
    lead: 'C5 . F5 . A5 . G5 F5 E5 . G5 . C6 . . . D5 . F5 . A5 . G5 F5 G5 . . . . . . . '
        + 'C5 . F5 . A5 . C6 . Bb5 . A5 G5 A5 . F5 . G5 . A5 Bb5 A5 . G5 . F5 . . . . . . .',
    arp:  'F4 A4 C5 A4 F4 A4 C5 A4 E4 G4 C5 G4 E4 G4 C5 G4 D4 F4 A4 F4 D4 F4 A4 F4 C4 G4 Bb4 G4 C4 G4 Bb4 G4 '
        + 'F4 A4 C5 A4 F4 A4 C5 A4 D4 G4 Bb4 G4 C4 F4 A4 F4 D4 G4 Bb4 G4 C4 E4 G4 Bb4 F4 A4 C5 F5 C5 A4 F4 .',
    bass: 'F2 . . . C3 . . . A2 . . . E3 . . . D2 . . . A2 . . . C2 . . . G2 . . . '
        + 'F2 . . . A2 . . . Bb2 . . . F2 . . . G2 . . . C2 . . . F2 . C3 . F2 . . .',
    chords: {
      0: ['F3', 'A3', 'C4', 'E4'],
      8: ['A3', 'C4', 'E4', 'G4'],
      16: ['D3', 'F3', 'A3', 'C4'],
      24: ['C3', 'G3', 'Bb3', 'D4'],
      32: ['F3', 'A3', 'C4', 'E4'],
      40: ['Bb3', 'D4', 'F4', 'A4'],
      48: ['G3', 'Bb3', 'D4', 'F4'],
      52: ['C3', 'E3', 'G3', 'Bb3'],
      56: ['F3', 'A3', 'C4', 'F4']
    },
    drums: '. . . . H . . . . . . . H . . . . . . . H . . . . . . . H . . . '
         + 'K . . . H . . . . . . . H . . . K . . . H . . . . . . . H . . .'
  },

  // 2) 필드 모험: "에버랜드 대모험 행진곡" (C장조 · 124 BPM · 64스텝 8마디)
  field: {
    bpm: 124,
    leadInst: v2InstFlute, leadVol: 0.24,
    arpInst: v2InstPluck, arpVol: 0.13,
    padInst: v2InstEPiano, padVol: 0.13,
    bassVol: 0.24,
    drumVol: 0.16,
    lead: 'G5 . E5 G5 C6 . B5 A5 G5 . E5 . G5 . . . A5 . F5 A5 D6 . C6 B5 A5 . G5 . B5 . . . '
        + 'C6 . G5 A5 G5 . E5 G5 A5 . C6 . D6 . C6 B5 A5 . G5 F5 E5 . D5 . C5 . . . . . . .',
    arp:  'C4 E4 G4 E4 C4 E4 G4 E4 E4 G4 B4 G4 E4 G4 B4 G4 F4 A4 C5 A4 F4 A4 C5 A4 G4 B4 D5 B4 G4 B4 D5 B4 '
        + 'C4 E4 G4 E4 A4 C5 E5 C5 F4 A4 C5 A4 D4 F4 A4 F4 G4 B4 D5 B4 G4 B4 D5 F4 C4 E4 G4 C5 G4 E4 C4 .',
    bass: 'C3 . G2 . C3 . G2 . E2 . B2 . E2 . B2 . F2 . C3 . F2 . C3 . G2 . D3 . G2 . D3 . '
        + 'C3 . G2 . A2 . E2 . F2 . C3 . D2 . A2 . G2 . D3 . G2 . B2 . C3 . G2 . C3 . . .',
    chords: {
      0: ['C4', 'E4', 'G4'],
      8: ['E4', 'G4', 'B4'],
      16: ['F3', 'A3', 'C4'],
      24: ['G3', 'B3', 'D4'],
      32: ['C4', 'E4', 'G4'],
      36: ['A3', 'C4', 'E4'],
      40: ['F3', 'A3', 'C4'],
      44: ['D3', 'F3', 'A3'],
      48: ['G3', 'B3', 'D4'],
      56: ['C4', 'E4', 'G4']
    },
    drums: 'K . H . S . H . K . H K S . H . K . H . S . H . K . H K S . H H '
         + 'K . H . S . H . K . H K S . H . K . H . S . H . K . S . K . . .'
  },

  // 3) 광장 & 미니게임 & 쉼터: "보리와 산책 오후" (G장조 · 108 BPM · 64스텝 8마디)
  home: {
    bpm: 108,
    leadInst: v2InstEPiano, leadVol: 0.24,
    arpInst: v2InstBell, arpVol: 0.11,
    padInst: v2InstPluck, padVol: 0.12,
    bassVol: 0.22,
    drumVol: 0.12,
    lead: 'D5 . B5 . A5 . G5 . E5 . G5 . B5 . . . C6 . B5 A5 G5 . E5 . D5 . . . . . . . '
        + 'D5 . G5 . B5 . D6 . C6 . B5 A5 B5 . G5 . A5 . B5 A5 G5 . F#5 . G5 . . . . . . .',
    arp:  'G4 B4 D5 . G4 B4 D5 . E4 G4 B4 . E4 G4 B4 . C4 E4 G4 . C4 E4 G4 . D4 F#4 A4 . D4 F#4 A4 . '
        + 'G4 B4 D5 . B4 D5 G5 . C5 E5 G5 . B4 D5 G5 . A4 C5 E5 . D4 F#4 A4 . G4 B4 D5 G5 D5 B4 . .',
    bass: 'G2 . D3 . G2 . D3 . E2 . B2 . E2 . B2 . C3 . G2 . C3 . G2 . D3 . A2 . D3 . F#2 . '
        + 'G2 . D3 . B2 . G2 . C3 . G2 . G2 . D3 . A2 . E2 . D3 . A2 . G2 . D3 . G2 . . .',
    chords: {
      0: ['G3', 'B3', 'D4', 'F#4'],
      8: ['E3', 'G3', 'B3', 'D4'],
      16: ['C3', 'E3', 'G3', 'B3'],
      24: ['D3', 'F#3', 'A3', 'C4'],
      32: ['G3', 'B3', 'D4'],
      40: ['C3', 'E3', 'G3', 'B3'],
      48: ['A3', 'C4', 'E4'],
      52: ['D3', 'F#3', 'A3', 'C4'],
      56: ['G3', 'B3', 'D4']
    },
    drums: 'K . . H S . H . K . . H S . H . K . . H S . H . K . H . S . H . '
         + 'K . . H S . H . K . . H S . H . K . . H S . H . K . H . K . . .'
  },

  // 4) 보스전 · PvP · 레이드 · 타워: "결전의 시간" (D단조 · 148 BPM · 64스텝 8마디)
  boss: {
    bpm: 148,
    leadInst: v2InstBrass, leadVol: 0.24,
    arpInst: v2InstPluck, arpVol: 0.14,
    padInst: v2InstStrings, padVol: 0.16,
    bassVol: 0.28,
    drumVol: 0.24,
    lead: 'D5 . F5 . A5 . G5 F5 E5 . G5 . Bb5 . A5 . A5 . G5 F5 E5 . D5 . E5 . . . A4 . . . '
        + 'D5 . F5 . A5 . C6 . D6 . C6 Bb5 A5 . G5 F5 G5 . Bb5 . A5 . G5 E5 D5 . . . . . . .',
    arp:  'D4 A4 F4 A4 D4 A4 F4 A4 C4 G4 E4 G4 C4 G4 E4 G4 Bb3 F4 D4 F4 Bb3 F4 D4 F4 A3 E4 C#4 E4 A3 E4 G4 E4 '
        + 'D4 A4 F4 A4 F4 C5 A4 C5 G4 D5 Bb4 D5 F4 C5 A4 C5 G4 D5 Bb4 D5 A4 E5 C#5 E5 D4 F4 A4 D5 A4 F4 D4 .',
    bass: 'D2 D2 D3 D2 D2 D3 D2 D2 C2 C2 C3 C2 C2 C3 C2 C2 Bb1 Bb1 Bb2 Bb1 Bb1 Bb2 Bb1 Bb1 A1 A1 A2 A1 A1 A2 A1 A1 '
        + 'D2 D2 D3 D2 F2 F2 F3 F2 G2 G2 G3 G2 F2 F2 F3 F2 G2 G2 G3 G2 A2 A2 A2 G2 D2 D2 A2 D2 D2 . . .',
    chords: {
      0: ['D3', 'F3', 'A3'],
      8: ['C3', 'E3', 'G3'],
      16: ['Bb2', 'D3', 'F3'],
      24: ['A2', 'C#3', 'E3'],
      32: ['D3', 'F3', 'A3'],
      40: ['G3', 'Bb3', 'D4'],
      48: ['G3', 'Bb3', 'D4'],
      52: ['A3', 'C#4', 'E4'],
      56: ['D3', 'F3', 'A3', 'D4']
    },
    drums: 'K H S H K K S H K H S H K T S H K H S H K K S H K H S H T S T S '
         + 'K H S H K K S H K H S H K T S H K H S H K K S H K T S T K . . .'
  },

  // 5) 어두운 컷신 / 위기: "비구름과 밤의 속삭임" (A단조 · 78 BPM · 32스텝)
  dark: {
    bpm: 78,
    leadInst: v2InstBell, leadVol: 0.21,
    arpInst: v2InstPluck, arpVol: 0.08,
    padInst: v2InstStrings, padVol: 0.18,
    bassVol: 0.2,
    drumVol: 0.06,
    lead: 'E5 . . . C5 . B4 . A4 . . . . . . . F5 . . . E5 . D5 . E5 . . . . . . .',
    arp:  'A3 E4 . . C4 E4 . . F3 C4 . . E3 B3 . . D3 A3 . . F3 A3 . . E3 B3 . . E3 G#3 . .',
    bass: 'A2 . . . . . . . F2 . . . . . . . D2 . . . . . . . E2 . . . . . . .',
    chords: {
      0: ['A2', 'C3', 'E3'],
      8: ['F2', 'A2', 'C3'],
      16: ['D2', 'F2', 'A2'],
      24: ['E2', 'G#2', 'B2']
    },
    drums: 'T . . . . . . . . . . . . . . . T . . . . . . . . . . . . . . .'
  }
};

function v2ParseSong(s) {
  if (s._parsed) return s;
  s._lead = s.lead.trim().split(/\s+/);
  s._arp = s.arp.trim().split(/\s+/);
  s._bass = s.bass.trim().split(/\s+/);
  s._drums = s.drums.trim().split(/\s+/);
  s._len = s._lead.length;
  s._parsed = true;
  return s;
}

function playBgm(name) {
  if (!SND.ac) { SND.pending = name; return; }
  if (SND.songName === name && V2_AUDIO.track) return;
  const hadTrack = !!V2_AUDIO.track;
  SND.songName = name || '';
  const nextSong = name && V2_SONGS[name] ? v2ParseSong(V2_SONGS[name]) : null;
  const ac = SND.ac;
  const tok = ++V2_AUDIO.fadeToken;

  const startNext = () => {
    if (V2_AUDIO.fadeToken !== tok) return;
    V2_AUDIO.track = nextSong;
    SND.song = nextSong;
    V2_AUDIO.step = 0;
    if (SND.ac) V2_AUDIO.nextTime = SND.ac.currentTime + 0.05;
    if (SND.bgmG && SND.ac && nextSong) {
      const t2 = SND.ac.currentTime;
      SND.bgmG.gain.cancelScheduledValues(t2);
      SND.bgmG.gain.setValueAtTime(0.001, t2);
      SND.bgmG.gain.linearRampToValueAtTime(0.32, t2 + 0.32);
    }
  };

  if (!hadTrack) {
    startNext();
    return;
  }

  // 트랙 전환 시 부드러운 크로스페이드
  if (SND.bgmG) {
    const t = ac.currentTime;
    SND.bgmG.gain.cancelScheduledValues(t);
    SND.bgmG.gain.setValueAtTime(SND.bgmG.gain.value, t);
    SND.bgmG.gain.linearRampToValueAtTime(0.0005, t + 0.22);
  }
  setTimeout(startNext, nextSong ? 220 : 120);
}

function v2BgmTick() {
  const ac = SND.ac, s = V2_AUDIO.track;
  if (!ac || !s || !SND.on || ac.state !== 'running') {
    if (ac && s) V2_AUDIO.nextTime = ac.currentTime + 0.1;
    return;
  }
  const sd = 60 / s.bpm / 2; // 8분음표 스텝
  if (V2_AUDIO.nextTime < ac.currentTime - 0.5) V2_AUDIO.nextTime = ac.currentTime + 0.05;
  const dest = V2_AUDIO.bgmBus || SND.bgmG;

  while (V2_AUDIO.nextTime < ac.currentTime + 0.24) {
    const t = Math.max(ac.currentTime + 0.005, V2_AUDIO.nextTime);
    const idx = V2_AUDIO.step % s._len;

    // 1) 리드 멜로디 (연속 쉼표로 자연스러운 레가토 길이 계산)
    const mn = s._lead[idx];
    if (mn && mn !== '.') {
      let hold = 1;
      while (hold < 5 && s._lead[(idx + hold) % s._len] === '.') hold++;
      s.leadInst(v2NoteFreq(mn), sd * Math.min(hold, 3.6) * 0.92, s.leadVol, t, dest);
    }
    // 2) 아르페지오 / 리듬 반주
    const an = s._arp[idx];
    if (an && an !== '.') {
      s.arpInst(v2NoteFreq(an), sd * 1.35, s.arpVol, t, dest);
    }
    // 3) 코드 패드
    if (s.chords && s.chords[idx]) {
      v2PlayChord(s.chords[idx], s.padInst, sd * 6.8, s.padVol, t, dest);
    }
    // 4) 베이스
    const bn = s._bass[idx];
    if (bn && bn !== '.') {
      let bHold = 1;
      while (bHold < 4 && s._bass[(idx + bHold) % s._len] === '.') bHold++;
      v2InstBass(v2NoteFreq(bn), sd * Math.min(bHold, 3) * 0.88, s.bassVol, t, dest);
    }
    // 5) 어쿠스틱 드럼
    const dn = s._drums[idx];
    if (dn && dn !== '.') {
      v2InstDrum(dn, s.drumVol, t, dest);
    }

    V2_AUDIO.step++;
    V2_AUDIO.nextTime += sd;
  }
}

// ---------- V2 전용 23종 코지·찰진 효과음(SFX) ----------
function v2SfxNoise(dur, vol, delay, freq, type, freq2) {
  const ac = SND.ac; if (!ac) return;
  const t = ac.currentTime + (delay || 0);
  const src = ac.createBufferSource();
  src.buffer = v2NoiseBuffer(ac);
  const fl = ac.createBiquadFilter();
  fl.type = type || 'bandpass';
  fl.frequency.setValueAtTime(freq || 1400, t);
  if (freq2) fl.frequency.exponentialRampToValueAtTime(Math.max(60, freq2), t + dur);
  fl.Q.value = type === 'bandpass' ? 1.4 : 0.7;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
  src.connect(fl); fl.connect(g); g.connect(V2_AUDIO.sfxBus || SND.sfxG);
  src.start(t); src.stop(t + dur + 0.04);
}

function v2SfxTone(f1, f2, dur, type, vol, delay, lpfFreq) {
  const ac = SND.ac; if (!ac) return;
  const t = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'triangle';
  o.frequency.setValueAtTime(f1, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(25, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol || 0.16, t + 0.007);
  g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
  const dest = V2_AUDIO.sfxBus || SND.sfxG;
  if (lpfFreq) {
    const fl = ac.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = lpfFreq;
    o.connect(fl); fl.connect(g);
  } else {
    o.connect(g);
  }
  g.connect(dest);
  o.start(t); o.stop(t + dur + 0.04);
}

const V2_SFX = {
  // 부드러운 원목 마림바 탭 클릭
  ui: () => {
    const t = SND.ac.currentTime;
    v2InstBell(740, 0.055, 0.14, t, V2_AUDIO.sfxBus);
    v2SfxTone(520, 440, 0.04, 'triangle', 0.09, 0, 1800);
  },
  select: () => {
    const t = SND.ac.currentTime;
    v2InstBell(880, 0.065, 0.14, t, V2_AUDIO.sfxBus);
    v2SfxTone(660, 740, 0.045, 'sine', 0.08, 0.005);
  },
  pop: () => {
    v2SfxTone(360, 760, 0.085, 'sine', 0.17, 0);
    v2SfxTone(540, 960, 0.06, 'triangle', 0.08, 0.015, 2200);
  },
  ding: () => {
    const t = SND.ac.currentTime;
    v2InstBell(1046.5, 0.22, 0.2, t, V2_AUDIO.sfxBus);
    v2InstBell(1568, 0.36, 0.17, t + 0.07, V2_AUDIO.sfxBus);
  },
  coin: () => {
    const t = SND.ac.currentTime;
    v2InstBell(1318.5, 0.12, 0.16, t, V2_AUDIO.sfxBus);
    v2InstBell(1760, 0.24, 0.18, t + 0.055, V2_AUDIO.sfxBus);
  },
  eat: () => {
    const t = SND.ac.currentTime;
    v2SfxNoise(0.05, 0.14, 0, 1900, 'bandpass', 900);
    v2SfxNoise(0.05, 0.12, 0.07, 2200, 'bandpass', 1000);
    v2InstPluck(523.25, 0.14, 0.16, t + 0.06, V2_AUDIO.sfxBus);
    v2InstPluck(659.25, 0.14, 0.16, t + 0.12, V2_AUDIO.sfxBus);
    v2InstBell(783.99, 0.22, 0.16, t + 0.18, V2_AUDIO.sfxBus);
  },
  swing: () => {
    const j = 0.94 + Math.random() * 0.12;
    v2SfxNoise(0.09, 0.16, 0, 2400 * j, 'bandpass', 720 * j);
    v2SfxTone(340 * j, 160 * j, 0.07, 'sine', 0.06, 0);
  },
  punch: () => {
    const j = 0.94 + Math.random() * 0.12;
    v2SfxTone(165 * j, 58 * j, 0.09, 'sine', 0.28, 0);
    v2SfxNoise(0.065, 0.22, 0, 1100 * j, 'bandpass', 420);
  },
  hit: () => {
    const j = 0.94 + Math.random() * 0.12;
    v2SfxTone(230 * j, 95 * j, 0.075, 'triangle', 0.2, 0, 1200);
    v2SfxNoise(0.05, 0.15, 0, 1600 * j, 'bandpass', 700);
  },
  crit: () => {
    const t = SND.ac.currentTime;
    v2SfxTone(210, 62, 0.12, 'sine', 0.32, 0);
    v2SfxNoise(0.1, 0.25, 0, 2600, 'bandpass', 900);
    v2InstBell(1396.9, 0.22, 0.22, t + 0.01, V2_AUDIO.sfxBus);
    v2InstBell(2093, 0.28, 0.14, t + 0.035, V2_AUDIO.sfxBus);
  },
  hurt: () => {
    v2SfxTone(210, 74, 0.2, 'sawtooth', 0.16, 0, 750);
    v2SfxTone(145, 58, 0.18, 'sine', 0.22, 0.01);
  },
  // 포메라니안 보리 귀여운 2단 "멍! 멍!"
  bark: () => {
    const t = SND.ac.currentTime;
    for (const [d, f0, f1] of [[0, 660, 420], [0.13, 740, 470]]) {
      const ac = SND.ac;
      const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f0 * 0.85, t + d);
      o.frequency.exponentialRampToValueAtTime(f0, t + d + 0.025);
      o.frequency.exponentialRampToValueAtTime(f1, t + d + 0.095);
      fl.type = 'bandpass'; fl.Q.value = 2.6;
      fl.frequency.setValueAtTime(1450, t + d);
      fl.frequency.exponentialRampToValueAtTime(880, t + d + 0.095);
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.linearRampToValueAtTime(0.32, t + d + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + d + 0.11);
      o.connect(fl); fl.connect(g); g.connect(V2_AUDIO.sfxBus);
      o.start(t + d); o.stop(t + d + 0.13);
    }
  },
  smash: () => {
    v2SfxTone(145, 42, 0.22, 'sine', 0.38, 0);
    v2SfxTone(190, 58, 0.18, 'triangle', 0.2, 0, 800);
    v2SfxNoise(0.2, 0.34, 0, 780, 'lowpass', 190);
  },
  nag: () => {
    const t = SND.ac.currentTime;
    const notes = [784, 932, 880, 1046, 988];
    notes.forEach((f, i) => v2InstBell(f * (0.97 + Math.random() * 0.06), 0.065, 0.12, t + i * 0.042, V2_AUDIO.sfxBus));
  },
  flash: () => {
    const t = SND.ac.currentTime;
    v2SfxNoise(0.26, 0.22, 0, 4200, 'highpass', 1800);
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => v2InstBell(f, 0.35, 0.15, t + i * 0.035, V2_AUDIO.sfxBus));
  },
  gohome: () => {
    const t = SND.ac.currentTime;
    v2SfxTone(620, 290, 0.26, 'triangle', 0.18, 0, 1800);
    v2SfxTone(130, 46, 0.28, 'sine', 0.32, 0.12);
    v2SfxNoise(0.28, 0.26, 0.1, 450, 'lowpass', 140);
    v2InstBrass(261.6, 0.32, 0.15, t + 0.16, V2_AUDIO.sfxBus);
  },
  ult: () => {
    const t = SND.ac.currentTime;
    const job = typeof v2RealJob === 'function' ? v2RealJob() : '';
    if (job === 'bride') {
      // 새신부: 성당 하프 아르페지오 + 황금 웨딩벨 + 빛 폭발
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => v2InstBell(f, 0.55, 0.16, t + i * 0.085, V2_AUDIO.sfxBus));
      v2InstPluck(1046.5, 0.45, 0.14, t + 0.55, V2_AUDIO.sfxBus);
      v2InstBrass(523.25, 0.85, 0.18, t + 0.72, V2_AUDIO.sfxBus);
      v2SfxNoise(0.55, 0.18, 0.72, 2600, 'highpass', 900);
      return;
    }
    if (job === 'cheer') {
      // 응원단장: 야구장 오르간 차징 + 배트 강타 CRACK + 폭죽 폭발!
      [392, 493.88, 587.33, 783.99].forEach((f, i) => v2InstBrass(f, 0.18, 0.18, t + i * 0.11, V2_AUDIO.sfxBus));
      v2SfxNoise(0.14, 0.38, 0.56, 2200, 'bandpass', 600);
      v2SfxTone(180, 52, 0.45, 'sine', 0.42, 0.58);
      v2SfxNoise(0.75, 0.34, 0.82, 900, 'lowpass', 220);
      [1046.5, 1318.5, 1568].forEach((f, i) => v2InstBell(f, 0.4, 0.14, t + 0.85 + i * 0.09, V2_AUDIO.sfxBus));
      return;
    }
    if (job === 'fish') {
      // 낚시왕: 해일 파도 스웰 + 릴링 상승음 + 거대 물보라 임팩트!
      v2SfxNoise(0.65, 0.24, 0.04, 480, 'bandpass', 2400);
      [440, 554.37, 659.25, 880, 1108.7].forEach((f, i) => v2InstPluck(f, 0.24, 0.15, t + 0.1 + i * 0.08, V2_AUDIO.sfxBus));
      v2SfxTone(140, 46, 0.55, 'sine', 0.4, 0.65);
      v2SfxNoise(0.78, 0.32, 0.65, 1400, 'lowpass', 260);
      return;
    }
    if (job === 'career') {
      // 커리어우먼: 샤프 차임 + 결재 도장 쾅! + 브라스 화음
      [659.25, 880, 1318.5].forEach((f, i) => v2InstBell(f, 0.28, 0.15, t + i * 0.1, V2_AUDIO.sfxBus));
      v2SfxTone(165, 42, 0.36, 'sine', 0.48, 0.58);
      v2SfxNoise(0.22, 0.36, 0.58, 900, 'lowpass', 180);
      v2InstBrass(261.63, 0.78, 0.22, t + 0.62, V2_AUDIO.sfxBus);
      v2InstBrass(392.0, 0.78, 0.2, t + 0.62, V2_AUDIO.sfxBus);
      return;
    }
    if (job === 'dev') {
      // 개발자: 고속 키보드 타이핑 연타 + 신스 라이저 + 배포 베이스 드롭!
      for (let i = 0; i < 8; i++) v2SfxNoise(0.03, 0.16, 0.04 + i * 0.055, 3400 + (i % 3) * 600, 'bandpass', 2000);
      v2SfxTone(220, 880, 0.45, 'sawtooth', 0.12, 0.22, 2400);
      v2SfxTone(120, 36, 0.58, 'sine', 0.44, 0.66);
      [523.25, 783.99, 1046.5].forEach((f, i) => v2InstBell(f, 0.42, 0.15, t + 0.68 + i * 0.06, V2_AUDIO.sfxBus));
      return;
    }
    // 기본 희수(미전직): 드라마틱 멘헤라 차징 + 오케스트라 히트 + 잔향
    v2SfxTone(110, 330, 0.55, 'sawtooth', 0.14, 0, 1200);
    v2SfxNoise(0.55, 0.18, 0.05, 600, 'bandpass', 3200);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => v2InstBell(f, 0.45, 0.16, t + 0.18 + i * 0.11, V2_AUDIO.sfxBus));
    v2InstBrass(220, 0.9, 0.24, t + 0.62, V2_AUDIO.sfxBus);
    v2InstBrass(329.6, 0.9, 0.2, t + 0.62, V2_AUDIO.sfxBus);
    v2SfxTone(115, 38, 0.55, 'sine', 0.4, 0.62);
    v2SfxNoise(0.7, 0.32, 0.62, 720, 'lowpass', 180);
  },
  boss: () => {
    const t = SND.ac.currentTime;
    [0, 0.24, 0.48].forEach((d, i) => {
      v2InstBrass(i === 2 ? 110 : 98, 0.26, 0.24, t + d, V2_AUDIO.sfxBus);
      v2InstDrum('T', 0.32, t + d, V2_AUDIO.sfxBus);
    });
  },
  open: () => {
    const t = SND.ac.currentTime;
    [392, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
      v2InstPluck(f, 0.28, 0.16, t + i * 0.048, V2_AUDIO.sfxBus);
      if (i >= 3) v2InstBell(f, 0.4, 0.12, t + i * 0.048, V2_AUDIO.sfxBus);
    });
  },
  lvl: () => {
    const t = SND.ac.currentTime;
    // 기분 좋은 코지 JRPG 팡파레 (C - E - G - C - E + 화음 잔향)
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => {
      v2InstBell(f, 0.28 + (i === 4 ? 0.55 : 0), 0.18, t + i * 0.078, V2_AUDIO.sfxBus);
      v2InstBrass(f * 0.5, 0.22 + (i === 4 ? 0.5 : 0), 0.13, t + i * 0.078, V2_AUDIO.sfxBus);
    });
    v2PlayChord(['C4', 'E4', 'G4', 'B4', 'D5'], v2InstEPiano, 0.9, 0.22, t + 0.32, V2_AUDIO.sfxBus);
  },
  thunder: () => {
    v2SfxNoise(1.25, 0.44, 0, 320, 'lowpass', 70);
    v2SfxNoise(0.18, 0.28, 0.02, 2800, 'bandpass', 600);
    v2SfxTone(78, 34, 0.9, 'sine', 0.3, 0);
  },
  slam: () => {
    v2SfxTone(110, 34, 0.38, 'sine', 0.42, 0);
    v2SfxNoise(0.36, 0.38, 0, 420, 'lowpass', 110);
  },
  warn: () => {
    v2SfxTone(320, 240, 0.09, 'triangle', 0.14, 0, 1200);
    v2SfxTone(250, 190, 0.12, 'triangle', 0.14, 0.1, 1000);
  }
};

function sfx(n) {
  if (!SND.ac || !SND.on) return;
  if (SND.ac.state === 'suspended') SND.ac.resume().catch(() => {});
  if (n === 'hit' || n === 'punch') {
    const now = performance.now();
    if (now - SND.lastHit < 45) return;
    SND.lastHit = now;
  }
  try {
    const fn = V2_SFX[n];
    if (fn) fn();
  } catch (e) {}
}
