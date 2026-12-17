export type Lang = 'ko' | 'en';

export type JobId = 'angler' | 'cheer';

export type SynergyTag = 'sea' | 'cheer' | 'snack' | 'dash' | 'bori';

export type BoriBranchId = 'guard' | 'hunter' | 'mascot' | 'treasure';

export type GamePhase = 'title' | 'playing' | 'bori_evo' | 'shop' | 'paused' | 'victory' | 'defeat';

export interface LocalizedText {
  ko: string;
  en: string;
}

export interface JobDef {
  id: JobId;
  name: LocalizedText;
  subtitle: LocalizedText;
  role: LocalizedText;
  passiveName: LocalizedText;
  passiveDesc: LocalizedText;
  dashName: LocalizedText;
  dashDesc: LocalizedText;
  boriSynergyName: LocalizedText;
  boriSynergyDesc: LocalizedText;
  ultName: LocalizedText;
  ultDesc: LocalizedText;
  accentColor: string;
  accentHex: number;
  startWeaponId: string;
  baseStats: {
    maxHp: number;
    speed: number;
    damageMult: number;
    attackSpeed: number;
    critChance: number;
    pickupRange: number;
  };
}

export type WeaponPattern =
  | 'hook'
  | 'wave_fan'
  | 'net_orb'
  | 'megaphone_beam'
  | 'treat_toss'
  | 'boom_baton'
  | 'anchor_slam'
  | 'star_orbit';

export interface WeaponDef {
  id: string;
  name: LocalizedText;
  desc: LocalizedText;
  tags: SynergyTag[];
  pattern: WeaponPattern;
  baseDamage: number;
  cooldownMs: number;
  range: number;
  projectileSpeed: number;
  pierce: number;
  color: number;
  basePrice: number;
}

export interface WeaponInstance {
  uid: string;
  defId: string;
  tier: number; // 1..4
  cooldownLeft: number;
}

export interface RelicModifiers {
  maxHp?: number;
  damagePct?: number;
  attackSpeedPct?: number;
  moveSpeedPct?: number;
  critChance?: number;
  pickupRangePct?: number;
  boriDamagePct?: number;
  boriCooldownPct?: number;
  goldBonusPct?: number;
  armor?: number;
  dashCooldownPct?: number;
  regenPerWave?: number;
}

export interface RelicDef {
  id: string;
  name: LocalizedText;
  desc: LocalizedText;
  tags: SynergyTag[];
  rarity: 1 | 2 | 3;
  price: number;
  color: string;
  mods: RelicModifiers;
}

export interface BoriBranchDef {
  id: BoriBranchId;
  name: LocalizedText;
  role: LocalizedText;
  color: string;
  hex: number;
  levels: [LocalizedText, LocalizedText, LocalizedText];
}

export type EnemyKind =
  | 'swarmer'
  | 'charger'
  | 'spitter'
  | 'brute'
  | 'gold_slime'
  | 'mid_boss'
  | 'stage_boss';

export interface EnemyDef {
  kind: EnemyKind;
  name: LocalizedText;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  gold: number;
  xp: number;
  isBoss?: boolean;
  isMidBoss?: boolean;
  textureKey: string;
}

export interface WaveDef {
  wave: number;
  durationSec: number;
  spawnIntervalMs: number;
  maxAlive: number;
  hpScale: number;
  weights: Partial<Record<EnemyKind, number>>;
  bossKind?: 'mid_boss' | 'stage_boss';
  title: LocalizedText;
}

export interface ShopCard {
  id: string;
  kind: 'weapon' | 'relic';
  defId: string;
  tier: number;
  price: number;
  locked: boolean;
  purchased: boolean;
}

export interface SynergyState {
  tag: SynergyTag;
  count: number;
  tier: 0 | 1 | 2; // 0: <2, 1: 2-3, 2: 4+
}

export interface ComputedStats {
  maxHp: number;
  speed: number;
  damageMult: number;
  attackSpeed: number;
  critChance: number;
  pickupRange: number;
  armor: number;
  boriDamageMult: number;
  boriCmdCooldownMs: number;
  dashCooldownMs: number;
  goldMult: number;
  regenPerWave: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  lang: Lang;
  jobId: JobId;
  wave: number;
  totalWaves: number;
  waveTitle: LocalizedText;
  timeLeftSec: number;
  hp: number;
  maxHp: number;
  shield: number;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  kills: number;
  combo: number;
  ultCharge: number; // 0..100
  dashReadyPct: number; // 0..1
  boriCmdReadyPct: number; // 0..1
  boriRecallReadyPct: number; // 0..1
  autoAim: boolean;
  muted: boolean;
  heroDamageTotal: number;
  boriDamageTotal: number;
  weapons: WeaponInstance[];
  relicIds: string[];
  boriLevels: Record<BoriBranchId, number>;
  synergies: SynergyState[];
  stats: ComputedStats;
  boss: {
    name: LocalizedText;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  shopCards: ShopCard[];
  rerollCost: number;
  healCost: number;
  healUsedThisWave: boolean;
  boriEvoChoices: BoriBranchId[];
  pendingBoriEvo: boolean;
  runTimeSec: number;
  isTouchDevice: boolean;
}
