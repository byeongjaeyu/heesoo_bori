/**
 * Fixed 32-color warm cozy pixel palette (Endesga-inspired).
 * Rule: Never use pure #000000. All sprite outlines use INK (#1e1a2e).
 */
export const PAL = {
  ink: '#1e1a2e',
  inkHex: 0x1e1a2e,
  bgDeep: '#251f36',
  bgDeepHex: 0x251f36,

  // Warm StarPark cobblestone / sandy plaza arena tiles
  tileA: '#f2e5cf',
  tileB: '#e9d8bc',
  tileAccent: '#dcc4a2',
  fenceWood: '#9e6b47',
  fenceTop: '#c48f65',
  grassEdge: '#6fb365',
  grassDark: '#4a854b',

  // Hero & jobs
  skin: '#ffd6b8',
  skinShade: '#eab08e',
  hair: '#3e2736',
  anglerCoat: '#2b95d6',
  anglerHat: '#f6c445',
  cheerCoat: '#f05288',
  cheerRibbon: '#ffe169',

  // Bori (Pomeranian)
  boriCream: '#fff4df',
  boriFluff: '#f4c98d',
  boriEar: '#d9965b',
  boriNose: '#2a1f2d',
  boriBlush: '#ff96a8',

  // Evolution badges
  guardBlue: '#38bdf8',
  hunterRed: '#fb7185',
  mascotGold: '#facc15',
  treasureMint: '#34d399',

  // Enemies
  slimePink: '#ff6b97',
  slimeDark: '#c93b6b',
  chargerRed: '#ef4444',
  chargerDark: '#991b1b',
  spitterPurple: '#a855f7',
  spitterDark: '#6b21a8',
  bruteSlate: '#64748b',
  bruteDark: '#334155',
  goldSlime: '#fde047',
  goldDark: '#ca8a04',
  bossCotton: '#f9a8d4',
  bossBerry: '#db2777',
  bossCrown: '#facc15',

  // FX / Drops
  white: '#ffffff',
  xpCyan: '#38bdf8',
  goldCoin: '#fbbf24',
  snackPink: '#fb7185',
  telegraphRed: 0xf43f5e,
  shieldBlue: 0x38bdf8,
} as const;
