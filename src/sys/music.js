// ===================== 배경음악 악보 (12/24): 장마다 다른 노래 =====================
// 예전엔 5곡(가락 + 베이스 두 소리)뿐이라 41개 스테이지가 다 같은 노래였음 → 가락·화음·베이스·드럼으로 16곡.
// 옛 명곡(저작권 끝난 곡)을 게임 소리로: 2장 뱃노래 Drunken Sailor · 3장 비제 「카르멘」 투우사 행진곡 · 4장 멘델스존 결혼 행진곡 · 5장 브람스 자장가
//   · 6장 오펜바흐 캉캉 · 7장 슈베르트 「송어」 · 8장 자진모리 + 아리랑 · 9장 쇼팽 「강아지 왈츠」 · 할로윈 그리그 「산왕의 궁전에서」. 나머지는 우리 노래.
// 쓰는 법: 곡 = { bpm, q 한 박의 칸 수, b 한 마디의 칸 수, u 가락 길이 단위, r 반주, lead 가락 악기, parts, form }
//   가락 'E5:2 G5 .:3 C#6|…' = 음이름·길이(칸 × u, 안 쓰면 1), '.' 쉼, '|' 마디(길이는 테스트가 셈) · 화음 'C|Am:8 G7:8|Ab7/C' (안 쓰면 한 마디)
//   form = 순서. ['A', { har: 1 }] 처럼 그때만 바꿀 것(har 화음 가락 · r 반주 · lead · o 옥타브 · bpm · tr 조옮김 · v 가락 크기 · m: '' 가락 없이)
// 반주 RH: bass 1 3 5 8(으뜸·셋째·다섯째·옥타브) · comp x(화음) 1~4(펼친 화음) · k 킥 s 스네어 h 하이햇 o 열린 하이햇 c 손뼉 w 나무 t 북
const RH = {
  pop: { bass: '1...5.1.1...5.8.', comp: '..x...x...x...x.', k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  drive: { bass: '1.1.8.1.1.1.8.5.', comp: '1.2.3.2.1.2.3.4.', k: 'x...x...x...x...', s: '....x.......x..x', h: '..x...x...x...x.' },
  soft: { bass: '1.......5.......', comp: '1.2.3.4.3.2.3.2.' },
  bounce: { bass: '1...5...1...5...', comp: '..x...x...x...x.', k: 'x.......x.......', w: '....x.......x.x.', h: '..x...x...x...x.' },
  shanty: { bass: '1...5...1...5...', comp: '..x...x...x...x.', k: 'x.......x.......', c: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' },
  shantyB: { bass: '1.1.5.5.1.1.5.8.', comp: '1.2.3.2.1.2.3.4.', k: 'x...x...x...x...', c: '....x.......x...', s: '..............xx', h: '..x...x...x...x.' },
  rock: { bass: '1.11.1.11.11.151', comp: 'x.....x.....x...', k: 'x..x..x.x..x....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  rock2: { bass: '1.1.1.1.1.1.5.8.', comp: '1234321212343212', k: 'x.x...x.x.x...x.', s: '....x.......x.xx', h: 'x.x.x.x.x.x.x.x.' },
  half: { bass: '1.......1.....5.', comp: 'x...............', k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...' },
  sneak: { bass: '1...5...1...5...', w: '..x...x...x...x.' },
  sneak2: { bass: '1...5...1...5...', comp: '..x...x...x...x.', k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.' },
  grand: { bass: '1...5...1...5...', comp: 'x...x...x...x...', k: 'x.......x.......', s: '....x..x....x.xx', h: '....x.......x...' },
  bossa: { bass: '1..5..1.1..5..1.', comp: '..x..x....x..x..', k: 'x.....x.x.....x.', w: 'x..x..x...x..x..', h: 'x.x.x.x.x.x.x.x.' },
  low: { bass: '1...1...1...1...' },
  march: { bass: '1...5...', comp: '..x...x.', k: 'x.......', s: '....x.x.', h: '..x...x.' },
  marchB: { bass: '1...5...', comp: 'x..xx.x.', k: 'x...x...', s: '..x.x.xx', c: '....x...' },
  gallop: { bass: '1...5...', comp: '..x...x.', k: 'x...x...', s: '..x...xx', h: 'x.x.x.x.' },
  stroll: { bass: '1...5...', comp: '..1.3.2.', k: 'x.......', h: '..x...x.', w: '....x...' },
  strollB: { bass: '1...5.1.', comp: '1.2.3.2.', k: 'x.....x.', s: '....x...', h: 'x.x.x.x.' },
  waltz: { bass: '1...........', comp: '....x...x...', k: 'x...........', h: '....x...x...' },
  waltzB: { bass: '1.....5.....', comp: '1.2.3.4.3.2.', k: 'x.....x.....', s: '....x...x...', h: 'x.x.x.x.x.x.' },
  lull: { bass: '1...5...5...', comp: '1.2.3.4.3.2.' },
  jajin: { bass: '1..5..1..5..', comp: '1.2.3.2.1.2.', t: 'x..x..x..x..', w: '........x.x.', h: 'x.xx.xx.xx.x' },
  jajinB: { bass: '1..1..5..1..', comp: 'x.....x.....', k: 'x..x..x..x..', t: 'x..x..x.xx..', w: '..x..x..x.xx', h: 'x.xx.xx.xx.x' },
  semachi: { bass: '1..5..', comp: '1.2.3.', t: 'x..x.x', h: 'x.x.x.' }
};
const V = (o) => o;
/** 우리 노래(예전 「field」 가락) — 로비 · 1장 · 10장이 나눠 씀 */
const MAIN = {
  A: { ch: 'C|Am|Dm|G:8 C:8|C|F|G|C', m: 'E5:2 G5:2 C6:2 G5:2|A5:2 G5 E5 G5:4|F5:2 A5:2 D6:2 A5:2|G5:2 F5 D5 E5:4|E5:2 G5:2 C6:2 E6:2|D6:2 C6 A5 C6:4|B5:2 G5:2 D6:2 B5:2|C6:2 G5:2 C6:4' },
  B: { ch: 'F|G|Em|Am|F|G|C|G7', m: 'A5:3 B5 C6:2 A5:2|B5:3 A5 G5:2 D5:2|G5:3 A5 B5:2 G5:2|C6:4 E5:2 A5:2|F5:2 A5:2 C6:2 F6:2|E6:2 D6:2 B5:2 G5:2|C6 B5 C6 D6 E6:2 C6:2|G5:6 .:2' },
  C: { ch: 'C|G|Am|Em|F|C|Dm:8 G7:8|G7', m: 'G5 . E5 . C5 . E5 .|D5 . B4 . G4 . B4 .|C5 . A4 . E5 . C5 .|B4 . G4 . E5:4|A5 . F5 . C5 . F5 .|G5 . E5 . C5 . E5 .|D5 F5 A5 C6 B5:2 A5:2|G5:6 .:2' },
  D: { ch: 'F|G|Em|Am|Dm|G|C|C', m: 'A5:4 C6:2 A5:2|B5:6 G5:2|G5:3 B5 E6:4|D6:2 C6:2 A5:4|F5:3 A5 D6:4|C6:2 B5:2 G5:2 B5:2|C6:8|.:2 G5:2 A5:2 B5:2' }
};
export const SONGS = {
  // 로비: 우리 노래를 천천히
  title: V({ bpm: 104, u: 2, r: 'soft', lead: 'bell', parts: MAIN, form: ['A', ['A', { r: 'bounce', lead: 'flute' }], ['B', { r: 'bounce', lead: 'flute' }], ['C', { r: 'soft' }], ['A', { r: 'bounce', lead: 'flute', har: 1 }]] }),
  // 1장 놀이공원
  f1: V({ bpm: 132, u: 2, r: 'pop', lead: 'pulse', parts: MAIN, form: ['A', ['A', { har: 1 }], 'B', ['A', { r: 'drive', har: 1 }], ['C', { r: 'bounce', lead: 'bell', o: 1 }], ['B', { r: 'drive', har: 1 }]] }),
  // 2장 바다낚시터: 뱃노래 「Drunken Sailor」
  f2: V({ bpm: 118, r: 'shanty', lead: 'acc', parts: {
    A: { ch: 'Dm|C|Dm|C:8 Dm:8', m: 'A4:2 A4 A4 A4:2 A4 A4 A4:2 D4:2 F4:2 A4:2|G4:2 G4 G4 G4:2 G4 G4 G4:2 C4:2 E4:2 G4:2|A4:2 A4 A4 A4:2 A4 A4 A4:2 B4:2 C5:2 D5:2|C5:2 A4:2 G4:2 E4:2 D4:4 D4:4' },
    H: { ch: 'Dm|C|Dm|C:8 Dm:8', m: 'A5:6 A5:2 A5:2 D5:2 F5:2 A5:2|G5:6 G5:2 G5:2 C5:2 E5:2 G5:2|A5:6 A5:2 A5:2 B5:2 C6:2 D6:2|C6:2 A5:2 G5:2 E5:2 D5:4 D5:4' },
    B: { ch: 'F|C|Dm|Am|F|C|Bb:8 C:8|Dm', m: 'C5:4 A4:2 C5:2 F5:6 E5:2|E5:4 C5:2 G4:2 C5:8|D5:4 A4:2 D5:2 F5:6 G5:2|E5:2 F5:2 E5:2 C5:2 A4:8|A5:4 G5:2 F5:2 C5:6 F5:2|G5:4 E5:2 C5:2 G5:8|F5:2 A5:2 G5:2 F5:2 E5:2 G5:2 E5:2 C5:2|D5:12 .:4' }
  }, form: ['A', ['A', { har: 1 }], 'H', ['H', { r: 'shantyB', har: 1 }], ['B', { r: 'shantyB', lead: 'flute' }], ['A', { o: 1, r: 'shantyB' }], ['H', { r: 'shantyB', har: 1 }]] }),
  // 3장 야구장: 비제 「카르멘」 서곡
  f3: V({ bpm: 120, b: 8, r: 'march', lead: 'brass', parts: {
    A: { ch: 'A|A|A|E|D|D|Bm|E|A|A|A|E|C|C|E|E7:4 A:4', m: 'A5:2 A5 A5 A5 E5 D5 E5|A5:2 A5 A5 A5 B5 C#6 B5|A5:2 A5 A5 B5 A5 G#5 A5|B5:6 A#5 B5|D6:2 D6 D6 D6 A5 G5 A5|D6:2 D6 D6 D6 E6 F#6 E6|D6:2 D6 C#6 B5:2 B5 A5|G#5:6 F#5 G#5|A5:2 A5 A5 A5 E5 D5 E5|A5:2 A5 A5 A5 B5 C#6 B5|A5:2 A5 A5 B5 A5 G#5 A5|B5:6 A#5 B5|E6:2 E6 E6 E6 D6 C6 D6|E6:2 E6 E6 E6 D6 C6 D6|E6:2 E5 F#5 G#5:2 E5 C#6|B5:4 A5:2 .:2' },
    B: { ch: 'F#m|C#|F#m|C#|F#m|C#|F#m|C#|D:4 E:4|F#m:4 D:4|E|E7', m: 'C#5:2 F#5:2 C#5:2 B4:2|A4:2 G#4 F#4 G#4:2 C#4:2|F#4:2 G#4:2 A4:2 C#5:2|E#5:2 D#5 E#5 C#5:2 C#4:2|C#5:2 F#5:2 C#5:2 B4:2|A4:2 G#4 F#4 G#4:2 C#4:2|F#4:2 G#4:2 A4:2 C#5:2|E#5:2 D#5 E#5 C#5:2 .:2|D5 D5 D5:2 E5 E5 E5:2|F#5 F#5 F#5:2 D5 D5 D5:2|G#5:2 G#5 G#5 G#5:2 G#5 G#5|G#5 A5 B5 C#6 D6 E6 F#6 G#6' },
    C: { ch: 'F|F|F|F|Gm:4 C7:4|F|Dm:4 G7:4|C|C7|C7|F|F|Am|Am:4 E:4|Am|A7|Dm:4 G7:4|Gm|Gm:4 C7:4|F', m: 'C5:4 D5:3 C5|A4:4 A4:4|A4:3 G4 A4:3 Bb4|A4:8|Bb4:4 G4:3 C5|A4:8|F4:4 D4:3 G4|C4:8|G4:8|G4:2 D5:2 C5:2 Bb4:2|A4:2 G4:2 A4:2 Bb4:2|A4:8|E4:4 A4:4|A4:4 G#4:3 B4|E5:8|E5:8|E5:2 D5:2 C5:2 D5:2|G4:2 A4:2 Bb4:4|Bb4:2 A4:2 F4:2 D5:2|C5:8' }
  }, form: ['A', ['A', { r: 'marchB', har: 1 }], ['B', { lead: 'pulse' }], ['A', { r: 'marchB', har: 1 }], ['C', { lead: 'horn' }], ['C', { o: 1, lead: 'brass', r: 'marchB' }]] }),
  // 4장 결혼 준비: 멘델스존 결혼 행진곡
  f4: V({ bpm: 142, r: 'grand', lead: 'brass', parts: {
    I: { ch: 'C|C', m: 'C5:8 .:4 C5:4/3 C5:4/3 C5:4/3|E5:4 E5:4/3 E5:4/3 E5:4/3 G5:4 G5:4/3 G5:4/3 G5:4/3' },
    A: { ch: 'F#0:8 B7:8|B7:4 Em:4 Dm:8|C:8 G7:8|C|F#0:8 B7:8|B7:4 Em:4 Dm:8|C:12 G7:4|G7:8 C:8', m: 'C6:8 B5:6 F#5:2|A5:4 G5:4 F5:4 D5:4|C5:8 D5:4 G4:3 D5|E5:4 .:6 C5:2 E5:2 G5:2|C6:8 B5:6 F#5:2|A5:4 G5:4 F5:4 D5:4|C5:8 E5:4 D5:3 E5|D5:8 C5:4 .:4' },
    B: { ch: 'C|C:4 G7:12|C|C:4 G7:12|C|Am7:8 Dm:4 Am:4|D7|G', m: 'C6:8 C6:6 C6:2|E6:4 D6:4 B5:4 G5:4|G5:6 C6:2 C6:6 E6:2|E6:4 D6:4 B5:4 G5:4|G5:6 E6:2 E6:6 G6:2|G6:8 F6:4 E6:4|D6:4 C#6:3 E6 D6:4 A5:3 C6|B5:4 G5:4 A5:4 B5:4' },
    C: { ch: 'G|G:8 C:8|G:8 C:8|G|D7|D7|G|G7', m: 'G5:7 B5 B5:7 D6|D6:7 G6 G6:7 E6|D6:7 E6 E6:7 C6|B5:7 D6 D6:7 B5|A5:7 D6 D6:7 B5|A5:8 .:4 A5:3 B5|G5:8 .:4 G5:4/3 G5:4/3 G5:4/3|G5:4 G5:4/3 G5:4/3 G5:4/3 G5:4 G5:4/3 G5:4/3 G5:4/3' }
  }, form: ['I', 'A', ['B', { har: 1 }], ['A', { r: 'drive', har: 1 }], ['C', { r: 'bounce', lead: 'pulse', o: -1 }], ['A', { r: 'drive', lead: 'bell' }], ['B', { r: 'drive', har: 1 }], ['A', { har: 1 }]] }),
  // 5장 어린 시절의 꿈: 브람스 자장가 + 꿈이 이상해지는 가락
  f5: V({ bpm: 138, b: 12, r: 'lull', lead: 'box', parts: {
    I: { ch: 'Eb|Eb', m: '.:12|.:8 G4:2 G4:2' },
    A: { ch: 'Eb|Eb|Eb|Eb:4 Bb7:8|Bb7|Bb7|Bb7|Eb|Ab|Eb|Bb7|Eb|Ab|Eb|Bb7|Eb', m: 'Bb4:6 G4:2 G4:4|Bb4:4 .:4 G4:2 Bb4:2|Eb5:4 D5:6 C5:2|C5:4 Bb4:4 F4:2 G4:2|Ab4:4 F4:4 F4:2 G4:2|Ab4:4 .:4 F4:2 Ab4:2|D5:2 C5:2 Bb4:4 D5:4|Eb5:4 .:4 Eb4:2 Eb4:2|Eb5:8 C5:2 Ab4:2|Bb4:8 G4:2 Eb4:2|Ab4:4 Bb4:4 C5:4|Bb4:4 .:4 Eb4:2 Eb4:2|Eb5:8 C5:2 Ab4:2|Bb4:8 G4:2 Eb4:2|Ab4:4 G4:4 F4:4|Eb4:8 G4:2 G4:2' },
    B: { ch: 'Cm|Ab|Fm|G7|Cm|Ab|Fm:8 G7:4|Cm', m: 'C5:4 D5:4 Eb5:4|C5:8 Ab4:4|F5:4 Eb5:4 C5:4|B4:8 G4:4|C5:4 Eb5:4 G5:4|Ab5:8 Eb5:4|F5:4 Ab5:4 B4:4|C5:8 G4:2 G4:2' }
  }, form: ['I', ['A', { o: 1 }], ['B', { r: 'waltzB', lead: 'pulse' }], ['B', { r: 'waltzB', lead: 'bell', har: 1, o: 1 }], ['A', { r: 'waltzB', o: 1, har: 1 }]] }),
  // 6장 신혼여행: 오펜바흐 캉캉 (분 단위 계획표)
  f6: V({ bpm: 150, b: 8, u: 2, r: 'gallop', lead: 'pulse', parts: {
    A: { ch: 'D|A7|A7|D|A7|A7|D|A7|D|A7|A7|D|A7|A7|D:4 A7:4|D', m: 'D5:4|E5 G5 F#5 E5|A5:2 A5:2|A5 B5 F#5 G5|E5:2 E5:2|E5 G5 F#5 E5|D5 D6 C#6 B5|A5 G5 F#5 E5|D5:4|E5 G5 F#5 E5|A5:2 A5:2|A5 B5 F#5 G5|E5:2 E5:2|E5 G5 F#5 E5|D5 A5 E5 F#5|D5:2 .:2' },
    B: { ch: 'G|G|D7|G|C|G|D7|G|G|G|D7|G|C|G:4 E7:4|A7|A7', m: 'B5:2 G5:2|D5:2 G5:2|A5 B5 C6 A5|B5:4|E6:2 C6:2|B5:2 G5:2|A5 B5 A5 F#5|G5:4|B5:2 G5:2|D5:2 G5:2|A5 B5 C6 A5|B5:4|E6 D6 C6 E6|D6:2 B5:2|A5 G#5 A5 B5|A5 G5 F#5 E5' },
    C: { ch: 'Em|Em|B7|Em|C|Am|B7|B7|Em|Am|D7|G|C|Am|A7|A7', m: 'E6:2 B5:2|C6 B5 A5 G5|F#5:2 A5:2|G5 F#5 E5:2|C6:2 E6:2|C6 B5 A5 C6|B5:2 A5 G5|F#5:4|G5:2 B5:2|C6 B5 A5 E5|F#5:2 D6:2|B5 A5 G5:2|E5:2 G5:2|C6 B5 A5 G5|E5 F#5 G5 A5|B5 A5 G5 E5' }
  }, form: ['A', ['A', { har: 1 }], 'B', ['A', { har: 1, r: 'marchB' }], ['C', { lead: 'acc', r: 'march' }], ['B', { har: 1 }], ['A', { har: 1, lead: 'brass', r: 'marchB' }]] }),
  // 7장 신혼집: 슈베르트 「송어」 (세탁기 다 되면 나는 그 노래)
  f7: V({ bpm: 116, b: 8, r: 'stroll', lead: 'flute', tr: -1, parts: {
    I: { ch: 'Db|Db', m: '.:8|.:6 Ab4:2' },
    A: { ch: 'Db|Db|Ab7|Db|Db|Db|Eb7|Ab|Ab7|Db|Ab7|Db|Gb|Db|Ab7|Db|Gb|Db|Ab7|Db', m: 'Db5:2 Db5:2 F5:2 F5:2|Db5:4 Ab4:2 Ab4:2|Ab4:3 Ab4 Eb5 Db5 C5 Bb4|Ab4:4 .:2 Ab4:2|Db5:2 Db5:2 F5:2 F5:2|Db5:4 Ab4:2 Db5:2|C5:2 Bb4 C5 Db5:2 G4:2|Ab4:4 .:2 Ab4:2|C5:2 C5:2 Db5 C5 Bb4 C5|Db5:4 Ab4:2 Db5:2|C5:2 C5:2 C5 Gb5 Eb5 C5|Db5:6 Db5:2|Bb4:2 Bb4:2 Bb4:2 Db5:2|Db5:4 Ab4:2 Ab4:2|Ab4:3 Ab4 Eb5:2 C5:2|Db5:6 Db5:2|C5 Bb4 Bb4:2 Bb4 Db5 C5 Eb5|Db5:4 Ab4:2 Ab4:2|Ab4:3 Ab4 Eb5:2 C5:2|Db5:4 .:2 Ab4:2' },
    B: { ch: 'F7|Bbm|F7|Bbm|Gb|Eb7|Bbm|Eb7|Ab|Db:4 Ab7:4|Bbm|Eb7|Db:4 Ab7:4|Db', m: 'F4:2 F4:2 F4:2 C5:2|Db5:4 Bb4:2 .:2|.:2 F4:2 F4:3 C5|Db5:4 .:4|.:2 Db5:2 Db5:2 Db5:2|Db5:2 Db5:2 Db5:2 Db5:2|Db5:4 Bb4:2 .:1 Bb4|Eb5:5 Bb4 G4 Eb4|C5:4 .:2 Ab4:2|Db5:3 Db5 C5:3 C5|F5:2 Bb4:2 .:2 Bb4:2|Eb5:4 Eb5:2 E5:2|F5:2 Db5:2 C5:2 Eb5:2|Db5:4 .:2 Ab4:2' }
  }, form: ['I', ['A', { o: 1 }], ['A', { o: 1, r: 'strollB', har: 1, lead: 'pulse' }], ['B', { r: 'strollB', lead: 'acc', o: 1 }], ['A', { o: 1, r: 'strollB', har: 1, lead: 'bell' }]] }),
  // 8장 명절: 자진모리 + 아리랑
  f8: V({ bpm: 112, q: 3, b: 12, r: 'jajin', lead: 'reed', parts: {
    A: { ch: 'G|G:6 D:6|Em|G|G|Em|D|G', m: 'G5:2 A5 G5:2 E5 D5:3 E5:3|G5:2 G5 A5:2 B5 A5:6|B5:2 A5 G5:2 E5 G5:2 E5 D5:3|E5:2 D5 E5:2 G5 G5:6|D6:3 B5:3 A5:2 B5 D6:3|B5:2 A5 G5:2 A5 B5:6|A5:2 B5 A5:2 G5 E5:3 D5:3|E5:2 G5 A5:2 G5 G5:6' },
    B: { ch: 'Em|Em|D|G|Em|Em|D|G', m: 'E6:3 D6:3 B5:3 D6:3|E6:2 D6 B5:2 A5 B5:6|A5:2 B5 D6:2 B5 A5:2 G5 A5:3|B5:3 G5:3 D5:6|E5:2 G5 E5:2 G5 A5:2 B5 A5:3|G5:2 E5 D5:2 E5 G5:6|A5:2 A5 B5:2 A5 D6:2 B5 A5:3|G5:6 .:6' },
    R: { b: 6, ch: 'G|G|Em|G|G|D:3 Em:3|D:3 G:3|G|G|Em|Em|G|G|D:3 Em:3|D:3 G:3|G', m: 'D5:3 E5 D5 E5|G5:3 A5 G5 A5|B5:2 A5 B5 G5 E5|D5:3 E5 D5 E5|G5:3 A5 G5 A5|B5 A5 G5 E5 D5 E5|G5:3 A5 G5:2|G5:6|D6:4 D6:2|D6:2 B5:2 A5:2|B5:2 A5 B5 G5 E5|D5:3 E5 D5 E5|G5:3 A5 G5 A5|B5 A5 G5 E5 D5 E5|G5:3 A5 G5:2|G5:6' }
  }, form: ['A', ['A', { r: 'jajinB', har: 1 }], 'B', ['A', { r: 'jajinB' }], ['R', { r: 'semachi', lead: 'daegeum' }], ['R', { r: 'semachi', lead: 'reed', har: 1 }], ['B', { r: 'jajinB', har: 1 }]] }),
  // 9장 보리의 비밀 외출: 쇼팽 「강아지 왈츠」 (제 꼬리를 쫓는 강아지)
  f9: V({ bpm: 206, b: 12, r: 'waltz', lead: 'pluck', parts: {
    A: { ch: 'Db|Db|Db|Db|Db|Db|Db|Db|Ab7|Ab7|Ab7|Ab7|Db|Db|Db|Db|Ab7|Ab7|Ab7|Ab7', u: 2, m: 'Ab4:2 G4 Ab4 C5 Bb4|G4 Ab4 Bb4 Ab4 C5 Bb4|G4 Ab4 C5 Bb4 G4 Ab4|C5 Bb4 G4 Ab4 C5 Bb4|G4 Ab4 C5 Bb4 G4 Ab4|C5 Bb4 G4 Ab4 C5 Bb4|G4 Ab4 C5 Bb4 G4 Ab4|Bb4 C5 Db5 Eb5 F5 Gb5|Bb5:3 Ab5 Gb5 F5|F5 Eb5 Eb5 D5 Eb5:2|Bb5:3 Ab5 Gb5 F5|F5 Eb5 D5 Eb5 F5 Bb4|G4 Ab4 C5 Bb4 G4 Ab4|C5 Bb4 G4 Ab4 C5 Bb4|G4 Ab4 C5 Bb4 G4 Ab4|Bb4 C5 Db5 Eb5 F5 Gb5|Bb5:3 Ab5 Gb5 F5|F5 Eb5 Eb5 D5 Eb5:2|Bb5:3 Ab5 Gb5 F5|Eb5 F5 Eb5 D5 Eb5 E5' },
    B: { ch: 'F7/A|Bbm|Ab7/C|Db|Ebm7/Gb|Db/Ab|Ab7|Db|F7/A|Bbm|Ab7/C|Db|Ebm7/Gb|Db/Ab|Ab7|Db', u: 2, m: 'F5:2/3 Gb5:2/3 F5:2/3 E5 F5 Ab5 Gb5|F5 Gb5 F5 E5 F5 Bb5|Ab5:2/3 Bb5:2/3 Ab5:2/3 G5 Ab5 C6 Bb5|Ab5 Bb5 Ab5 G5 Ab5 Db6|C6 Bb5 Ab5 Gb5 F5 Eb5|Db5 C5 Bb4 Ab4 Gb4 F4|Eb4 Db4 C4 Eb4 Bb4 Ab4|G4 Ab4 Bb4 C5 Db5 Eb5|F5:2/3 Gb5:2/3 F5:2/3 E5 F5 Ab5 Gb5|F5 Gb5 F5 E5 F5 Bb5|Ab5:2/3 Bb5:2/3 Ab5:2/3 G5 Ab5 C6 Bb5|Ab5 Bb5 Ab5 G5 Ab5 F6|Eb6 Db6 C6 Bb5 Ab5 Gb5|F5 Eb5 Db5 C5 Bb4 Ab4|A4 C5 Bb4 F4 Gb4 C4|Db4:2 .:2 Ab4:2' },
    C: { ch: 'Ab7|Ab7|Db|Db|Ab7|Ab7|Db|Db|Ab7|Ab7|Db|Db|Fm|C7|F|Bbm:8 Ab7:4', m: 'Ab4:8 Eb4:4|Ab4:8 E4:4|Ab4:8 F4:4|F5:8 F5:4|F5:8 Bb4:4|F5:8 C5:4|Eb5:8 Db5:4|C5:3 Eb5:3 Db5:3 Bb4:3|Ab4:8 Eb4:4|Ab4:8 E4:4|Ab4:8 F4:4|F5:12|C5:4 B4:4 C5:4|Ab5:4 Bb4:4 G5:4|A4:4 Gb5:4 Ab4:4|F5:4 F4:4 Bb4:4' }
  }, form: ['A', 'B', ['B', { r: 'waltzB', lead: 'pulse' }], ['C', { lead: 'flute', o: 1 }], ['A', { r: 'waltzB' }], ['B', { r: 'waltzB', lead: 'pulse' }]] }),
  // 10장 에버랜드, 이번엔 셋이서: 1장 노래가 활짝 핀 것
  f10: V({ bpm: 138, u: 2, r: 'drive', lead: 'pulse', tr: 2, parts: MAIN, form: [['A', { r: 'soft', lead: 'bell' }], ['A', { har: 1 }], ['D', { r: 'pop', lead: 'horn' }], ['B', { har: 1 }], ['C', { r: 'bounce', lead: 'box', o: 1 }], ['D', { har: 1 }], ['A', { har: 1, lead: 'brass' }]] }),
  // 11장 제주 수사: 살금살금 탐정 가락(A) → 바람 부는 언덕(B) → 섬 나들이(C), 새로 만든 노래
  f11: V({ bpm: 132, u: 2, r: 'bossa', lead: 'flute', parts: {
    A: { ch: 'Am|Am|Dm|E7|Am|F|B7:8 E7:8|Am', m: 'A4:2 C5 E5 G5:2 F#5 E5|A5:3 G5 E5:2 C5:2|D5:2 F5 A5 C6:2 B5 A5|G#5:3 B5 E5:4|A4:2 C5 E5 G5:2 A5 G5|F5:3 E5 C5:2 A4:2|B4 D#5 F#5 A5 G#5:2 E5:2|A5:2 .:2 A4:2 .:2' },
    B: { ch: 'F|G|C|Am|F|G|E7|Am', m: 'C6:3 A5 F5:2 A5:2|B5:3 G5 D5:2 G5:2|E6:3 D6 C6:2 G5:2|A5:6 E5 G5|A5:2 C6:2 F6:2 E6 D6|D6:2 B5:2 G5:2 B5:2|E6:3 D6 B5:2 G#5:2|A5:6 .:2' },
    C: { ch: 'C|F|C|G|Am|F|G|C', m: 'G5 G5 E5 G5 C6:2 G5:2|A5 A5 F5 A5 C6:4|E6 D6 C6 G5 E5:2 G5:2|D6:3 C6 B5:4|C6 B5 A5 E5 A5:2 C6:2|F6:2 E6 D6 C6:2 A5:2|B5 C6 D6 G5 F6:2 D6:2|C6:6 .:2' }
  }, form: [['A', { r: 'sneak', lead: 'box' }], 'A', ['B', { har: 1 }], ['C', { r: 'pop', lead: 'pulse' }], ['A', { r: 'drive', lead: 'pulse' }], ['B', { r: 'drive', har: 1, lead: 'horn' }]] }),
  // 12장 캠핑장: 오빠가 1절까지밖에 모르는 콧노래(A) → 모닥불(B) → 밤 숲길(C), 새로 만든 노래
  f12: V({ bpm: 126, u: 2, r: 'pop', lead: 'whistle', parts: {
    A: { ch: 'G|Em|C|D|G|Em|C:8 D:8|G', m: 'D5:3 G5 B5:2 A5:2|G5:6 E5:2|E5:3 G5 C6:2 B5:2|A5:6 .:2|D5:3 G5 B5:2 D6:2|B5:4 G5:2 E5:2|C6:2 B5 A5 A5:2 F#5:2|G5:6 .:2' },
    B: { ch: 'C|G|Am|D|C|B7|Em|A7:8 D7:8', m: 'E6:3 D6 C6:2 E5:2|D6:3 B5 G5:4|C6:2 A5 C6 E6:2 C6:2|A5:4 F#5:2 A5:2|E6:2 G6:2 E6:2 C6:2|D#6:3 B5 F#5:2 B5:2|E6:2 B5:2 G5:2 B5:2|C#6:2 E6:2 C6:2 F#5:2' },
    C: { ch: 'Em|Am|B7|Em|Em|F|B7|Em', m: 'E5:2 . G5 F#5:2 E5:2|A5:2 . C6 B5:2 A5:2|F#5:2 A5 B5 D#5:4|E5:4 .:4|B5:2 . E6 D6:2 B5:2|C6:3 A5 F5:2 A5:2|B5 A5 F#5 A5 D#5:2 F#5:2|E5:4 .:4' }
  }, form: [['A', { r: 'soft' }], ['A', { har: 1, lead: 'pluck' }], ['B', { r: 'bounce', lead: 'flute' }], ['C', { r: 'sneak', lead: 'box' }], ['A', { r: 'drive', lead: 'pulse', har: 1 }], ['B', { r: 'drive', har: 1, lead: 'horn' }]] }),
  // 스테이지 보스 (예전 가락 그대로 + 새 마디)
  boss: V({ bpm: 168, u: 2, r: 'rock', lead: 'pulse', parts: {
    A: { ch: 'Am|F|G|E|Am|F|G|E7', m: 'A4 C5 E5 A5 G5 E5 C5 E5|F4 A4 C5 F5 E5 C5 A4 C5|G4 B4 D5 G5 F5 D5 B4 D5|E5:2 E5:2 G#5:2 B5:2|A5:2 E5:2 C6:2 B5 A5|F5:2 A5:2 C6:2 D6:2|E6:2 D6 C6 B5 G5 B5 D6|E6:4 E6:4' },
    B: { ch: 'Dm|Am|Bb|E|Dm|Am|F:8 E7:8|E7', m: 'D6:3 C6 A5:2 F5:2|E5:3 A5 C6:4|Bb5:3 A5 F5:2 D5:2|G#5:4 B5:4|A5:2 D6:2 F6:2 E6 D6|C6:2 A5:2 E5:2 A5:2|F5 A5 C6:2 B5:2 G#5:2|E6:2 D6 C6 B5:2 G#5:2' },
    C: { ch: 'Am|Am|F|E|Am|Am|Bb|E7', m: 'A4 A4 C5 A4 D5 A4 E5 D5|A4 A4 C5 A4 G5 E5 D5 C5|F4 F4 A4 F4 C5 F4 D5 C5|E4 E4 G#4 E4 B4 G#4 D5 B4|A4 A4 C5 A4 D5 A4 E5 D5|A4 A4 C5 E5 A5:2 G5 E5|F5 D5 Bb4 D5 F5:2 Bb5:2|G#5:2 B5:2 E6:4' }
  }, form: ['A', ['A', { har: 1, r: 'rock2' }], 'B', ['C', { r: 'half', lead: 'saw' }], ['B', { r: 'rock2', har: 1 }]] }),
  // 던전 보스 · 월드 보스
  dg: V({ bpm: 152, u: 2, r: 'rock', lead: 'saw', parts: {
    A: { ch: 'Em|D|C|B7|C|Am|Em:8 B7:8|B7', m: 'E5:3 F#5 G5:2 B5:2|A5:3 G5 F#5:2 D5:2|G5:3 A5 B5:2 C6:2|B5:6 .:2|E6:3 D6 C6:2 B5:2|A5:3 B5 C6:2 A5:2|B5:2 G5:2 F#5:2 A5:2|D#5:4 F#5:4' },
    B: { ch: 'Am|Em|F|B7|Am|Em|C:8 D:8|B7', m: 'C6:3 B5 A5:2 E5:2|B5:3 A5 G5:2 E5:2|A5:3 G5 F5:2 C5:2|B4:2 D#5:2 F#5:2 A5:2|C6:2 E6:2 D6 C6 B5 A5|B5:2 G5:2 E5:4|G5:2 C6:2 A5:2 D6:2|B5:4 D#6:4' },
    C: { ch: 'Em|Em|C|B7|Em|Em|F|B7', m: 'E4 E4 G4 E4 A4 E4 B4 A4|E4 E4 G4 E4 D5 B4 A4 G4|C5 C5 E5 C5 G5 C5 E5 D5|B4 B4 D#5 B4 F#5 D#5 A5 F#5|E5 E5 G5 E5 A5 E5 B5 A5|E5 E5 G5 B5 E6:2 D6 B5|C6 A5 F5 A5 C6:2 F6:2|D#6:2 B5:2 F#5:2 B4:2' }
  }, form: [['C', { r: 'half', lead: 'pulse' }], 'A', ['A', { har: 1, r: 'rock2', lead: 'brass' }], ['B', { r: 'rock2' }], ['C', { r: 'rock' }], ['B', { r: 'rock2', har: 1, lead: 'brass' }]] }),
  // PvP · 보스 타워
  duel: V({ bpm: 156, u: 2, r: 'rock2', lead: 'pulse', parts: {
    A: { ch: 'Dm|Dm|Bb|A|Gm|Dm|A7|Dm', m: 'D5:2 D5 F5:2 E5 D5 C5|D5:2 A4:4 A4 C5|D5:2 D5 F5:2 G5 F5 D5|C#5:2 E5:2 A5:4|Bb5:2 A5 G5:2 G5 A5 Bb5|A5:2 F5:2 D5:4|E5:2 G5 F5 E5:2 D5 C#5|D5:4 .:4' },
    B: { ch: 'F|C|Gm|Dm|Bb|C|A7|A7', m: 'F5:2 A5:2 C6:3 A5|G5:2 E5:2 C5:4|Bb5:3 A5 G5:2 D5:2|F5:2 E5 F5 D5:4|D6:2 Bb5:2 F5:2 Bb5:2|C6:2 G5:2 E5:2 G5:2|A5 G#5 A5 Bb5 A5 G5 E5 C#5|A5:4 .:2 A4 C5' }
  }, form: [['A', { r: 'rock' }], ['A', { har: 1 }], 'B', ['A', { r: 'half', lead: 'saw' }], ['B', { har: 1 }]] }),
  // 할로윈파티: 그리그 「산왕의 궁전에서」 (갈수록 빨라짐)
  party: V({ bpm: 132, u: 2, r: 'sneak', lead: 'pizz', parts: {
    A: { ch: 'Bm|C#:8 C:8|Bm|D:8 A:8|Bm|C#:8 C:8|Bm|D:8 A:8', m: 'B4 C#5 D5 E5 F#5 D5 F#5:2|E#5 C#5 E#5:2 E5 C5 E5:2|B4 C#5 D5 E5 F#5 D5 F#5 B5|A5 F#5 D5 F#5 A5:4|B4 C#5 D5 E5 F#5 D5 F#5:2|E#5 C#5 E#5:2 E5 C5 E5:2|B4 C#5 D5 E5 F#5 D5 F#5 B5|A5 F#5 D5 F#5 A5:4' },
    B: { ch: 'F#|F#+:8 F#:8|F#|F#+:8 F#:8|F#|F#+:8 F#:8|F#|F#+:8 F#:8', m: 'F#5 G#5 A#5 B5 C#6 A#5 C#6:2|D6 A#5 D6:2 C#6 A#5 C#6:2|F#5 G#5 A#5 B5 C#6 A#5 C#6:2|D6 A#5 D6:2 C#6:4|F#5 G#5 A#5 B5 C#6 A#5 C#6:2|D6 A#5 D6:2 C#6 A#5 C#6:2|F#5 G#5 A#5 B5 C#6 A#5 C#6:2|D6 A#5 D6:2 C#6:4' }
  }, form: [['A', { o: -1 }], ['B', { o: -1 }], ['A', { r: 'sneak2', bpm: 144 }], ['B', { r: 'sneak2', bpm: 150, lead: 'pulse', o: -1 }], ['A', { r: 'rock', bpm: 160, lead: 'pulse', har: 1 }], ['B', { r: 'rock2', bpm: 168, lead: 'saw', o: -1, har: 1 }], ['A', { r: 'rock2', bpm: 176, lead: 'brass', har: 1 }]] }),
  // 보리 산책
  walk: V({ bpm: 112, u: 2, r: 'bounce', lead: 'whistle', parts: {
    A: { ch: 'G|Em|C|D|G|B7|C:8 D:8|G', m: 'B5:3 A5 G5:2 D5:2|E5:2 G5:2 B5:4|C6:3 B5 G5:2 E5:2|F#5:2 A5:2 D6:4|B5:3 A5 G5:2 D5:2|D#5:2 F#5:2 B5:4|C6 B5 A5 G5 F#5:2 A5:2|G5:4 .:4' },
    B: { ch: 'C|G|Am|D|Em|C|D7|G', m: 'E6:2 C6:2 G5:2 C6:2|D6:2 B5:2 G5:4|C6:2 A5:2 E5:2 A5:2|B5:2 A5:2 F#5:4|G5 A5 B5 D6 E6:2 B5:2|C6:2 E6:2 G6:4|F#6:2 E6:2 D6:2 C6:2|B5:2 D6 B5 G5:4' }
  }, form: ['A', ['A', { har: 1, lead: 'pluck' }], 'B', ['A', { r: 'bossa' }], ['B', { r: 'bossa', har: 1 }]] }),
  // 광장 · PvP 로비 · 10장 마지막 이야기
  home: V({ bpm: 112, u: 2, r: 'bossa', lead: 'pluck', parts: {
    A: { ch: 'C|C|Dm|F:12 C:4|G:8 C:8|C|F:8 G:8|C', m: 'G5:2 E5:2 C5:2 E5:2|G5:4 A5:2 G5:2|F5:2 D5:2 F5:2 A5:2|A5:2 G5:2 F5:2 E5:2|D5:2 C5:2 E5:2 G5:2|G5:2 C6:6|A5:2 G5:2 B4:2 D5:2|C5:6 .:2' },
    B: { ch: 'Am|Em|F|C|Dm|G|F:8 G:8|C', m: 'E5:2 A5:2 C6:4|B5:2 G5:2 E5:4|A5:2 F5:2 C5:2 F5:2|G5:6 .:2|F5:2 A5:2 D6:4|D6:2 B5:2 G5:4|A5:2 C6:2 B5:2 D6:2|C6:6 .:2' }
  }, form: ['A', ['A', { lead: 'flute', har: 1 }], ['B', { lead: 'flute' }], ['A', { r: 'soft', lead: 'bell' }], ['B', { har: 1 }]] }),
  // 이야기
  story: V({ bpm: 96, u: 2, r: 'soft', lead: 'flute', parts: {
    A: { ch: 'C|F:8 C:8|Am|F:4 C:12|Dm:8 Am:8|G|C|C', m: 'C5:2 E5:2 G5:2 E5:2|F5:2 A5:2 G5:4|E5:2 G5:2 C6:2 B5:2|A5:2 G5:6|F5:2 E5:2 D5:2 C5:2|D5:2 E5:2 G5:4|E5:2 D5:2 C5:4|.:8' },
    B: { ch: 'Am|Em|F|C|Dm|Am|F:8 G:8|C', m: 'E5:4 A5:4|G5:2 B5:2 E5:4|F5:2 A5:2 C6:2 A5:2|G5:8|F5:2 D5:2 A5:4|E5:2 C5:2 E5:4|F5:2 A5:2 G5:2 B4:2|C5:6 .:2' }
  }, form: ['A', ['B', { lead: 'bell' }], ['A', { har: 1 }], ['B', { har: 1 }]] }),
  dark: V({ bpm: 80, u: 2, r: 'low', lead: 'saw', v: 0.6, parts: {
    A: { ch: 'Am|Am|F|E', m: 'A4:4 G#4:4|G4:4 F#4:4|F4:4 E4:4|D#4:4 E4:4' },
    B: { ch: 'Am|Bb|F|E', m: 'A4:3 C5 E5:4|D5:3 Bb4 F4:4|A4:3 C5 F5:4|E5:2 D#5:2 E5:4' }
  }, form: ['A', ['A', { lead: 'bell', o: 1 }], ['B', { lead: 'horn' }], 'A'] })
};
/** 노래마다 크기 맞추기 (뽑아서 잰 값, 다 비슷하게 −21.5 LUFS · 어두운 노래만 조금 작게) */
export const MUS_LV = { boss: 0.92, dark: 1.22, dg: 0.89, duel: 0.94, f1: 1.08, f3: 0.93, f4: 1.04, f6: 0.95, f8: 0.92, home: 1.1, story: 0.97, title: 1.05, walk: 0.94 };
SONGS.field = SONGS.f1; // 미니게임이 쓰는 옛 이름
/** V2 판은 자기 노래 5곡만 있음 → 새 이름을 옛 이름으로 */
const MUS_V2 = { title: 'story', dg: 'boss', duel: 'boss', party: 'boss', walk: 'field' };
/** 틀 노래 이름 (playBgm 에 넣기 전에) */
export function mus(name) { return IS_V2 ? MUS_V2[name] || (/^f\d+$/.test(name) ? 'field' : name) : name; }

// ---------- 악보 → 소리 목록 ----------
const NOTEI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const accOf = s => (s === '#' ? 1 : s === 'b' ? -1 : 0);
/** 음이름 → 건반 번호 (C4 = 60) */
export function midiOf(s) { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return m ? NOTEI[m[1]] + accOf(m[2]) + (+m[3] + 1) * 12 : -1; }
const lenOf = s => { if (s == null) return 1; const [a, b] = s.split('/'); return b ? +a / +b : +a; };
const CHORD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], 0: [0, 3, 6], '+': [0, 4, 8] };
/** 'Ab7/C' → { n: 음 간격, r: 으뜸음, b: 맨 아래 음 } */
export function chordOf(s) {
  const m = /^([A-G])([#b]?)(m7|m|7|0|\+)?(?:\/([A-G])([#b]?))?$/.exec(s); if (!m) return null;
  const r = (NOTEI[m[1]] + accOf(m[2]) + 12) % 12; return { r, n: CHORD[m[3] || ''], b: m[4] ? (NOTEI[m[4]] + accOf(m[5]) + 12) % 12 : r };
}
/** 가락 한 줄 → [[시작 칸, 길이, 건반 번호 | -1]] + 마디 길이 목록(테스트가 봄) */
export function melOf(txt, u) {
  const out = [], bars = []; let t = 0;
  for (const bar of txt.split('|')) { const t0 = t; for (const w of bar.trim().split(/\s+/)) { if (!w) continue; const [n, d] = w.split(':'), l = lenOf(d) * u; out.push([t, l, n === '.' ? -1 : midiOf(n)]); t += l; } bars.push(t - t0); }
  return { out, bars };
}
const near = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12; // lo 위로 가장 가까운 그 음
/** 곡 하나를 풀어 놓음: ev = [초, 악기, 건반 번호, 길이(초), 크기] 순서대로 · len 한 바퀴(초) · sec 마디 묶음의 시작 [초, ev 번호] */
export function songBuild(s) {
  const ev = [], sec = []; let T = 0;
  for (const f of s.form) {
    const [k, o] = Array.isArray(f) ? f : [f, {}], P = Object.assign({ q: 4, b: 16, u: 1, tr: 0, o: 0, v: 1 }, s, s.parts[k], o), R = RH[P.r], tr = P.tr, sp = 60 / P.bpm / P.q, B = P.b;
    sec.push([T, 0]);
    // 화음표: 칸 → 화음
    const cs = []; { let t = 0; P.ch.split('|').forEach((bar, i) => { t = i * B; for (const w of bar.trim().split(/\s+/)) { const [n, d] = w.split(':'), l = d ? +d : B; cs.push([t, t + l, chordOf(n)]); t += l; } }); }
    const at = t => (cs.find(c => t < c[1] - 1e-6) || cs[cs.length - 1])[2], N = P.ch.split('|').length * B, put = (t, i, n, d, v) => ev.push([T + t * sp, i, n, d * sp, v]);
    // 가락
    for (const [t, l, n] of melOf(P.m || '', P.u).out) {
      if (n < 0) continue; const m = n + tr + P.o * 12; put(t, P.lead, m, l * 0.94, 0.5 * P.v);
      if (P.har && l * sp > 0.11) { const c = at(t); let h = m - 3; while (h > m - 10 && !c.n.some(x => (c.r + x + tr - h) % 12 === 0)) h--; if (h > m - 10) put(t, 'har', h, l * 0.94, 0.26 * P.v); } // 화음 안의 아래 음을 같이
    }
    for (let i = 0; i < N; i++) {
      const c = at(i), p = i % B, g = (x) => (R[x] ? R[x][p % R[x].length] : '.');
      const bs = g('bass'); if (bs !== '.') { let d = 1; while (d < 6 && p + d < B && (R.bass[(p + d) % R.bass.length]) === '.') d++; const base = near(c.b + tr, 36), n = bs === '1' ? base : bs === '8' ? base + 12 : bs === '3' ? near(c.r + c.n[1] + tr, base) : near(c.r + c.n[2] + tr, base); put(i, 'bass', n, d * 0.92, 0.62); }
      const cp = g('comp'); if (cp !== '.') { const vo = c.n.map(x => near(c.r + x + tr, 55)).sort((a, b) => a - b);
        if (cp === 'x') for (const n of vo) put(i, 'stab', n, 1.5, 0.15); else { const q = +cp - 1; put(i, 'arp', vo[q % vo.length] + 12 * (1 + Math.floor(q / vo.length)), 1.8, 0.2); } }
      for (const d of 'kshocwt') if (g(d) === 'x') put(i, d, 0, 0, d === 'h' ? (p % P.q === 0 ? 0.42 : 0.28) : d === 'o' ? 0.4 : d === 'k' ? 0.8 : d === 't' ? 0.62 : d === 'w' ? 0.3 : 0.8);
    }
    T += N * sp;
  }
  ev.sort((a, b) => a[0] - b[0]); for (const x of sec) x[1] = ev.findIndex(e => e[0] >= x[0] - 1e-4);
  return { ev, len: T, sec };
}

// ---------- 악기 ----------
// t 물결 종류 / w 배음 비율(직접 만든 물결) · a 치고 올라오는 시간 · p 튕기고 사라지는 시간 / d·s 줄어드는 시간·남는 크기 · vib 떨림 · v 크기 맞춤
const pulse = d => Array.from({ length: 24 }, (_, i) => 2 / ((i + 1) * Math.PI) * Math.sin((i + 1) * Math.PI * d)); // 게임기 네모 물결 (d = 켜진 비율)
const INST = {
  pulse: { w: pulse(0.25), a: 0.004, d: 0.12, s: 0.62, vib: 1, v: 1.2 }, har: { w: pulse(0.125), a: 0.004, d: 0.12, s: 0.6, v: 1.7 },
  saw: { w: [1, 0.5, 0.33, 0.25, 0.2, 0.15, 0.11, 0.08], a: 0.005, d: 0.16, s: 0.66, vib: 1, v: 0.95 },
  brass: { w: [1, 0.8, 0.62, 0.42, 0.26, 0.16, 0.1, 0.05], a: 0.018, d: 0.12, s: 0.75, vib: 1, v: 0.8 }, horn: { w: [1, 0.45, 0.2, 0.08], a: 0.03, d: 0.1, s: 0.85, vib: 1, v: 0.9 },
  acc: { w: [1, 0.2, 0.55, 0.12, 0.34, 0.06, 0.2], a: 0.012, d: 0.1, s: 0.8, vib: 1, v: 0.6 }, reed: { w: [0.6, 1, 0.5, 0.7, 0.25, 0.3, 0.1], a: 0.014, d: 0.08, s: 0.82, vib: 1.8, v: 0.82 },
  flute: { w: [1, 0.22, 0.09, 0.03], a: 0.022, d: 0.1, s: 0.82, vib: 1, v: 0.86 }, daegeum: { w: [1, 0.35, 0.22, 0.1, 0.05], a: 0.04, d: 0.1, s: 0.9, vib: 2.2, v: 0.8 }, whistle: { t: 'sine', a: 0.02, d: 0.08, s: 0.9, vib: 1.4, v: 0.8 },
  bell: { w: [1, 0, 0.12, 0.3, 0, 0, 0.06], a: 0.003, p: 0.9, v: 0.95 }, box: { w: [1, 0.1, 0, 0.36, 0, 0, 0, 0.09], a: 0.002, p: 0.7, v: 1.55 },
  pluck: { w: [1, 0.5, 0.36, 0.18, 0.12, 0.06], a: 0.003, p: 0.42, v: 1.3 }, pizz: { w: [1, 0.4, 0.14, 0.05], a: 0.003, p: 0.2, v: 2.1 },
  bass: { t: 'triangle', a: 0.004, d: 0.1, s: 0.72, v: 0.58 }, stab: { w: pulse(0.25), a: 0.004, p: 0.17, v: 2.6 }, arp: { w: pulse(0.125), a: 0.003, p: 0.2, v: 3 }
};
const WAVES = new WeakMap(), DRUMS = new WeakMap();
function waveOf(ac, w) { let m = WAVES.get(ac); if (!m) WAVES.set(ac, m = new Map()); let p = m.get(w); if (!p) { const im = new Float32Array(w.length + 1); w.forEach((x, i) => { im[i + 1] = x; }); m.set(w, p = ac.createPeriodicWave(new Float32Array(w.length + 1), im)); } return p; }
/** 북 소리는 한 번만 만들어 두고 다시 씀 */
function drumsOf(ac) {
  let D = DRUMS.get(ac); if (D) return D; const sr = ac.sampleRate; let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const mk = (sec, fn) => { const b = ac.createBuffer(1, Math.ceil(sr * sec), sr), c = b.getChannelData(0); let l = 0, ph = 0; const S = { hp: x => { const y = x - l; l = x; return y; }, osc: f => { ph += f / sr; return Math.sin(ph * 6.2832); } }; for (let i = 0; i < c.length; i++) c[i] = fn(i / sr, S) * Math.min(1, (c.length - i) / (sr * 0.004)); return b; };
  D = { k: mk(0.2, (t, S) => S.osc(46 + 130 * Math.exp(-t * 38)) * Math.exp(-t * 17)), s: mk(0.17, (t, S) => (S.hp(rnd()) * 0.62 + S.osc(196) * 0.5 * Math.exp(-t * 26)) * Math.exp(-t * 21)),
    h: mk(0.05, (t, S) => S.hp(rnd()) * Math.exp(-t * 85)), o: mk(0.22, (t, S) => S.hp(rnd()) * Math.exp(-t * 17)), c: mk(0.16, (t, S) => S.hp(rnd()) * (t < 0.024 ? (t * 125 % 1 < 0.5 ? 1 : 0.2) : Math.exp(-(t - 0.024) * 27)) * 0.9),
    w: mk(0.07, (t, S) => S.osc(1080 - t * 1500) * Math.exp(-t * 62)), t: mk(0.26, (t, S) => (S.osc(92 + 60 * Math.exp(-t * 30)) + S.hp(rnd()) * 0.22 * Math.exp(-t * 60)) * Math.exp(-t * 13)) };
  DRUMS.set(ac, D); return D;
}
/** 소리 하나 (게임과 미리듣기 만들기가 같이 씀) */
export function mNote(ac, dest, e, t) {
  const [, i, n, d, v] = e, g = ac.createGain(); g.connect(dest);
  if (!INST[i]) { const b = ac.createBufferSource(); b.buffer = drumsOf(ac)[i]; g.gain.value = v; b.connect(g); b.start(t); return; }
  const I = INST[i], o = ac.createOscillator(), f = 440 * Math.pow(2, (n - 69) / 12), A = g.gain, V0 = v * I.v; let end = t + d;
  if (I.w) o.setPeriodicWave(waveOf(ac, I.w)); else o.type = I.t; o.frequency.setValueAtTime(f, t);
  A.setValueAtTime(0.0001, t); A.linearRampToValueAtTime(V0, t + I.a);
  if (I.p) { end = t + Math.max(I.p, Math.min(d, I.p * 1.6)); A.exponentialRampToValueAtTime(0.0006, end); }
  else if (d > I.a + I.d + 0.04) { A.exponentialRampToValueAtTime(V0 * I.s, t + I.a + I.d); A.setValueAtTime(V0 * I.s, end - 0.025); A.linearRampToValueAtTime(0.0001, end); }
  else { A.setValueAtTime(V0 * 0.85, Math.max(t + I.a + 0.001, end - 0.02)); A.linearRampToValueAtTime(0.0001, Math.max(t + I.a + 0.006, end)); }
  if (I.vib && d > 0.34) for (let k = 0, x = t + 0.2; x < end; k++, x += 0.045) o.frequency.linearRampToValueAtTime(f * (1 + (k % 2 ? -1 : 1) * 0.0045 * I.vib), x);
  o.connect(g); o.start(t); o.stop(end + 0.03);
}
/** 음악이 지나가는 길: 높은 소리는 살짝 눌러 부드럽게 + 짧은 메아리 */
export function musBus(ac, dest) {
  const i = ac.createGain(), lp = ac.createBiquadFilter(), dl = ac.createDelay(0.5), fb = ac.createGain(), wl = ac.createBiquadFilter(), wet = ac.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 7200; lp.Q.value = 0.4; wl.type = 'lowpass'; wl.frequency.value = 2600; dl.delayTime.value = 0.21; fb.gain.value = 0.26; wet.gain.value = 0.2;
  i.connect(lp); lp.connect(dest); i.connect(dl); dl.connect(wl); wl.connect(fb); fb.connect(dl); wl.connect(wet); wet.connect(dest); return i;
}
