import Phaser from 'phaser';
import { PAL } from '../art/palette';
import { sfx } from '../audio/sfx';
import { BORI_BRANCHES, BORI_BRANCH_LIST } from '../data/bori';
import { ENEMIES } from '../data/enemies';
import { JOBS } from '../data/jobs';
import { RELICS } from '../data/relics';
import { BORI_EVO_WAVES, WAVES } from '../data/waves';
import { WEAPONS, weaponTierCooldownMult, weaponTierDamageMult } from '../data/weapons';
import { computeStats, getSynergyTier, rollShopCards } from '../systems/buildStats';
import type {
  BoriBranchId,
  ComputedStats,
  EnemyKind,
  GamePhase,
  HudSnapshot,
  JobId,
  Lang,
  ShopCard,
  SynergyState,
  WeaponInstance,
} from '../types';

const ARENA_W = 720;
const ARENA_H = 440;
const ARENA_PAD = 26;
const MAX_WEAPONS = 4;

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  hpBarBg?: Phaser.GameObjects.Rectangle;
  hpBarFill?: Phaser.GameObjects.Rectangle;
  markIcon?: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  gold: number;
  xp: number;
  isBoss: boolean;
  isMidBoss: boolean;
  flashMs: number;
  stunMs: number;
  slowMs: number;
  boriMarkMs: number;
  tauntMs: number;
  aiTimerMs: number;
  state: 'chase' | 'windup' | 'charge' | 'recover';
  chargeDirX: number;
  chargeDirY: number;
  bossPhase: number;
  spiralAngle: number;
  hitContactCdMs: number;
}

interface ProjectileEntity {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  pierceLeft: number;
  lifeMs: number;
  maxLifeMs: number;
  fromEnemy: boolean;
  pattern: string;
  color: number;
  hitIds: Set<number>;
  returning?: boolean;
  homing?: boolean;
  pullStrength?: number;
  aoeRadius?: number;
  slowMs?: number;
}

interface DropEntity {
  kind: 'coin' | 'xp' | 'snack';
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  value: number;
  lifeMs: number;
  magnetized: boolean;
}

interface HazardZone {
  kind: 'water_slow' | 'boss_slam' | 'ult_net';
  x: number;
  y: number;
  radius: number;
  elapsedMs: number;
  durationMs: number;
  damage: number;
  triggered: boolean;
}

interface RingFx {
  x: number;
  y: number;
  startR: number;
  endR: number;
  color: number;
  elapsedMs: number;
  durationMs: number;
  fillAlpha: number;
}

interface ParticleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  elapsedMs: number;
  durationMs: number;
}

interface LightningFx {
  points: Array<{ x: number; y: number }>;
  color: number;
  elapsedMs: number;
  durationMs: number;
}

export class ArenaScene extends Phaser.Scene {
  // Public state listener
  private onSnapshot: ((snap: HudSnapshot) => void) | null = null;
  private snapshotAccumMs = 0;

  // Game meta / run state
  private phase: GamePhase = 'title';
  private lang: Lang = 'ko';
  private jobId: JobId = 'angler';
  private waveIndex = 0; // 0..9
  private waveTimeLeftMs = 30000;
  private runTimeMs = 0;
  private hitStopMs = 0;

  // Player state
  private heroSprite!: Phaser.GameObjects.Image;
  private heroShadow!: Phaser.GameObjects.Image;
  private heroX = ARENA_W / 2;
  private heroY = ARENA_H / 2;
  private heroVx = 0;
  private heroVy = 0;
  private heroHp = 110;
  private heroShield = 0;
  private heroShieldMs = 0;
  private heroInvulnMs = 0;
  private heroFlashMs = 0;
  private heroAnimTimer = 0;
  private heroAnimFrame: 0 | 1 = 0;
  private facingX = 1;
  private facingY = 0;
  private aimX = ARENA_W / 2 + 60;
  private aimY = ARENA_H / 2;
  private autoAim = true;

  // Dash & Ult & Buffs
  private dashMs = 0;
  private dashCdLeftMs = 0;
  private dashDirX = 1;
  private dashDirY = 0;
  private dashPuddleTimer = 0;
  private ultCharge = 0;
  private ultBannerMs = 0;
  private hypeBuffMs = 0;

  // Bori state
  private boriSprite!: Phaser.GameObjects.Image;
  private boriShadow!: Phaser.GameObjects.Image;
  private boriAccSprite!: Phaser.GameObjects.Image;
  private boriX = ARENA_W / 2 - 26;
  private boriY = ARENA_H / 2 + 12;
  private boriAnimTimer = 0;
  private boriAnimFrame: 0 | 1 = 0;
  private boriCmdCdLeftMs = 0;
  private boriRecallCdLeftMs = 0;
  private boriAttackCdMs = 0;
  private boriGuardPulseCdMs = 0;
  private boriFrenzyMs = 0;
  private boriDashTarget: { x: number; y: number; leftMs: number; onArrive: () => void } | null = null;
  private boriLevels: Record<BoriBranchId, number> = {
    guard: 0,
    hunter: 0,
    mascot: 0,
    treasure: 0,
  };

  // Progression & Economy
  private level = 1;
  private xp = 0;
  private xpToNext = 35;
  private gold = 0;
  private kills = 0;
  private combo = 0;
  private comboTimerMs = 0;
  private heroDamageTotal = 0;
  private boriDamageTotal = 0;
  private weapons: WeaponInstance[] = [];
  private relicIds: string[] = [];
  private computedStats!: ComputedStats;
  private synergies: SynergyState[] = [];

  // Shop & Evolution state
  private shopCards: ShopCard[] = [];
  private rerollCost = 5;
  private healCost = 10;
  private healUsedThisWave = false;
  private pendingBoriEvo = false;
  private boriEvoChoices: BoriBranchId[] = [];
  private weaponSeq = 1;
  private enemySeq = 1;

  // World entities & graphics layers
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private drops: DropEntity[] = [];
  private hazards: HazardZone[] = [];
  private rings: RingFx[] = [];
  private particles: ParticleFx[] = [];
  private lightnings: LightningFx[] = [];
  private spawnTimerMs = 0;
  private bossSpawned = false;

  // Phaser graphics layers
  private groundGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private reticleGfx!: Phaser.GameObjects.Graphics;

  // Input
  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    R: Phaser.Input.Keyboard.Key;
    Q: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
    TAB: Phaser.Input.Keyboard.Key;
    ESC: Phaser.Input.Keyboard.Key;
  };
  private touchMoveVec = { x: 0, y: 0 };
  private isTouchDevice = false;

  constructor() {
    super({ key: 'ArenaScene' });
  }

  public setSnapshotListener(cb: (snap: HudSnapshot) => void): void {
    this.onSnapshot = cb;
    this.emitSnapshot();
  }

  public create(): void {
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 820);

    // Arena background
    this.cameras.main.setBackgroundColor(PAL.bgDeepHex);
    this.cameras.main.setBounds(0, 0, ARENA_W, ARENA_H);

    this.add
      .tileSprite(ARENA_W / 2, ARENA_H / 2, ARENA_W, ARENA_H, 'arena_tile')
      .setDepth(0);

    this.buildArenaDecor();

    this.groundGfx = this.add.graphics().setDepth(4);
    this.fxGfx = this.add.graphics().setDepth(60);
    this.reticleGfx = this.add.graphics().setDepth(70);

    // Hero & Bori sprites
    this.heroShadow = this.add.image(this.heroX, this.heroY + 13, 'shadow').setDepth(9).setScale(0.95);
    this.heroSprite = this.add.image(this.heroX, this.heroY, 'hero_angler_0').setDepth(20);

    this.boriShadow = this.add.image(this.boriX, this.boriY + 7, 'shadow').setDepth(9).setScale(0.62);
    this.boriSprite = this.add.image(this.boriX, this.boriY, 'bori_0').setDepth(19);
    this.boriAccSprite = this.add.image(this.boriX, this.boriY - 10, 'bori_acc_guard').setDepth(21).setVisible(false);

    this.cameras.main.startFollow(this.heroSprite, true, 0.14, 0.14);

    // Keyboard bindings
    const kb = this.input.keyboard;
    if (kb) {
      this.keys = {
        W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        UP: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        DOWN: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        LEFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        RIGHT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        R: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
        Q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
        SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        TAB: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB),
        ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      };

      kb.on('keydown-SPACE', () => {
        if (this.phase === 'playing') this.triggerDash();
      });
      kb.on('keydown-E', () => {
        if (this.phase === 'playing') this.triggerBoriSic();
      });
      kb.on('keydown-R', () => {
        if (this.phase === 'playing') this.triggerBoriRecall();
      });
      kb.on('keydown-SHIFT', () => {
        if (this.phase === 'playing') this.triggerBoriRecall();
      });
      kb.on('keydown-Q', () => {
        if (this.phase === 'playing') this.triggerUltimate();
      });
      kb.on('keydown-TAB', (ev: KeyboardEvent) => {
        ev.preventDefault();
        if (this.phase === 'playing') this.toggleAutoAim();
      });
      kb.on('keydown-ESC', () => {
        if (this.phase === 'playing') this.setPaused(true);
        else if (this.phase === 'paused') this.setPaused(false);
      });
    }

    // Mouse aim + Right-click = Bori Sic!
    this.input.mouse?.disableContextMenu();
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const world = this.cameras.main.getWorldPoint(p.x, p.y);
      this.aimX = world.x;
      this.aimY = world.y;
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      sfx.unlock();
      const world = this.cameras.main.getWorldPoint(p.x, p.y);
      this.aimX = world.x;
      this.aimY = world.y;
      if (this.phase === 'playing' && p.rightButtonDown()) {
        this.triggerBoriSic();
      }
    });

    this.recomputeStats();
    this.emitSnapshot();
  }

  private buildArenaDecor(): void {
    const g = this.add.graphics().setDepth(2);

    // Grass border around plaza
    g.fillStyle(0x6fb365, 1);
    g.fillRect(0, 0, ARENA_W, 14);
    g.fillRect(0, ARENA_H - 14, ARENA_W, 14);
    g.fillRect(0, 0, 14, ARENA_H);
    g.fillRect(ARENA_W - 14, 0, 14, ARENA_H);

    // Wooden fence railing with crisp 1px ink trim
    g.lineStyle(2, PAL.inkHex, 1);
    g.fillStyle(0x9e6b47, 1);
    g.fillRect(14, 14, ARENA_W - 28, 6);
    g.fillRect(14, ARENA_H - 20, ARENA_W - 28, 6);
    g.fillRect(14, 14, 6, ARENA_H - 28);
    g.fillRect(ARENA_W - 20, 14, 6, ARENA_H - 28);
    g.strokeRect(14, 14, ARENA_W - 28, ARENA_H - 28);

    // Fence posts
    g.fillStyle(0xc48f65, 1);
    for (let x = 22; x < ARENA_W - 20; x += 48) {
      g.fillRect(x, 12, 6, 9);
      g.fillRect(x, ARENA_H - 21, 6, 9);
    }
    for (let y = 26; y < ARENA_H - 20; y += 44) {
      g.fillRect(12, y, 9, 6);
      g.fillRect(ARENA_W - 21, y, 9, 6);
    }

    // Center StarPark plaza ring landmark
    g.lineStyle(2, 0xdcc4a2, 0.85);
    g.strokeCircle(ARENA_W / 2, ARENA_H / 2, 58);
    g.lineStyle(1, 0xdcc4a2, 0.6);
    g.strokeCircle(ARENA_W / 2, ARENA_H / 2, 92);
    g.fillStyle(0xe5cfa9, 0.7);
    g.fillCircle(ARENA_W / 2, ARENA_H / 2, 12);

    // 4 Corner decorative plaza bollards
    const corners = [
      [88, 72],
      [ARENA_W - 88, 72],
      [88, ARENA_H - 72],
      [ARENA_W - 88, ARENA_H - 72],
    ];
    for (const [cx, cy] of corners) {
      g.fillStyle(PAL.inkHex, 0.22);
      g.fillEllipse(cx, cy + 5, 16, 7);
      g.fillStyle(0xf6c445, 1);
      g.fillCircle(cx, cy, 5);
      g.lineStyle(1, PAL.inkHex, 1);
      g.strokeCircle(cx, cy, 5);
    }
  }

  // =========================================================================
  // PUBLIC CONTROLS (called by UI Overlay / Touch / Test Harness)
  // =========================================================================

  public setLang(lang: Lang): void {
    this.lang = lang;
    this.emitSnapshot();
  }

  public setJob(jobId: JobId): void {
    this.jobId = jobId;
    this.heroSprite.setTexture(this.heroTexKey(0));
    this.recomputeStats();
    this.emitSnapshot();
  }

  public toggleAutoAim(): void {
    this.autoAim = !this.autoAim;
    this.emitSnapshot();
  }

  public toggleMute(): void {
    sfx.muted = !sfx.muted;
    this.emitSnapshot();
  }

  public setTouchMove(dx: number, dy: number): void {
    this.touchMoveVec.x = Phaser.Math.Clamp(dx, -1, 1);
    this.touchMoveVec.y = Phaser.Math.Clamp(dy, -1, 1);
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') {
      this.phase = 'paused';
      this.emitSnapshot();
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      this.emitSnapshot();
    }
  }

  public returnToTitle(): void {
    this.clearArenaEntities();
    this.phase = 'title';
    this.heroX = ARENA_W / 2;
    this.heroY = ARENA_H / 2;
    this.boriX = this.heroX - 26;
    this.boriY = this.heroY + 12;
    this.syncActorVisuals();
    this.emitSnapshot();
  }

  public startNewRun(jobId?: JobId): void {
    sfx.unlock();
    if (jobId) this.jobId = jobId;
    this.clearArenaEntities();

    this.waveIndex = 0;
    this.runTimeMs = 0;
    this.level = 1;
    this.xp = 0;
    this.xpToNext = 35;
    this.gold = 12;
    this.kills = 0;
    this.combo = 0;
    this.comboTimerMs = 0;
    this.heroDamageTotal = 0;
    this.boriDamageTotal = 0;
    this.ultCharge = 25; // Start with 25% charge so players get an ult early!
    this.hypeBuffMs = 0;
    this.boriFrenzyMs = 0;
    this.boriLevels = { guard: 0, hunter: 0, mascot: 0, treasure: 0 };
    this.relicIds = [];
    this.weapons = [
      {
        uid: `w_${this.weaponSeq++}`,
        defId: JOBS[this.jobId].startWeaponId,
        tier: 1,
        cooldownLeft: 250,
      },
    ];
    this.shopCards = [];
    this.pendingBoriEvo = false;
    this.recomputeStats();
    this.heroHp = this.computedStats.maxHp;
    this.heroShield = 0;
    this.heroShieldMs = 0;
    this.updateBoriAccessoryVisual();

    this.startWave(0);
  }

  public startWave(index: number): void {
    this.clearArenaEntities();
    this.waveIndex = Phaser.Math.Clamp(index, 0, WAVES.length - 1);
    const waveDef = WAVES[this.waveIndex];
    this.waveTimeLeftMs = waveDef.durationSec * 1000;
    this.spawnTimerMs = 450;
    this.bossSpawned = false;

    this.heroX = ARENA_W / 2;
    this.heroY = ARENA_H / 2;
    this.boriX = this.heroX - 28;
    this.boriY = this.heroY + 12;
    this.heroInvulnMs = 900;
    this.dashCdLeftMs = 0;
    this.boriCmdCdLeftMs = 0;
    this.boriRecallCdLeftMs = 0;
    this.boriDashTarget = null;
    this.healUsedThisWave = false;

    // Start-of-wave regen
    if (index > 0) {
      const healAmt = this.computedStats.regenPerWave;
      this.healHero(healAmt, false);
    }

    // Treasure Lv.3 bonus gold shower at wave start
    if (this.boriLevels.treasure >= 3 && index > 0) {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        this.spawnDrop('coin', this.heroX + Math.cos(a) * 44, this.heroY + Math.sin(a) * 36, 3);
      }
    }

    this.phase = 'playing';
    this.syncActorVisuals();

    // Immediate opening pack visibly near viewport edges so action starts at second 0!
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4 + 0.55;
      const sx = Phaser.Math.Clamp(this.heroX + Math.cos(a) * 155, ARENA_PAD + 14, ARENA_W - ARENA_PAD - 14);
      const sy = Phaser.Math.Clamp(this.heroY + Math.sin(a) * 100, ARENA_PAD + 14, ARENA_H - ARENA_PAD - 14);
      this.createEnemy('swarmer', sx, sy, waveDef.hpScale);
    }

    if (waveDef.bossKind) {
      this.spawnBoss(waveDef.bossKind, waveDef.hpScale);
      sfx.bossWarn();
      this.cameras.main.shake(260, 0.008);
      this.spawnFloatingText(
        this.heroX,
        this.heroY - 34,
        waveDef.bossKind === 'stage_boss'
          ? this.lang === 'ko'
            ? '보스 출현!'
            : 'STAGE BOSS!'
          : this.lang === 'ko'
            ? '중간 보스!'
            : 'MID-BOSS!',
        '#fb7185',
        14,
      );
    }

    this.emitSnapshot();
  }

  public chooseBoriEvolution(branch: BoriBranchId): void {
    if (this.phase !== 'bori_evo') return;
    if (this.boriLevels[branch] >= 3) return;
    this.boriLevels[branch] += 1;
    this.pendingBoriEvo = false;
    sfx.merge();
    this.recomputeStats();
    this.updateBoriAccessoryVisual();
    this.openShop();
  }

  public buyShopCard(cardId: string): boolean {
    if (this.phase !== 'shop') return false;
    const card = this.shopCards.find((c) => c.id === cardId);
    if (!card || card.purchased) return false;
    if (this.gold < card.price) return false;

    if (card.kind === 'weapon') {
      // Check auto-merge with same defId & same tier (<4)
      const mergeTarget = this.weapons.find((w) => w.defId === card.defId && w.tier === card.tier && w.tier < 4);
      if (mergeTarget) {
        this.gold -= card.price;
        mergeTarget.tier += 1;
        card.purchased = true;
        sfx.merge();
      } else {
        if (this.weapons.length >= MAX_WEAPONS) return false;
        this.gold -= card.price;
        this.weapons.push({
          uid: `w_${this.weaponSeq++}`,
          defId: card.defId,
          tier: card.tier,
          cooldownLeft: 200,
        });
        card.purchased = true;
        sfx.buy();
      }
    } else {
      this.gold -= card.price;
      this.relicIds.push(card.defId);
      const relic = RELICS[card.defId];
      card.purchased = true;
      sfx.buy();
      this.recomputeStats();
      if (relic?.mods.maxHp) {
        this.heroHp = Math.min(this.computedStats.maxHp, this.heroHp + relic.mods.maxHp);
      }
    }

    this.recomputeStats();
    this.emitSnapshot();
    return true;
  }

  public toggleLockCard(cardId: string): void {
    if (this.phase !== 'shop') return;
    const card = this.shopCards.find((c) => c.id === cardId);
    if (!card || card.purchased) return;
    card.locked = !card.locked;
    this.emitSnapshot();
  }

  public rerollShop(): boolean {
    if (this.phase !== 'shop') return false;
    if (this.gold < this.rerollCost) return false;
    this.gold -= this.rerollCost;
    this.rerollCost += 3;
    this.shopCards = rollShopCards(this.waveIndex + 1, this.weapons, this.shopCards, true);
    sfx.coin();
    this.emitSnapshot();
    return true;
  }

  public buyHealSnack(): boolean {
    if (this.phase !== 'shop' || this.healUsedThisWave) return false;
    if (this.gold < this.healCost || this.heroHp >= this.computedStats.maxHp) return false;
    this.gold -= this.healCost;
    this.healUsedThisWave = true;
    const bonus = getSynergyTier(this.synergies, 'snack') >= 1 ? 1.4 : 1;
    this.healHero(Math.round(this.computedStats.maxHp * 0.35 * bonus), false);
    sfx.snack();
    this.emitSnapshot();
    return true;
  }

  public proceedNextWave(): void {
    if (this.phase !== 'shop') return;
    this.startWave(this.waveIndex + 1);
  }

  // Test/QA helper methods exposed via window.__PROTO__
  public debugForceWaveClear(): void {
    if (this.phase === 'playing') this.finishCurrentWave();
  }

  public debugJumpToWave(waveNum1Based: number): void {
    if (this.phase === 'title') this.startNewRun(this.jobId);
    this.gold += 80;
    this.ultCharge = 100;
    this.startWave(Phaser.Math.Clamp(waveNum1Based - 1, 0, WAVES.length - 1));
  }

  public debugGrantGold(amount: number): void {
    this.gold += amount;
    this.emitSnapshot();
  }

  public debugSetVictory(): void {
    this.clearArenaEntities();
    this.phase = 'victory';
    this.emitSnapshot();
  }

  public getSnapshot(): HudSnapshot {
    const waveDef = WAVES[this.waveIndex] ?? WAVES[0];
    const bossEnt = this.enemies.find((e) => e.isBoss);
    return {
      phase: this.phase,
      lang: this.lang,
      jobId: this.jobId,
      wave: this.waveIndex + 1,
      totalWaves: WAVES.length,
      waveTitle: waveDef.title,
      timeLeftSec: Math.max(0, Math.ceil(this.waveTimeLeftMs / 1000)),
      hp: Math.max(0, Math.ceil(this.heroHp)),
      maxHp: this.computedStats.maxHp,
      shield: Math.ceil(this.heroShield),
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      gold: this.gold,
      kills: this.kills,
      combo: this.combo,
      ultCharge: Math.min(100, Math.floor(this.ultCharge)),
      dashReadyPct: 1 - Phaser.Math.Clamp(this.dashCdLeftMs / this.computedStats.dashCooldownMs, 0, 1),
      boriCmdReadyPct: 1 - Phaser.Math.Clamp(this.boriCmdCdLeftMs / this.computedStats.boriCmdCooldownMs, 0, 1),
      boriRecallReadyPct: 1 - Phaser.Math.Clamp(this.boriRecallCdLeftMs / 6500, 0, 1),
      autoAim: this.autoAim,
      muted: sfx.muted,
      heroDamageTotal: Math.round(this.heroDamageTotal),
      boriDamageTotal: Math.round(this.boriDamageTotal),
      weapons: this.weapons.map((w) => ({ ...w })),
      relicIds: [...this.relicIds],
      boriLevels: { ...this.boriLevels },
      synergies: this.synergies.map((s) => ({ ...s })),
      stats: { ...this.computedStats },
      boss: bossEnt
        ? {
            name: ENEMIES[bossEnt.kind].name,
            hp: Math.max(0, Math.ceil(bossEnt.hp)),
            maxHp: Math.ceil(bossEnt.maxHp),
            phase: bossEnt.bossPhase,
          }
        : null,
      shopCards: this.shopCards.map((c) => ({ ...c })),
      rerollCost: this.rerollCost,
      healCost: this.healCost,
      healUsedThisWave: this.healUsedThisWave,
      boriEvoChoices: [...this.boriEvoChoices],
      pendingBoriEvo: this.pendingBoriEvo,
      runTimeSec: Math.floor(this.runTimeMs / 1000),
      isTouchDevice: this.isTouchDevice,
    };
  }

  // =========================================================================
  // MAIN GAME LOOP (60fps)
  // =========================================================================

  public update(_time: number, rawDelta: number): void {
    const dt = Math.min(rawDelta, 42);

    if (this.phase !== 'playing') {
      // Gentle idle animation on title screen
      if (this.phase === 'title') {
        this.heroAnimTimer += dt;
        if (this.heroAnimTimer > 320) {
          this.heroAnimTimer = 0;
          this.heroAnimFrame = this.heroAnimFrame === 0 ? 1 : 0;
          this.boriAnimFrame = this.heroAnimFrame;
          this.syncActorVisuals();
        }
      }
      return;
    }

    // Hit-stop freeze frames for crisp impact feel
    if (this.hitStopMs > 0) {
      this.hitStopMs -= dt;
      this.renderFxLayers();
      return;
    }

    this.runTimeMs += dt;
    this.pollGamepad();

    // Update timers
    if (this.dashCdLeftMs > 0) this.dashCdLeftMs = Math.max(0, this.dashCdLeftMs - dt);
    if (this.boriCmdCdLeftMs > 0) this.boriCmdCdLeftMs = Math.max(0, this.boriCmdCdLeftMs - dt);
    if (this.boriRecallCdLeftMs > 0) this.boriRecallCdLeftMs = Math.max(0, this.boriRecallCdLeftMs - dt);
    if (this.heroInvulnMs > 0) this.heroInvulnMs = Math.max(0, this.heroInvulnMs - dt);
    if (this.heroFlashMs > 0) this.heroFlashMs = Math.max(0, this.heroFlashMs - dt);
    if (this.hypeBuffMs > 0) this.hypeBuffMs = Math.max(0, this.hypeBuffMs - dt);
    if (this.boriFrenzyMs > 0) this.boriFrenzyMs = Math.max(0, this.boriFrenzyMs - dt);
    if (this.ultBannerMs > 0) this.ultBannerMs = Math.max(0, this.ultBannerMs - dt);

    if (this.heroShieldMs > 0) {
      this.heroShieldMs -= dt;
      if (this.heroShieldMs <= 0) this.heroShield = 0;
    }

    if (this.comboTimerMs > 0) {
      this.comboTimerMs -= dt;
      if (this.comboTimerMs <= 0) this.combo = 0;
    }

    this.updateHero(dt);
    this.updateWeapons(dt);
    this.updateBori(dt);
    this.updateSpawningAndWave(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateDrops(dt);
    this.updateHazards(dt);
    this.updateFx(dt);
    this.syncActorVisuals();
    this.renderFxLayers();

    this.snapshotAccumMs += dt;
    if (this.snapshotAccumMs >= 75) {
      this.snapshotAccumMs = 0;
      this.emitSnapshot();
    }
  }

  private pollGamepad(): void {
    const pad = this.input.gamepad?.getPad(0);
    if (!pad) return;
    if (pad.A && this.dashCdLeftMs <= 0 && this.dashMs <= 0) this.triggerDash();
    if (pad.X && this.boriCmdCdLeftMs <= 0) this.triggerBoriSic();
    if (pad.B && this.boriRecallCdLeftMs <= 0) this.triggerBoriRecall();
    if (pad.Y && this.ultCharge >= 100) this.triggerUltimate();
  }

  private getEffectiveAttackSpeed(): number {
    let mult = this.computedStats.attackSpeed;
    // Cheer Captain passive: combo ramps attack speed up to +45%
    if (this.jobId === 'cheer') {
      mult *= 1 + Math.min(0.45, this.combo * 0.015);
    }
    if (this.hypeBuffMs > 0) mult *= 1.4;
    if (this.isHeroInsideBoriMascotAura()) {
      mult *= this.boriLevels.mascot >= 2 ? 1.35 : 1.22;
    }
    return mult;
  }

  private getEffectiveMoveSpeed(): number {
    let spd = this.computedStats.speed;
    if (this.jobId === 'cheer') {
      spd *= 1 + Math.min(0.4, this.combo * 0.013);
    }
    return spd;
  }

  private isHeroInsideBoriMascotAura(): boolean {
    if (this.boriLevels.mascot <= 0) return false;
    const r = this.boriLevels.mascot >= 2 ? 105 : 75;
    return Phaser.Math.Distance.Between(this.heroX, this.heroY, this.boriX, this.boriY) <= r;
  }

  private updateHero(dt: number): void {
    const dtSec = dt / 1000;
    let mx = 0;
    let my = 0;

    if (this.keys) {
      if (this.keys.A.isDown || this.keys.LEFT.isDown) mx -= 1;
      if (this.keys.D.isDown || this.keys.RIGHT.isDown) mx += 1;
      if (this.keys.W.isDown || this.keys.UP.isDown) my -= 1;
      if (this.keys.S.isDown || this.keys.DOWN.isDown) my += 1;
    }

    const pad = this.input.gamepad?.getPad(0);
    if (pad) {
      if (Math.abs(pad.leftStick.x) > 0.18) mx += pad.leftStick.x;
      if (Math.abs(pad.leftStick.y) > 0.18) my += pad.leftStick.y;
    }

    if (Math.abs(this.touchMoveVec.x) > 0.08 || Math.abs(this.touchMoveVec.y) > 0.08) {
      mx += this.touchMoveVec.x;
      my += this.touchMoveVec.y;
    }

    const mag = Math.hypot(mx, my);
    if (mag > 0.01) {
      mx /= Math.max(1, mag);
      my /= Math.max(1, mag);
      this.facingX = mx;
      this.facingY = my;
    }

    if (this.dashMs > 0) {
      this.dashMs -= dt;
      const dashSpd = this.getEffectiveMoveSpeed() * 2.85;
      this.heroVx = this.dashDirX * dashSpd;
      this.heroVy = this.dashDirY * dashSpd;

      // Angler dash leaves slowing water puddles
      if (this.jobId === 'angler') {
        this.dashPuddleTimer -= dt;
        if (this.dashPuddleTimer <= 0) {
          this.dashPuddleTimer = 60;
          this.hazards.push({
            kind: 'water_slow',
            x: this.heroX,
            y: this.heroY + 6,
            radius: 24,
            elapsedMs: 0,
            durationMs: 2600,
            damage: 0,
            triggered: false,
          });
        }
      }

      // Afterimage particle
      this.particles.push({
        x: this.heroX + (Math.random() - 0.5) * 6,
        y: this.heroY + (Math.random() - 0.5) * 6,
        vx: -this.dashDirX * 16,
        vy: -this.dashDirY * 16,
        size: 3,
        color: JOBS[this.jobId].accentHex,
        elapsedMs: 0,
        durationMs: 200,
      });

      if (this.dashMs <= 0 && this.jobId === 'cheer') {
        // Cheer Captain landing shockwave + combo extend!
        this.comboTimerMs = Math.max(this.comboTimerMs, 3800);
        this.spawnRing(this.heroX, this.heroY, 10, 56, 0xf472b6, 220, 0.22);
        for (const e of this.enemies) {
          const d = Phaser.Math.Distance.Between(this.heroX, this.heroY, e.x, e.y);
          if (d <= 56 + e.radius) {
            const ang = Math.atan2(e.y - this.heroY, e.x - this.heroX);
            e.vx += Math.cos(ang) * (e.isBoss ? 55 : 185);
            e.vy += Math.sin(ang) * (e.isBoss ? 55 : 185);
            this.damageEnemy(e, Math.round(14 * this.computedStats.damageMult), 'hero', false);
          }
        }
      }
    } else {
      const spd = this.getEffectiveMoveSpeed();
      this.heroVx = mx * spd;
      this.heroVy = my * spd;
    }

    this.heroX = Phaser.Math.Clamp(this.heroX + this.heroVx * dtSec, ARENA_PAD, ARENA_W - ARENA_PAD);
    this.heroY = Phaser.Math.Clamp(this.heroY + this.heroVy * dtSec, ARENA_PAD, ARENA_H - ARENA_PAD);

    // Walk animation
    if (Math.hypot(this.heroVx, this.heroVy) > 10) {
      this.heroAnimTimer += dt;
      if (this.heroAnimTimer > 155) {
        this.heroAnimTimer = 0;
        this.heroAnimFrame = this.heroAnimFrame === 0 ? 1 : 0;
      }
    } else {
      this.heroAnimFrame = 0;
    }
  }

  public triggerDash(): void {
    if (this.phase !== 'playing' || this.dashCdLeftMs > 0 || this.dashMs > 0) return;
    sfx.unlock();
    sfx.dash();
    this.dashMs = 195;
    this.heroInvulnMs = Math.max(this.heroInvulnMs, 320);
    this.dashCdLeftMs = this.computedStats.dashCooldownMs;
    this.dashPuddleTimer = 0;

    const len = Math.hypot(this.facingX, this.facingY);
    this.dashDirX = len > 0.01 ? this.facingX / len : 1;
    this.dashDirY = len > 0.01 ? this.facingY / len : 0;

    // Squash & stretch
    this.heroSprite.setScale(1.28, 0.78);
    this.tweens.add({ targets: this.heroSprite, scaleX: 1, scaleY: 1, duration: 170 });

    // [Dash 4] Synergy: fire 3 homing bolts on dash
    if (getSynergyTier(this.synergies, 'dash') >= 2) {
      for (let i = -1; i <= 1; i++) {
        const a = Math.atan2(this.dashDirY, this.dashDirX) + i * 0.45;
        this.spawnProjectile({
          x: this.heroX,
          y: this.heroY,
          vx: Math.cos(a) * 260,
          vy: Math.sin(a) * 260,
          damage: Math.round(18 * this.computedStats.damageMult),
          radius: 5,
          pierce: 1,
          lifeMs: 900,
          fromEnemy: false,
          pattern: 'dash_bolt',
          color: 0x34d399,
          homing: true,
        });
      }
    }
  }

  // =========================================================================
  // BORI AI & COMMANDS
  // =========================================================================

  public triggerBoriSic(): void {
    if (this.phase !== 'playing' || this.boriCmdCdLeftMs > 0) return;
    sfx.unlock();
    sfx.bark();
    this.boriCmdCdLeftMs = this.computedStats.boriCmdCooldownMs;

    // Choose target point: manual aim if not autoAim, else best enemy cluster/boss
    let tx = this.aimX;
    let ty = this.aimY;
    if (this.autoAim) {
      const target = this.findNearestEnemy(this.heroX, this.heroY, 240, true);
      if (target) {
        tx = target.x;
        ty = target.y;
      } else {
        tx = Phaser.Math.Clamp(this.heroX + this.facingX * 95, ARENA_PAD, ARENA_W - ARENA_PAD);
        ty = Phaser.Math.Clamp(this.heroY + this.facingY * 95, ARENA_PAD, ARENA_H - ARENA_PAD);
      }
    }

    this.spawnFloatingText(this.boriX, this.boriY - 14, this.lang === 'ko' ? '물어!!' : 'SIC!!', '#fbbf24', 11);

    const onImpact = () => {
      const baseDmg = Math.round(28 * this.computedStats.boriDamageMult * (this.boriFrenzyMs > 0 ? 1.8 : 1));
      const radius = this.jobId === 'angler' ? 88 : 74;

      if (this.jobId === 'angler') {
        // Angler Synergy: Herd enemies inward + stun 1.2s + mark!
        this.spawnRing(this.boriX, this.boriY, 12, radius, 0x38bdf8, 280, 0.25);
        for (const e of this.enemies) {
          const d = Phaser.Math.Distance.Between(this.boriX, this.boriY, e.x, e.y);
          if (d <= radius + e.radius) {
            if (!e.isBoss) {
              e.x = Phaser.Math.Linear(e.x, this.boriX, 0.62);
              e.y = Phaser.Math.Linear(e.y, this.boriY, 0.62);
            }
            e.stunMs = Math.max(e.stunMs, this.boriLevels.guard >= 3 ? 1600 : 1200);
            e.boriMarkMs = 4800;
            this.damageEnemy(e, baseDmg, 'bori', false);
          }
        }
      } else {
        // Cheer Synergy: Giant Bori Sonic Bark + 4s +40% Attack Speed for both!
        this.hypeBuffMs = Math.max(this.hypeBuffMs, 4200);
        this.spawnRing(this.boriX, this.boriY, 14, radius + 16, 0xf472b6, 300, 0.25);
        for (const e of this.enemies) {
          const d = Phaser.Math.Distance.Between(this.boriX, this.boriY, e.x, e.y);
          if (d <= radius + 16 + e.radius) {
            const ang = Math.atan2(e.y - this.boriY, e.x - this.boriX);
            e.vx += Math.cos(ang) * (e.isBoss ? 50 : 165);
            e.vy += Math.sin(ang) * (e.isBoss ? 50 : 165);
            e.boriMarkMs = 4500;
            if (this.boriLevels.guard >= 3) e.stunMs = Math.max(e.stunMs, 1600);
            this.damageEnemy(e, baseDmg, 'bori', false);
          }
        }
      }

      // Hunter Lv.3: 3-chain flash strikes!
      if (this.boriLevels.hunter >= 3) {
        const extraTargets = [...this.enemies]
          .sort(
            (a, b) =>
              Phaser.Math.Distance.Between(this.boriX, this.boriY, a.x, a.y) -
              Phaser.Math.Distance.Between(this.boriX, this.boriY, b.x, b.y),
          )
          .slice(0, 3);
        const pts: Array<{ x: number; y: number }> = [{ x: this.boriX, y: this.boriY }];
        for (const t of extraTargets) {
          pts.push({ x: t.x, y: t.y });
          t.boriMarkMs = 4500;
          this.damageEnemy(t, Math.round(baseDmg * 1.35), 'bori', true);
        }
        if (pts.length > 1) {
          this.lightnings.push({ points: pts, color: 0xfb7185, elapsedMs: 0, durationMs: 260 });
        }
      }

      // [Bori 4] Synergy: Chain lightning across up to 4 enemies
      if (getSynergyTier(this.synergies, 'bori') >= 2) {
        const chain = [...this.enemies]
          .filter((e) => Phaser.Math.Distance.Between(this.boriX, this.boriY, e.x, e.y) <= 145)
          .slice(0, 4);
        if (chain.length > 0) {
          const pts = [{ x: this.boriX, y: this.boriY }, ...chain.map((e) => ({ x: e.x, y: e.y }))];
          this.lightnings.push({ points: pts, color: 0xfacc15, elapsedMs: 0, durationMs: 280 });
          for (const e of chain) {
            this.damageEnemy(e, Math.round(baseDmg * 0.9), 'bori', false);
          }
        }
      }

      this.cameras.main.shake(120, 0.005);
      this.spawnBurst(this.boriX, this.boriY, 0xfbbf24, 12);
    };

    this.boriDashTarget = {
      x: Phaser.Math.Clamp(tx, ARENA_PAD, ARENA_W - ARENA_PAD),
      y: Phaser.Math.Clamp(ty, ARENA_PAD, ARENA_H - ARENA_PAD),
      leftMs: 230,
      onArrive: onImpact,
    };
  }

  public triggerBoriRecall(): void {
    if (this.phase !== 'playing' || this.boriRecallCdLeftMs > 0) return;
    sfx.unlock();
    sfx.recall();
    this.boriRecallCdLeftMs = 6500;

    this.spawnFloatingText(this.heroX, this.heroY - 22, this.lang === 'ko' ? '이리와!' : 'COME!', '#38bdf8', 10);

    // Pull Bori rapidly to hero + grant shield + vacuum nearby drops
    const shieldAmt = 15 + (this.boriLevels.guard >= 2 ? 35 : this.boriLevels.guard >= 1 ? 20 : 0);
    this.heroShield = Math.max(this.heroShield, shieldAmt);
    this.heroShieldMs = 4500;

    const vacRadius = this.boriLevels.treasure >= 1 ? 255 : 165;
    for (const d of this.drops) {
      if (Phaser.Math.Distance.Between(this.heroX, this.heroY, d.x, d.y) <= vacRadius) {
        d.magnetized = true;
      }
    }
    this.spawnRing(this.heroX, this.heroY, 12, vacRadius * 0.65, 0x38bdf8, 280, 0.14);

    this.boriDashTarget = {
      x: this.heroX,
      y: this.heroY,
      leftMs: 180,
      onArrive: () => {
        this.spawnBurst(this.heroX, this.heroY, 0x38bdf8, 10);
      },
    };
  }

  public triggerUltimate(): void {
    if (this.phase !== 'playing' || this.ultCharge < 100) return;
    sfx.unlock();
    sfx.ult();
    this.ultCharge = 0;
    this.ultBannerMs = 950;
    this.hitStopMs = 55;
    this.cameras.main.shake(300, 0.011);

    const job = JOBS[this.jobId];
    this.spawnFloatingText(
      this.heroX,
      this.heroY - 34,
      `${job.ultName[this.lang]}!!`,
      '#fde047',
      14,
    );

    if (this.jobId === 'angler') {
      // Golden Cast Net: gathers enemies then slams massive fish splash!
      const cx = this.autoAim ? this.heroX : Phaser.Math.Clamp(this.aimX, ARENA_PAD + 40, ARENA_W - ARENA_PAD - 40);
      const cy = this.autoAim ? this.heroY : Phaser.Math.Clamp(this.aimY, ARENA_PAD + 40, ARENA_H - ARENA_PAD - 40);
      this.hazards.push({
        kind: 'ult_net',
        x: cx,
        y: cy,
        radius: 130,
        elapsedMs: 0,
        durationMs: 700,
        damage: Math.round(92 * this.computedStats.damageMult),
        triggered: false,
      });
      this.spawnRing(cx, cy, 20, 135, 0xfacc15, 550, 0.2);
    } else {
      // Cheer Captain: 3 expanding stadium shockwaves + 5s Golden Bori Frenzy!
      this.boriFrenzyMs = 5200;
      this.hypeBuffMs = Math.max(this.hypeBuffMs, 5200);
      for (let wave = 0; wave < 3; wave++) {
        this.time.delayedCall(wave * 170, () => {
          if (this.phase !== 'playing') return;
          this.spawnRing(this.heroX, this.heroY, 18, 215, wave % 2 === 0 ? 0xf472b6 : 0xfacc15, 340, 0.16);
          const dmg = Math.round(38 * this.computedStats.damageMult);
          for (const e of [...this.enemies]) {
            const d = Phaser.Math.Distance.Between(this.heroX, this.heroY, e.x, e.y);
            if (d <= 215 + e.radius) {
              const a = Math.atan2(e.y - this.heroY, e.x - this.heroX);
              e.vx += Math.cos(a) * (e.isBoss ? 40 : 190);
              e.vy += Math.sin(a) * (e.isBoss ? 40 : 190);
              this.damageEnemy(e, dmg, 'hero', wave === 2);
            }
          }
        });
      }
    }

    this.emitSnapshot();
  }

  private updateBori(dt: number): void {
    const dtSec = dt / 1000;
    this.boriAnimTimer += dt;
    if (this.boriAnimTimer > 140) {
      this.boriAnimTimer = 0;
      this.boriAnimFrame = this.boriAnimFrame === 0 ? 1 : 0;
    }

    if (this.boriAttackCdMs > 0) this.boriAttackCdMs -= dt;

    // Guard Bori Lv.2+ periodic knockback pulse & taunt
    if (this.boriLevels.guard >= 1) {
      const tauntR = this.boriLevels.guard >= 3 ? 130 : 75;
      for (const e of this.enemies) {
        if (Phaser.Math.Distance.Between(this.boriX, this.boriY, e.x, e.y) <= tauntR) {
          e.tauntMs = Math.max(e.tauntMs, 800);
        }
      }
    }
    if (this.boriLevels.guard >= 2) {
      this.boriGuardPulseCdMs -= dt;
      if (this.boriGuardPulseCdMs <= 0) {
        this.boriGuardPulseCdMs = 3500;
        this.spawnRing(this.boriX, this.boriY, 8, 62, 0x38bdf8, 260, 0.2);
        for (const e of this.enemies) {
          const d = Phaser.Math.Distance.Between(this.boriX, this.boriY, e.x, e.y);
          if (d <= 62 + e.radius) {
            const a = Math.atan2(e.y - this.boriY, e.x - this.boriX);
            e.vx += Math.cos(a) * (e.isBoss ? 35 : 150);
            e.vy += Math.sin(a) * (e.isBoss ? 35 : 150);
            this.damageEnemy(e, Math.round(14 * this.computedStats.boriDamageMult), 'bori', false);
          }
        }
      }
    }

    // Mascot Lv.2+ slows enemies inside aura
    if (this.boriLevels.mascot >= 2) {
      for (const e of this.enemies) {
        if (Phaser.Math.Distance.Between(this.boriX, this.boriY, e.x, e.y) <= 105) {
          e.slowMs = Math.max(e.slowMs, 260);
        }
      }
    }

    // Active command dash
    if (this.boriDashTarget) {
      this.boriDashTarget.leftMs -= dt;
      this.boriX = Phaser.Math.Linear(this.boriX, this.boriDashTarget.x, Math.min(1, dtSec * 14));
      this.boriY = Phaser.Math.Linear(this.boriY, this.boriDashTarget.y, Math.min(1, dtSec * 14));
      this.particles.push({
        x: this.boriX,
        y: this.boriY,
        vx: 0,
        vy: 0,
        size: 2,
        color: 0xfde047,
        elapsedMs: 0,
        durationMs: 160,
      });
      if (this.boriDashTarget.leftMs <= 0) {
        const fn = this.boriDashTarget.onArrive;
        this.boriDashTarget = null;
        fn();
      }
      return;
    }

    // Autonomous AI: sniff nearby enemies or orbit hero
    const seekRange = this.boriFrenzyMs > 0 ? 220 : 135;
    const target = this.findNearestEnemy(this.heroX, this.heroY, seekRange, this.boriLevels.hunter >= 1);
    const boriSpd =
      (138 + (this.hypeBuffMs > 0 ? 40 : 0) + (this.boriFrenzyMs > 0 ? 75 : 0)) *
      (this.jobId === 'cheer' ? 1 + Math.min(0.25, this.combo * 0.01) : 1);

    if (target) {
      const ang = Math.atan2(target.y - this.boriY, target.x - this.boriX);
      const dist = Phaser.Math.Distance.Between(this.boriX, this.boriY, target.x, target.y);
      this.boriSprite.setFlipX(Math.cos(ang) < 0);
      if (dist > target.radius + 7) {
        this.boriX += Math.cos(ang) * boriSpd * dtSec;
        this.boriY += Math.sin(ang) * boriSpd * dtSec;
      }

      if (dist <= target.radius + 15 && this.boriAttackCdMs <= 0) {
        const cdBase = this.boriFrenzyMs > 0 ? 220 : this.boriLevels.hunter >= 2 ? 320 : 520;
        this.boriAttackCdMs = Math.round(cdBase / (this.hypeBuffMs > 0 ? 1.35 : 1));
        const bossMult = target.isBoss && this.boriLevels.hunter >= 1 ? 1.4 : 1;
        const frenzyMult = this.boriFrenzyMs > 0 ? 1.85 : 1;
        const isCrit = Math.random() < this.computedStats.critChance + (this.boriLevels.hunter >= 2 ? 0.25 : 0);
        const dmg = Math.round(13 * this.computedStats.boriDamageMult * bossMult * frenzyMult * (isCrit ? (this.boriLevels.hunter >= 2 ? 2.2 : 1.7) : 1));

        target.boriMarkMs = 4200; // Marks enemy for Angler Big Catch passive!
        this.damageEnemy(target, dmg, 'bori', isCrit);
        this.spawnBurst(target.x, target.y, 0xfb923c, 5);
        this.boriSprite.setScale(1.25, 0.82);
        this.tweens.add({ targets: this.boriSprite, scaleX: this.getBoriScale(), scaleY: this.getBoriScale(), duration: 120 });
      }
    } else {
      // Orbit smoothly beside Hero
      const orbitA = this.runTimeMs * 0.0028;
      const gx = this.heroX + Math.cos(orbitA) * 28;
      const gy = this.heroY + Math.sin(orbitA) * 22;
      this.boriSprite.setFlipX(gx < this.boriX);
      this.boriX = Phaser.Math.Linear(this.boriX, gx, Math.min(1, dtSec * 6));
      this.boriY = Phaser.Math.Linear(this.boriY, gy, Math.min(1, dtSec * 6));
    }

    this.boriX = Phaser.Math.Clamp(this.boriX, ARENA_PAD, ARENA_W - ARENA_PAD);
    this.boriY = Phaser.Math.Clamp(this.boriY, ARENA_PAD, ARENA_H - ARENA_PAD);
  }

  private getBoriScale(): number {
    let s = 1.0;
    if (this.boriLevels.guard >= 2) s += 0.18;
    if (this.hypeBuffMs > 0 && this.jobId === 'cheer') s += 0.35;
    if (this.boriFrenzyMs > 0) s += 0.35;
    return s;
  }

  private updateBoriAccessoryVisual(): void {
    let best: BoriBranchId | null = null;
    let bestLv = 0;
    for (const b of BORI_BRANCH_LIST) {
      const lv = this.boriLevels[b.id];
      if (lv > bestLv) {
        bestLv = lv;
        best = b.id;
      }
    }
    if (best) {
      this.boriAccSprite.setTexture(`bori_acc_${best}`).setVisible(true);
    } else {
      this.boriAccSprite.setVisible(false);
    }
  }

  // =========================================================================
  // WEAPONS & COMBAT
  // =========================================================================

  private updateWeapons(dt: number): void {
    const atkSpd = this.getEffectiveAttackSpeed();
    const mascotDmgBoost = this.boriLevels.mascot >= 3 && this.isHeroInsideBoriMascotAura() ? 1.3 : 1;
    const seaTier = getSynergyTier(this.synergies, 'sea');

    for (const w of this.weapons) {
      w.cooldownLeft -= dt * atkSpd;
      if (w.cooldownLeft > 0) continue;

      const def = WEAPONS[w.defId];
      if (!def) continue;

      const target = this.autoAim ? this.findNearestEnemy(this.heroX, this.heroY, def.range + 45) : null;
      if (this.autoAim && !target && def.pattern !== 'star_orbit') {
        w.cooldownLeft = 100;
        continue;
      }

      w.cooldownLeft = def.cooldownMs * weaponTierCooldownMult(w.tier);
      const baseDmg = Math.round(def.baseDamage * weaponTierDamageMult(w.tier) * this.computedStats.damageMult * mascotDmgBoost);

      const aimAngle = target
        ? Math.atan2(target.y - this.heroY, target.x - this.heroX)
        : Math.atan2(this.aimY - this.heroY, this.aimX - this.heroX);

      const extraPierce = seaTier >= 1 ? 1 : 0;

      switch (def.pattern) {
        case 'hook': {
          this.spawnProjectile({
            x: this.heroX,
            y: this.heroY,
            vx: Math.cos(aimAngle) * def.projectileSpeed,
            vy: Math.sin(aimAngle) * def.projectileSpeed,
            damage: baseDmg,
            radius: 6,
            pierce: def.pierce + extraPierce,
            lifeMs: 680,
            fromEnemy: false,
            pattern: 'hook',
            color: def.color,
            pullStrength: 34,
            aoeRadius: 28,
            slowMs: seaTier >= 1 ? 1400 : 0,
          });
          break;
        }
        case 'wave_fan': {
          const count = w.tier >= 3 ? 5 : 3;
          const spread = 0.24;
          for (let i = 0; i < count; i++) {
            const offset = (i - (count - 1) / 2) * spread;
            const a = aimAngle + offset;
            this.spawnProjectile({
              x: this.heroX,
              y: this.heroY,
              vx: Math.cos(a) * def.projectileSpeed,
              vy: Math.sin(a) * def.projectileSpeed,
              damage: baseDmg,
              radius: 5,
              pierce: def.pierce + extraPierce,
              lifeMs: 620,
              fromEnemy: false,
              pattern: 'wave_fan',
              color: def.color,
              slowMs: seaTier >= 1 ? 1000 : 0,
            });
          }
          break;
        }
        case 'net_orb': {
          this.spawnProjectile({
            x: this.heroX,
            y: this.heroY,
            vx: Math.cos(aimAngle) * def.projectileSpeed,
            vy: Math.sin(aimAngle) * def.projectileSpeed,
            damage: baseDmg,
            radius: 7,
            pierce: 1,
            lifeMs: 850,
            fromEnemy: false,
            pattern: 'net_orb',
            color: def.color,
            aoeRadius: 46 + w.tier * 6,
            slowMs: 2200,
          });
          break;
        }
        case 'megaphone_beam': {
          this.spawnProjectile({
            x: this.heroX,
            y: this.heroY,
            vx: Math.cos(aimAngle) * def.projectileSpeed,
            vy: Math.sin(aimAngle) * def.projectileSpeed,
            damage: baseDmg,
            radius: 7,
            pierce: def.pierce + extraPierce + w.tier,
            lifeMs: 620,
            fromEnemy: false,
            pattern: 'megaphone_beam',
            color: def.color,
            slowMs: seaTier >= 1 ? 1000 : 0,
          });
          break;
        }
        case 'treat_toss': {
          const boriClose =
            Phaser.Math.Distance.Between(this.heroX, this.heroY, this.boriX, this.boriY) <= 130;
          this.spawnProjectile({
            x: this.heroX,
            y: this.heroY,
            vx: Math.cos(aimAngle) * def.projectileSpeed,
            vy: Math.sin(aimAngle) * def.projectileSpeed,
            damage: Math.round(baseDmg * (boriClose ? 1.45 : 1)),
            radius: 6,
            pierce: 1,
            lifeMs: 760,
            fromEnemy: false,
            pattern: 'treat_toss',
            color: def.color,
            aoeRadius: 44 + w.tier * 5,
          });
          break;
        }
        case 'boom_baton': {
          this.spawnProjectile({
            x: this.heroX,
            y: this.heroY,
            vx: Math.cos(aimAngle) * def.projectileSpeed,
            vy: Math.sin(aimAngle) * def.projectileSpeed,
            damage: baseDmg,
            radius: 6,
            pierce: 99,
            lifeMs: 1150,
            fromEnemy: false,
            pattern: 'boom_baton',
            color: def.color,
          });
          break;
        }
        case 'anchor_slam': {
          const slamX = target ? target.x : this.heroX + Math.cos(aimAngle) * 75;
          const slamY = target ? target.y : this.heroY + Math.sin(aimAngle) * 75;
          const r = 46 + w.tier * 6;
          this.spawnRing(slamX, slamY, 8, r, def.color, 260, 0.28);
          this.spawnBurst(slamX, slamY, def.color, 8);
          for (const e of [...this.enemies]) {
            if (Phaser.Math.Distance.Between(slamX, slamY, e.x, e.y) <= r + e.radius) {
              const ka = Math.atan2(e.y - slamY, e.x - slamX);
              e.vx += Math.cos(ka) * (e.isBoss ? 30 : 155);
              e.vy += Math.sin(ka) * (e.isBoss ? 30 : 155);
              this.damageEnemy(e, baseDmg, 'hero', false);
            }
          }
          break;
        }
        case 'star_orbit': {
          const r = 52 + w.tier * 7;
          this.spawnRing(this.boriX, this.boriY, 10, r, def.color, 240, 0.22);
          for (const e of [...this.enemies]) {
            if (Phaser.Math.Distance.Between(this.boriX, this.boriY, e.x, e.y) <= r + e.radius) {
              this.damageEnemy(e, Math.round(baseDmg * (0.65 + this.computedStats.boriDamageMult * 0.35)), 'bori', false);
            }
          }
          break;
        }
      }
    }
  }

  private spawnProjectile(opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    damage: number;
    radius: number;
    pierce: number;
    lifeMs: number;
    fromEnemy: boolean;
    pattern: string;
    color: number;
    homing?: boolean;
    pullStrength?: number;
    aoeRadius?: number;
    slowMs?: number;
  }): void {
    const tex = opts.fromEnemy
      ? 'proj_enemy'
      : opts.pattern === 'boom_baton' || opts.pattern === 'dash_bolt'
        ? 'proj_star'
        : 'proj_circle';
    const sprite = this.add.image(opts.x, opts.y, tex).setDepth(35);
    if (!opts.fromEnemy) sprite.setTint(opts.color);
    if (opts.radius >= 7) sprite.setScale(1.2);

    this.projectiles.push({
      sprite,
      x: opts.x,
      y: opts.y,
      vx: opts.vx,
      vy: opts.vy,
      damage: opts.damage,
      radius: opts.radius,
      pierceLeft: opts.pierce,
      lifeMs: opts.lifeMs,
      maxLifeMs: opts.lifeMs,
      fromEnemy: opts.fromEnemy,
      pattern: opts.pattern,
      color: opts.color,
      hitIds: new Set<number>(),
      homing: opts.homing,
      pullStrength: opts.pullStrength,
      aoeRadius: opts.aoeRadius,
      slowMs: opts.slowMs,
    });
  }

  private updateProjectiles(dt: number): void {
    const dtSec = dt / 1000;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.lifeMs -= dt;

      if (p.pattern === 'boom_baton') {
        p.sprite.rotation += dtSec * 14;
        if (!p.returning && p.lifeMs < p.maxLifeMs * 0.52) {
          p.returning = true;
          p.hitIds.clear();
        }
        if (p.returning) {
          const ang = Math.atan2(this.heroY - p.y, this.heroX - p.x);
          p.vx = Math.cos(ang) * 285;
          p.vy = Math.sin(ang) * 285;
          if (Phaser.Math.Distance.Between(p.x, p.y, this.heroX, this.heroY) < 14) {
            p.lifeMs = 0;
          }
        }
      } else if (p.homing) {
        const tgt = this.findNearestEnemy(p.x, p.y, 190);
        if (tgt) {
          const ang = Math.atan2(tgt.y - p.y, tgt.x - p.x);
          p.vx = Phaser.Math.Linear(p.vx, Math.cos(ang) * 270, Math.min(1, dtSec * 9));
          p.vy = Phaser.Math.Linear(p.vy, Math.sin(ang) * 270, Math.min(1, dtSec * 9));
        }
      }

      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.sprite.setPosition(Math.round(p.x), Math.round(p.y));

      let remove = p.lifeMs <= 0 || p.x < 8 || p.x > ARENA_W - 8 || p.y < 8 || p.y > ARENA_H - 8;

      if (!remove && p.fromEnemy) {
        if (Phaser.Math.Distance.Between(p.x, p.y, this.heroX, this.heroY) <= p.radius + 8) {
          this.hurtHero(p.damage);
          remove = true;
        }
      } else if (!remove) {
        for (const e of [...this.enemies]) {
          if (p.hitIds.has(e.id)) continue;
          if (Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y) <= p.radius + e.radius) {
            p.hitIds.add(e.id);

            // Angler passive: Bori-marked enemy gets +45% crit & 2x splash!
            const markedBonus = this.jobId === 'angler' && e.boriMarkMs > 0;
            const mascotCrit = this.isHeroInsideBoriMascotAura() ? 0.1 : 0;
            const critRoll = Math.random() < this.computedStats.critChance + mascotCrit + (markedBonus ? 0.45 : 0);
            const finalDmg = Math.round(p.damage * (critRoll ? 1.75 : 1));

            if (p.pullStrength && !e.isBoss) {
              const pullA = Math.atan2(this.heroY - e.y, this.heroX - e.x);
              e.x += Math.cos(pullA) * p.pullStrength * 0.45;
              e.y += Math.sin(pullA) * p.pullStrength * 0.45;
            }
            if (p.slowMs) e.slowMs = Math.max(e.slowMs, p.slowMs);

            this.damageEnemy(e, finalDmg, 'hero', critRoll);

            // Splash AoE
            if (p.aoeRadius) {
              const splashR = markedBonus ? p.aoeRadius * 1.65 : p.aoeRadius;
              this.spawnRing(p.x, p.y, 6, splashR, p.color, 190, 0.24);
              for (const other of [...this.enemies]) {
                if (other.id === e.id) continue;
                if (Phaser.Math.Distance.Between(p.x, p.y, other.x, other.y) <= splashR + other.radius) {
                  if (p.slowMs) other.slowMs = Math.max(other.slowMs, p.slowMs);
                  this.damageEnemy(other, Math.round(finalDmg * (markedBonus ? 0.9 : 0.6)), 'hero', false);
                }
              }
            }

            // [Sea 4] Chain Splash Burst
            if (getSynergyTier(this.synergies, 'sea') >= 2 && Math.random() < 0.32) {
              this.spawnRing(e.x, e.y, 5, 38, 0x38bdf8, 170, 0.22);
              for (const other of [...this.enemies]) {
                if (other.id !== e.id && Phaser.Math.Distance.Between(e.x, e.y, other.x, other.y) <= 42) {
                  this.damageEnemy(other, Math.round(finalDmg * 0.5), 'hero', false);
                }
              }
            }

            p.pierceLeft -= 1;
            if (p.pierceLeft <= 0) {
              remove = true;
              break;
            }
          }
        }
      }

      if (remove) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private damageEnemy(e: EnemyEntity, amount: number, source: 'hero' | 'bori', isCrit: boolean): void {
    if (e.hp <= 0) return;
    const dmg = Math.max(1, amount);
    e.hp -= dmg;
    e.flashMs = 85;

    if (source === 'hero') this.heroDamageTotal += dmg;
    else this.boriDamageTotal += dmg;

    const ultGain = (source === 'bori' ? 0.55 : 0.45) * (this.boriLevels.mascot >= 3 && this.isHeroInsideBoriMascotAura() ? 1.5 : 1);
    this.ultCharge = Math.min(100, this.ultCharge + ultGain);

    sfx.hit(this.combo, isCrit);

    // [Cheer 4] Sonic Nova on Crit
    if (isCrit && source === 'hero' && getSynergyTier(this.synergies, 'cheer') >= 2) {
      this.spawnRing(e.x, e.y, 6, 44, 0xf472b6, 170, 0.22);
      for (const other of [...this.enemies]) {
        if (other.id !== e.id && Phaser.Math.Distance.Between(e.x, e.y, other.x, other.y) <= 44 + other.radius) {
          other.hp -= Math.round(dmg * 0.4);
          other.flashMs = 60;
        }
      }
    }

    if (isCrit) {
      this.hitStopMs = Math.max(this.hitStopMs, 22);
    }

    const color = source === 'bori' ? '#fb923c' : isCrit ? '#fde047' : '#ffffff';
    this.spawnFloatingText(
      e.x + (Math.random() - 0.5) * 10,
      e.y - e.radius - 4,
      isCrit ? `${dmg}!` : `${dmg}`,
      color,
      isCrit ? 11 : 9,
    );

    if (e.hp <= 0) {
      this.killEnemy(e);
    }
  }

  private killEnemy(e: EnemyEntity): void {
    const idx = this.enemies.indexOf(e);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);

    e.sprite.destroy();
    e.shadow.destroy();
    e.hpBarBg?.destroy();
    e.hpBarFill?.destroy();
    e.markIcon?.destroy();

    this.kills += 1;
    this.combo += 1;
    this.comboTimerMs = 3400;
    this.ultCharge = Math.min(100, this.ultCharge + (e.isBoss ? 35 : 2.6));
    sfx.kill();
    this.spawnBurst(e.x, e.y, e.isBoss ? 0xfacc15 : 0xff6b97, e.isBoss ? 24 : 8);

    // Drops
    const goldVal = Math.max(1, Math.round(e.gold * this.computedStats.goldMult));
    const coinCount = e.kind === 'gold_slime' || e.isBoss ? 6 : 1;
    for (let i = 0; i < coinCount; i++) {
      this.spawnDrop(
        'coin',
        e.x + (Math.random() - 0.5) * 18,
        e.y + (Math.random() - 0.5) * 18,
        Math.max(1, Math.round(goldVal / coinCount)),
      );
    }
    this.spawnDrop('xp', e.x + (Math.random() - 0.5) * 12, e.y + (Math.random() - 0.5) * 12, e.xp);

    // Treasure Bori Lv.2+ bonus snack/gold drop on Bori-marked kills
    const snackChance = e.boriMarkMs > 0 && this.boriLevels.treasure >= 2 ? 0.25 : 0.045;
    if (Math.random() < snackChance) {
      this.spawnDrop('snack', e.x, e.y, 16);
    }

    // Stage Boss defeated -> VICTORY!
    if (e.kind === 'stage_boss') {
      this.hitStopMs = 120;
      this.cameras.main.shake(380, 0.014);
      sfx.waveClear();
      this.time.delayedCall(550, () => {
        if (this.phase !== 'playing') return;
        this.clearArenaEntities();
        this.phase = 'victory';
        this.emitSnapshot();
      });
    } else if (e.kind === 'mid_boss') {
      this.hitStopMs = 80;
      this.cameras.main.shake(260, 0.01);
      // Ending wave 5 early once mid-boss falls feels super rewarding!
      this.waveTimeLeftMs = Math.min(this.waveTimeLeftMs, 1200);
    }
  }

  private hurtHero(rawDamage: number): void {
    if (this.heroInvulnMs > 0 || this.phase !== 'playing') return;
    let dmg = Math.max(1, rawDamage - this.computedStats.armor);
    if (this.heroShield > 0) {
      const absorbed = Math.min(this.heroShield, dmg);
      this.heroShield -= absorbed;
      dmg -= absorbed;
    }
    this.heroInvulnMs = 680;
    this.heroFlashMs = 180;
    sfx.hurt();
    this.cameras.main.shake(150, 0.008);

    if (dmg > 0) {
      this.heroHp -= dmg;
      this.spawnFloatingText(this.heroX, this.heroY - 18, `-${dmg}`, '#f43f5e', 11);
    } else {
      this.spawnFloatingText(this.heroX, this.heroY - 18, 'BLOCK!', '#38bdf8', 10);
    }

    if (this.heroHp <= 0) {
      this.heroHp = 0;
      this.clearArenaEntities();
      this.phase = 'defeat';
      this.emitSnapshot();
    }
  }

  private healHero(amount: number, showText = true): void {
    const before = this.heroHp;
    this.heroHp = Math.min(this.computedStats.maxHp, this.heroHp + amount);
    const actual = Math.round(this.heroHp - before);
    if (showText && actual > 0) {
      this.spawnFloatingText(this.heroX, this.heroY - 18, `+${actual}`, '#34d399', 10);
    }
  }

  // =========================================================================
  // SPAWNING, ENEMY AI & BOSS PATTERNS
  // =========================================================================

  private updateSpawningAndWave(dt: number): void {
    const waveDef = WAVES[this.waveIndex];
    const hasStageBoss = this.enemies.some((e) => e.kind === 'stage_boss');

    // On Stage Boss wave, wave only ends when Stage Boss is defeated!
    if (!hasStageBoss) {
      this.waveTimeLeftMs -= dt;
      if (this.waveTimeLeftMs <= 0) {
        this.finishCurrentWave();
        return;
      }
    }

    this.spawnTimerMs -= dt;
    if (this.spawnTimerMs <= 0 && this.enemies.length < waveDef.maxAlive) {
      this.spawnTimerMs = waveDef.spawnIntervalMs;
      this.spawnWaveEnemy(waveDef);
    }
  }

  private spawnWaveEnemy(waveDef: (typeof WAVES)[number]): void {
    const entries = Object.entries(waveDef.weights) as Array<[EnemyKind, number]>;
    const totalW = entries.reduce((acc, [, w]) => acc + w, 0);
    let r = Math.random() * totalW;
    let picked: EnemyKind = 'swarmer';
    for (const [k, w] of entries) {
      r -= w;
      if (r <= 0) {
        picked = k;
        break;
      }
    }

    // Spawn around arena edge away from hero
    let sx = ARENA_PAD + 10;
    let sy = ARENA_PAD + 10;
    for (let tries = 0; tries < 8; tries++) {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) {
        sx = Phaser.Math.Between(ARENA_PAD + 12, ARENA_W - ARENA_PAD - 12);
        sy = ARENA_PAD + 10;
      } else if (side === 1) {
        sx = Phaser.Math.Between(ARENA_PAD + 12, ARENA_W - ARENA_PAD - 12);
        sy = ARENA_H - ARENA_PAD - 10;
      } else if (side === 2) {
        sx = ARENA_PAD + 10;
        sy = Phaser.Math.Between(ARENA_PAD + 12, ARENA_H - ARENA_PAD - 12);
      } else {
        sx = ARENA_W - ARENA_PAD - 10;
        sy = Phaser.Math.Between(ARENA_PAD + 12, ARENA_H - ARENA_PAD - 12);
      }
      if (Phaser.Math.Distance.Between(sx, sy, this.heroX, this.heroY) > 125) break;
    }

    this.createEnemy(picked, sx, sy, waveDef.hpScale);
  }

  private spawnBoss(kind: 'mid_boss' | 'stage_boss', hpScale: number): void {
    if (this.bossSpawned) return;
    this.bossSpawned = true;
    this.createEnemy(kind, ARENA_W / 2 + 135, ARENA_H / 2 - 18, hpScale);
  }

  private createEnemy(kind: EnemyKind, x: number, y: number, hpScale: number): void {
    const def = ENEMIES[kind];
    const maxHp = Math.round(def.maxHp * (def.isBoss ? 1 : hpScale));
    const shadow = this.add.image(x, y + def.radius * 0.72, 'shadow').setDepth(8).setScale(def.radius / 10);
    const sprite = this.add.image(x, y, def.textureKey).setDepth(def.isBoss ? 25 : 15);
    const markIcon = this.add.circle(x, y - def.radius - 6, 3, 0xfb923c).setStrokeStyle(1, PAL.inkHex).setDepth(30).setVisible(false);

    let hpBarBg: Phaser.GameObjects.Rectangle | undefined;
    let hpBarFill: Phaser.GameObjects.Rectangle | undefined;
    if (!def.isBoss && maxHp >= 75) {
      hpBarBg = this.add.rectangle(x, y - def.radius - 6, 20, 3, PAL.inkHex).setDepth(28);
      hpBarFill = this.add.rectangle(x, y - def.radius - 6, 18, 2, 0xf43f5e).setDepth(29);
    }

    this.enemies.push({
      id: this.enemySeq++,
      kind,
      sprite,
      shadow,
      hpBarBg,
      hpBarFill,
      markIcon,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      speed: def.speed,
      damage: def.damage,
      radius: def.radius,
      gold: def.gold,
      xp: def.xp,
      isBoss: Boolean(def.isBoss),
      isMidBoss: Boolean(def.isMidBoss),
      flashMs: 0,
      stunMs: 0,
      slowMs: 0,
      boriMarkMs: 0,
      tauntMs: 0,
      aiTimerMs: 1400 + Math.random() * 900,
      state: 'chase',
      chargeDirX: 0,
      chargeDirY: 0,
      bossPhase: 1,
      spiralAngle: 0,
      hitContactCdMs: 0,
    });
  }

  private updateEnemies(dt: number): void {
    const dtSec = dt / 1000;

    for (const e of [...this.enemies]) {
      if (e.flashMs > 0) e.flashMs -= dt;
      if (e.stunMs > 0) e.stunMs -= dt;
      if (e.slowMs > 0) e.slowMs -= dt;
      if (e.boriMarkMs > 0) e.boriMarkMs -= dt;
      if (e.tauntMs > 0) e.tauntMs -= dt;
      if (e.hitContactCdMs > 0) e.hitContactCdMs -= dt;

      // Decay knockback velocity
      e.vx *= Math.pow(0.06, dtSec);
      e.vy *= Math.pow(0.06, dtSec);

      const targetX = e.tauntMs > 0 ? this.boriX : this.heroX;
      const targetY = e.tauntMs > 0 ? this.boriY : this.heroY;
      const dist = Phaser.Math.Distance.Between(e.x, e.y, targetX, targetY);
      const ang = Math.atan2(targetY - e.y, targetX - e.x);
      const slowMult = e.slowMs > 0 ? 0.55 : 1;

      if (e.stunMs <= 0) {
        if (e.kind === 'gold_slime') {
          // Runs away / skirts hero
          const fleeAng = dist < 130 ? ang + Math.PI + Math.sin(this.runTimeMs * 0.004 + e.id) * 0.7 : ang + 1.2;
          e.x += Math.cos(fleeAng) * e.speed * slowMult * dtSec;
          e.y += Math.sin(fleeAng) * e.speed * slowMult * dtSec;
        } else if (e.kind === 'charger') {
          if (e.state === 'chase') {
            e.x += Math.cos(ang) * e.speed * slowMult * dtSec;
            e.y += Math.sin(ang) * e.speed * slowMult * dtSec;
            e.aiTimerMs -= dt;
            if (dist < 125 && e.aiTimerMs <= 0) {
              e.state = 'windup';
              e.aiTimerMs = 620;
              e.chargeDirX = Math.cos(ang);
              e.chargeDirY = Math.sin(ang);
            }
          } else if (e.state === 'windup') {
            e.aiTimerMs -= dt;
            if (e.aiTimerMs <= 0) {
              e.state = 'charge';
              e.aiTimerMs = 420;
            }
          } else if (e.state === 'charge') {
            e.x += e.chargeDirX * e.speed * 3.2 * dtSec;
            e.y += e.chargeDirY * e.speed * 3.2 * dtSec;
            e.aiTimerMs -= dt;
            if (e.aiTimerMs <= 0) {
              e.state = 'chase';
              e.aiTimerMs = 2200;
            }
          }
        } else if (e.kind === 'spitter') {
          const moveSign = dist > 135 ? 1 : dist < 85 ? -0.7 : 0;
          e.x += Math.cos(ang) * e.speed * moveSign * slowMult * dtSec;
          e.y += Math.sin(ang) * e.speed * moveSign * slowMult * dtSec;
          e.aiTimerMs -= dt;
          if (e.aiTimerMs <= 0 && dist < 240) {
            e.aiTimerMs = 2150;
            this.spawnProjectile({
              x: e.x,
              y: e.y,
              vx: Math.cos(ang) * 118,
              vy: Math.sin(ang) * 118,
              damage: e.damage,
              radius: 5,
              pierce: 1,
              lifeMs: 2200,
              fromEnemy: true,
              pattern: 'enemy_shot',
              color: 0xef4444,
            });
          }
        } else if (e.kind === 'mid_boss') {
          this.updateMidBossAi(e, dt, dtSec, ang, slowMult);
        } else if (e.kind === 'stage_boss') {
          this.updateStageBossAi(e, dt, dtSec, ang, slowMult);
        } else {
          // swarmer / brute
          e.x += Math.cos(ang) * e.speed * slowMult * dtSec;
          e.y += Math.sin(ang) * e.speed * slowMult * dtSec;
        }
      }

      e.x = Phaser.Math.Clamp(e.x + e.vx * dtSec, ARENA_PAD, ARENA_W - ARENA_PAD);
      e.y = Phaser.Math.Clamp(e.y + e.vy * dtSec, ARENA_PAD, ARENA_H - ARENA_PAD);

      // Soft separation between normal enemies
      if (!e.isBoss) {
        for (const other of this.enemies) {
          if (other.id <= e.id || other.isBoss) continue;
          const dx = e.x - other.x;
          const dy = e.y - other.y;
          const d = Math.hypot(dx, dy);
          const minD = (e.radius + other.radius) * 0.85;
          if (d > 0.1 && d < minD) {
            const push = (minD - d) * 0.35;
            e.x += (dx / d) * push;
            e.y += (dy / d) * push;
            other.x -= (dx / d) * push;
            other.y -= (dy / d) * push;
          }
        }
      }

      // Contact damage with Hero
      if (e.hitContactCdMs <= 0 && Phaser.Math.Distance.Between(e.x, e.y, this.heroX, this.heroY) <= e.radius + 9) {
        e.hitContactCdMs = 450;
        this.hurtHero(e.damage);
      }

      // Sync visuals
      e.sprite.setPosition(Math.round(e.x), Math.round(e.y));
      e.sprite.setFlipX(this.heroX < e.x);
      if (e.flashMs > 0) e.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      else if (e.stunMs > 0) e.sprite.setTint(0xfde047).setTintMode(Phaser.TintModes.MULTIPLY);
      else if (e.slowMs > 0) e.sprite.setTint(0x7dd3fc).setTintMode(Phaser.TintModes.MULTIPLY);
      else if (e.kind === 'stage_boss' && e.bossPhase === 2) e.sprite.setTint(0xfda4af).setTintMode(Phaser.TintModes.MULTIPLY);
      else e.sprite.clearTint();

      e.shadow.setPosition(Math.round(e.x), Math.round(e.y + e.radius * 0.72));
      if (e.markIcon) {
        e.markIcon.setVisible(e.boriMarkMs > 0);
        e.markIcon.setPosition(Math.round(e.x), Math.round(e.y - e.radius - 7));
      }
      if (e.hpBarBg && e.hpBarFill) {
        e.hpBarBg.setPosition(Math.round(e.x), Math.round(e.y - e.radius - 6));
        e.hpBarFill.setPosition(Math.round(e.x), Math.round(e.y - e.radius - 6));
        e.hpBarFill.width = Math.max(0, 18 * (e.hp / e.maxHp));
      }
    }
  }

  private updateMidBossAi(e: EnemyEntity, dt: number, dtSec: number, ang: number, slowMult: number): void {
    if (e.state === 'chase') {
      e.x += Math.cos(ang) * e.speed * slowMult * dtSec;
      e.y += Math.sin(ang) * e.speed * slowMult * dtSec;
      e.aiTimerMs -= dt;
      if (e.aiTimerMs <= 0) {
        e.state = 'windup';
        e.aiTimerMs = 750;
        e.chargeDirX = Math.cos(ang);
        e.chargeDirY = Math.sin(ang);
      }
    } else if (e.state === 'windup') {
      e.aiTimerMs -= dt;
      if (e.aiTimerMs <= 0) {
        e.state = 'charge';
        e.aiTimerMs = 560;
        // Fire 10-way carousel ring burst on launch
        for (let k = 0; k < 10; k++) {
          const a = (Math.PI * 2 * k) / 10 + e.spiralAngle;
          this.spawnProjectile({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 115,
            vy: Math.sin(a) * 115,
            damage: 13,
            radius: 5,
            pierce: 1,
            lifeMs: 2300,
            fromEnemy: true,
            pattern: 'boss_orb',
            color: 0xef4444,
          });
        }
        e.spiralAngle += 0.35;
      }
    } else if (e.state === 'charge') {
      e.x += e.chargeDirX * 215 * dtSec;
      e.y += e.chargeDirY * 215 * dtSec;
      e.aiTimerMs -= dt;
      if (e.aiTimerMs <= 0) {
        e.state = 'chase';
        e.aiTimerMs = 2200;
      }
    }
  }

  private updateStageBossAi(e: EnemyEntity, dt: number, dtSec: number, ang: number, slowMult: number): void {
    if (e.bossPhase === 1 && e.hp <= e.maxHp * 0.5) {
      e.bossPhase = 2;
      sfx.bossWarn();
      this.cameras.main.shake(260, 0.01);
      this.spawnFloatingText(e.x, e.y - 34, this.lang === 'ko' ? '2페이즈 폭주!' : 'PHASE 2 ENRAGE!', '#f43f5e', 13);
      // Split 4 mini balloon slimes
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 2 * i) / 4;
        this.createEnemy('swarmer', e.x + Math.cos(a) * 42, e.y + Math.sin(a) * 42, 2.2);
      }
    }

    const spd = e.speed * (e.bossPhase === 2 ? 1.25 : 1) * slowMult;
    e.x += Math.cos(ang) * spd * dtSec;
    e.y += Math.sin(ang) * spd * dtSec;

    e.aiTimerMs -= dt;
    if (e.aiTimerMs <= 0) {
      e.aiTimerMs = e.bossPhase === 2 ? 1750 : 2300;
      // Pattern 1: Telegraphed cotton-candy slam circles near Hero
      const slams = e.bossPhase === 2 ? 2 : 1;
      for (let s = 0; s < slams; s++) {
        this.hazards.push({
          kind: 'boss_slam',
          x: Phaser.Math.Clamp(this.heroX + (s === 0 ? 0 : (Math.random() - 0.5) * 90), ARENA_PAD + 30, ARENA_W - ARENA_PAD - 30),
          y: Phaser.Math.Clamp(this.heroY + (s === 0 ? 0 : (Math.random() - 0.5) * 70), ARENA_PAD + 30, ARENA_H - ARENA_PAD - 30),
          radius: 40,
          elapsedMs: 0,
          durationMs: 920,
          damage: 20,
          triggered: false,
        });
      }

      // Pattern 2: Berry spiral burst
      const count = e.bossPhase === 2 ? 12 : 8;
      for (let k = 0; k < count; k++) {
        const a = (Math.PI * 2 * k) / count + e.spiralAngle;
        this.spawnProjectile({
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * (e.bossPhase === 2 ? 126 : 108),
          vy: Math.sin(a) * (e.bossPhase === 2 ? 126 : 108),
          damage: 14,
          radius: 5,
          pierce: 1,
          lifeMs: 2600,
          fromEnemy: true,
          pattern: 'boss_orb',
          color: 0xdb2777,
        });
      }
      e.spiralAngle += 0.42;
    }
  }

  // =========================================================================
  // DROPS, HAZARDS & FX
  // =========================================================================

  private spawnDrop(kind: 'coin' | 'xp' | 'snack', x: number, y: number, value: number): void {
    const tex = kind === 'coin' ? 'drop_coin' : kind === 'xp' ? 'drop_xp' : 'drop_snack';
    const sprite = this.add
      .image(
        Phaser.Math.Clamp(x, ARENA_PAD, ARENA_W - ARENA_PAD),
        Phaser.Math.Clamp(y, ARENA_PAD, ARENA_H - ARENA_PAD),
        tex,
      )
      .setDepth(12);
    this.drops.push({
      kind,
      sprite,
      x: sprite.x,
      y: sprite.y,
      value,
      lifeMs: 18000,
      magnetized: false,
    });
  }

  private updateDrops(dt: number): void {
    const dtSec = dt / 1000;
    const heroReach = this.computedStats.pickupRange;
    const boriReach = this.boriLevels.treasure >= 1 ? 68 : 34;

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.lifeMs -= dt;
      const distHero = Phaser.Math.Distance.Between(d.x, d.y, this.heroX, this.heroY);
      const distBori = Phaser.Math.Distance.Between(d.x, d.y, this.boriX, this.boriY);

      if (distHero <= heroReach || distBori <= boriReach) d.magnetized = true;

      if (d.magnetized) {
        const ang = Math.atan2(this.heroY - d.y, this.heroX - d.x);
        d.x += Math.cos(ang) * 280 * dtSec;
        d.y += Math.sin(ang) * 280 * dtSec;
      }

      d.sprite.setPosition(Math.round(d.x), Math.round(d.y + Math.sin(this.runTimeMs * 0.008 + i) * 1.5));

      if (distHero <= 14 || (d.magnetized && distHero <= 18)) {
        if (d.kind === 'coin') {
          this.gold += d.value;
          sfx.coin();
        } else if (d.kind === 'xp') {
          this.gainXp(d.value);
        } else {
          const healMult = getSynergyTier(this.synergies, 'snack') >= 1 ? 1.4 : 1;
          this.healHero(Math.round(d.value * healMult), true);
          if (getSynergyTier(this.synergies, 'snack') >= 2) {
            this.heroShield = Math.max(this.heroShield, 25);
            this.heroShieldMs = Math.max(this.heroShieldMs, 3000);
          }
          sfx.snack();
        }
        d.sprite.destroy();
        this.drops.splice(i, 1);
      } else if (d.lifeMs <= 0) {
        d.sprite.destroy();
        this.drops.splice(i, 1);
      }
    }
  }

  private gainXp(amount: number): void {
    this.xp += amount;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = Math.round(this.xpToNext * 1.32 + 12);
      this.recomputeStats();
      this.healHero(10, false);
      this.spawnRing(this.heroX, this.heroY, 10, 54, 0x38bdf8, 280, 0.2);
      this.spawnFloatingText(this.heroX, this.heroY - 26, `LV.${this.level}!`, '#38bdf8', 12);
      sfx.merge();
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.elapsedMs += dt;

      if (h.kind === 'water_slow') {
        for (const e of this.enemies) {
          if (Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
            e.slowMs = Math.max(e.slowMs, 500);
          }
        }
      } else if (h.kind === 'ult_net') {
        // Pull enemies smoothly toward net center
        for (const e of this.enemies) {
          if (Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
            if (!e.isBoss) {
              e.x = Phaser.Math.Linear(e.x, h.x, 0.12);
              e.y = Phaser.Math.Linear(e.y, h.y, 0.12);
            }
          }
        }
        if (!h.triggered && h.elapsedMs >= h.durationMs - 80) {
          h.triggered = true;
          this.cameras.main.shake(220, 0.01);
          this.spawnRing(h.x, h.y, 16, h.radius + 12, 0x38bdf8, 340, 0.35);
          this.spawnBurst(h.x, h.y, 0xfacc15, 22);
          for (const e of [...this.enemies]) {
            if (Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y) <= h.radius + 14 + e.radius) {
              e.stunMs = Math.max(e.stunMs, 1400);
              this.damageEnemy(e, h.damage, 'hero', true);
            }
          }
        }
      } else if (h.kind === 'boss_slam') {
        if (!h.triggered && h.elapsedMs >= h.durationMs) {
          h.triggered = true;
          this.spawnRing(h.x, h.y, 10, h.radius, 0xf43f5e, 240, 0.32);
          this.spawnBurst(h.x, h.y, 0xf9a8d4, 12);
          if (Phaser.Math.Distance.Between(h.x, h.y, this.heroX, this.heroY) <= h.radius + 7) {
            this.hurtHero(h.damage);
          }
        }
      }

      if (h.elapsedMs >= h.durationMs) {
        this.hazards.splice(i, 1);
      }
    }
  }

  private updateFx(dt: number): void {
    const dtSec = dt / 1000;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].elapsedMs += dt;
      if (this.rings[i].elapsedMs >= this.rings[i].durationMs) this.rings.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.elapsedMs += dt;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      if (p.elapsedMs >= p.durationMs) this.particles.splice(i, 1);
    }
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].elapsedMs += dt;
      if (this.lightnings[i].elapsedMs >= this.lightnings[i].durationMs) this.lightnings.splice(i, 1);
    }
  }

  private renderFxLayers(): void {
    this.groundGfx.clear();
    this.fxGfx.clear();
    this.reticleGfx.clear();

    // Mascot Bori Aura Ring on ground
    if (this.boriLevels.mascot >= 1) {
      const auraR = this.boriLevels.mascot >= 2 ? 105 : 75;
      this.groundGfx.fillStyle(0xfacc15, 0.08);
      this.groundGfx.fillCircle(this.boriX, this.boriY, auraR);
      this.groundGfx.lineStyle(1.5, 0xfacc15, 0.55);
      this.groundGfx.strokeCircle(this.boriX, this.boriY, auraR);
    }

    // Hazards & Boss telegraphs
    for (const h of this.hazards) {
      const t = Phaser.Math.Clamp(h.elapsedMs / h.durationMs, 0, 1);
      if (h.kind === 'water_slow') {
        this.groundGfx.fillStyle(0x38bdf8, 0.24 * (1 - t));
        this.groundGfx.fillCircle(h.x, h.y, h.radius);
      } else if (h.kind === 'boss_slam') {
        this.groundGfx.fillStyle(PAL.telegraphRed, 0.14 + t * 0.22);
        this.groundGfx.fillCircle(h.x, h.y, h.radius * t);
        this.groundGfx.lineStyle(2, PAL.telegraphRed, 0.9);
        this.groundGfx.strokeCircle(h.x, h.y, h.radius);
      } else if (h.kind === 'ult_net') {
        this.groundGfx.fillStyle(0xfacc15, 0.16);
        this.groundGfx.fillCircle(h.x, h.y, h.radius);
        this.groundGfx.lineStyle(2, 0xfacc15, 0.9);
        this.groundGfx.strokeCircle(h.x, h.y, h.radius * (1 - t * 0.25));
      }
    }

    // Charger / Mid-Boss red telegraph lines during windup
    for (const e of this.enemies) {
      if (e.state === 'windup') {
        const len = e.isBoss ? 155 : 98;
        this.groundGfx.lineStyle(e.isBoss ? 6 : 3, PAL.telegraphRed, 0.5);
        this.groundGfx.beginPath();
        this.groundGfx.moveTo(e.x, e.y);
        this.groundGfx.lineTo(e.x + e.chargeDirX * len, e.y + e.chargeDirY * len);
        this.groundGfx.strokePath();
      }
    }

    // Hero shield bubble
    if (this.heroShield > 0) {
      this.fxGfx.lineStyle(2, PAL.shieldBlue, 0.85);
      this.fxGfx.strokeCircle(this.heroX, this.heroY, 18);
    }

    // Expanding rings
    for (const r of this.rings) {
      const t = Phaser.Math.Clamp(r.elapsedMs / r.durationMs, 0, 1);
      const rad = Phaser.Math.Linear(r.startR, r.endR, t);
      this.fxGfx.fillStyle(r.color, r.fillAlpha * (1 - t));
      this.fxGfx.fillCircle(r.x, r.y, rad);
      this.fxGfx.lineStyle(2, r.color, 0.9 * (1 - t));
      this.fxGfx.strokeCircle(r.x, r.y, rad);
    }

    // Particles
    for (const p of this.particles) {
      const alpha = 1 - p.elapsedMs / p.durationMs;
      this.fxGfx.fillStyle(p.color, alpha);
      this.fxGfx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }

    // Chain lightnings
    for (const l of this.lightnings) {
      const alpha = 1 - l.elapsedMs / l.durationMs;
      this.fxGfx.lineStyle(2, l.color, alpha);
      this.fxGfx.beginPath();
      for (let idx = 0; idx < l.points.length; idx++) {
        const pt = l.points[idx];
        if (idx === 0) this.fxGfx.moveTo(pt.x, pt.y);
        else this.fxGfx.lineTo(pt.x, pt.y);
      }
      this.fxGfx.strokePath();
    }

    // Manual aim reticle
    if (!this.autoAim && this.phase === 'playing') {
      this.reticleGfx.lineStyle(1.5, 0xfde047, 0.95);
      this.reticleGfx.strokeCircle(this.aimX, this.aimY, 6);
      this.reticleGfx.fillStyle(0xf43f5e, 1);
      this.reticleGfx.fillRect(Math.round(this.aimX) - 1, Math.round(this.aimY) - 1, 2, 2);
    }
  }

  private syncActorVisuals(): void {
    this.heroSprite.setTexture(this.heroTexKey(this.heroAnimFrame));
    this.heroSprite.setPosition(Math.round(this.heroX), Math.round(this.heroY));
    this.heroSprite.setFlipX(this.facingX < -0.05);
    this.heroShadow.setPosition(Math.round(this.heroX), Math.round(this.heroY + 13));

    if (this.heroFlashMs > 0) this.heroSprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (this.heroInvulnMs > 0 && Math.floor(this.runTimeMs / 65) % 2 === 0) {
      this.heroSprite.clearTint();
      this.heroSprite.setAlpha(0.55);
    } else {
      this.heroSprite.clearTint();
      this.heroSprite.setAlpha(1);
    }

    const bs = this.getBoriScale();
    this.boriSprite.setTexture(`bori_${this.boriAnimFrame}`);
    this.boriSprite.setPosition(Math.round(this.boriX), Math.round(this.boriY));
    this.boriSprite.setScale(bs);
    if (this.boriFrenzyMs > 0) this.boriSprite.setTint(0xfde047);
    else this.boriSprite.clearTint();

    this.boriShadow.setPosition(Math.round(this.boriX), Math.round(this.boriY + 7 * bs));
    this.boriAccSprite.setPosition(Math.round(this.boriX), Math.round(this.boriY - 10 * bs));
  }

  // =========================================================================
  // WAVE TRANSITIONS (EVOLUTION + SHOP)
  // =========================================================================

  private finishCurrentWave(): void {
    // Auto-collect remaining coins/xp on arena so nothing feels wasted!
    for (const d of this.drops) {
      if (d.kind === 'coin') this.gold += d.value;
      else if (d.kind === 'xp') this.gainXp(d.value);
    }
    this.clearArenaEntities();
    sfx.waveClear();

    const clearedWaveNum = this.waveIndex + 1;
    if (clearedWaveNum >= WAVES.length) {
      this.phase = 'victory';
      this.emitSnapshot();
      return;
    }

    // Check Bori Evolution milestone (Waves 3, 6, 9)
    if (BORI_EVO_WAVES.has(clearedWaveNum)) {
      const available = BORI_BRANCH_LIST.map((b) => b.id).filter((id) => this.boriLevels[id] < 3);
      if (available.length > 0) {
        this.boriEvoChoices = available;
        this.pendingBoriEvo = true;
        this.phase = 'bori_evo';
        this.emitSnapshot();
        return;
      }
    }

    this.openShop();
  }

  private openShop(): void {
    this.phase = 'shop';
    this.rerollCost = this.boriLevels.treasure >= 3 ? 0 : 4 + this.waveIndex;
    this.healCost = 8 + this.waveIndex * 2;
    this.healUsedThisWave = false;
    this.shopCards = rollShopCards(this.waveIndex + 1, this.weapons, this.shopCards, true);
    this.emitSnapshot();
  }

  // =========================================================================
  // HELPERS
  // =========================================================================

  private heroTexKey(frame: 0 | 1): string {
    return `hero_${this.jobId}_${frame}`;
  }

  private recomputeStats(): void {
    const res = computeStats(this.jobId, this.level, this.weapons, this.relicIds, this.boriLevels);
    this.computedStats = res.stats;
    this.synergies = res.synergies;
    this.heroHp = Math.min(this.heroHp, this.computedStats.maxHp);
  }

  private findNearestEnemy(x: number, y: number, maxDist: number, preferBoss = false): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestScore = Infinity;
    for (const e of this.enemies) {
      const d = Phaser.Math.Distance.Between(x, y, e.x, e.y);
      if (d > maxDist) continue;
      const score = preferBoss && e.isBoss ? d * 0.45 : d;
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  private spawnRing(x: number, y: number, startR: number, endR: number, color: number, durationMs: number, fillAlpha = 0.2): void {
    this.rings.push({ x, y, startR, endR, color, elapsedMs: 0, durationMs, fillAlpha });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 78;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: Math.random() < 0.5 ? 2 : 3,
        color,
        elapsedMs: 0,
        durationMs: 240 + Math.random() * 140,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, fontSize = 10): void {
    const t = this.add
      .text(Math.round(x), Math.round(y), text, {
        fontFamily: 'monospace, sans-serif',
        fontSize: `${fontSize}px`,
        fontStyle: 'bold',
        color,
        stroke: PAL.ink,
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(80);
    this.tweens.add({
      targets: t,
      y: y - 18,
      alpha: 0,
      duration: 540,
      ease: 'Cubic.Out',
      onComplete: () => t.destroy(),
    });
  }

  private clearArenaEntities(): void {
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.shadow.destroy();
      e.hpBarBg?.destroy();
      e.hpBarFill?.destroy();
      e.markIcon?.destroy();
    }
    this.enemies = [];

    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles = [];

    for (const d of this.drops) d.sprite.destroy();
    this.drops = [];

    this.hazards = [];
    this.rings = [];
    this.particles = [];
    this.lightnings = [];
    this.groundGfx?.clear();
    this.fxGfx?.clear();
    this.reticleGfx?.clear();
  }

  private emitSnapshot(): void {
    if (!this.onSnapshot || !this.computedStats) return;
    this.onSnapshot(this.getSnapshot());
  }
}

export { BORI_BRANCHES };
