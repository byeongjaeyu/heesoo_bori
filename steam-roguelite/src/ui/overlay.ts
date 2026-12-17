import { BORI_BRANCHES } from '../data/bori';
import { JOB_LIST, JOBS } from '../data/jobs';
import { RELICS } from '../data/relics';
import { WEAPONS } from '../data/weapons';
import { TAG_LABELS, tr, UI_TEXT } from '../i18n/strings';
import type { ArenaScene } from '../scenes/ArenaScene';
import type { BoriBranchId, HudSnapshot, JobId, ShopCard } from '../types';

export class OverlayUI {
  private root: HTMLElement;
  private scene: ArenaScene;
  private lastPhase = '';
  private lastRenderKey = '';

  constructor(root: HTMLElement, scene: ArenaScene) {
    this.root = root;
    this.scene = scene;
    this.bindDelegatedEvents();
  }

  public render(snap: HudSnapshot): void {
    // Only re-render DOM when phase or visible data actually changed
    const renderKey =
      snap.phase === 'playing'
        ? `play|${snap.lang}|${snap.wave}|${snap.timeLeftSec}|${snap.hp}/${snap.maxHp}/${snap.shield}|${snap.level}:${snap.xp}|${snap.gold}|${snap.kills}|${snap.combo}|${snap.ultCharge}|${Math.round(snap.dashReadyPct * 20)}|${Math.round(snap.boriCmdReadyPct * 20)}|${Math.round(snap.boriRecallReadyPct * 20)}|${snap.autoAim}|${snap.muted}|${snap.boss ? `${snap.boss.hp}/${snap.boss.phase}` : 'nb'}`
        : JSON.stringify({
            phase: snap.phase,
            lang: snap.lang,
            jobId: snap.jobId,
            wave: snap.wave,
            gold: snap.gold,
            hp: snap.hp,
            maxHp: snap.maxHp,
            rerollCost: snap.rerollCost,
            healUsed: snap.healUsedThisWave,
            cards: snap.shopCards,
            weapons: snap.weapons.map((w) => `${w.defId}:${w.tier}`),
            bori: snap.boriLevels,
            evo: snap.boriEvoChoices,
          });

    if (renderKey === this.lastRenderKey && snap.phase === this.lastPhase) return;
    this.lastRenderKey = renderKey;
    this.lastPhase = snap.phase;

    switch (snap.phase) {
      case 'title':
        this.root.innerHTML = this.renderTitle(snap);
        break;
      case 'playing':
        this.root.innerHTML = this.renderHud(snap);
        if (snap.isTouchDevice) this.bindTouchPad();
        break;
      case 'bori_evo':
        this.root.innerHTML = this.renderBoriEvo(snap);
        break;
      case 'shop':
        this.root.innerHTML = this.renderShop(snap);
        break;
      case 'paused':
        this.root.innerHTML = this.renderHud(snap) + this.renderPause(snap);
        break;
      case 'victory':
      case 'defeat':
        this.root.innerHTML = this.renderSummary(snap);
        break;
    }
  }

  private renderTitle(snap: HudSnapshot): string {
    const l = snap.lang;
    const jobCards = JOB_LIST.map((j) => {
      const sel = j.id === snap.jobId ? 'selected' : '';
      return `
        <button class="job-card ${sel}" data-action="select-job" data-job="${j.id}">
          <div class="job-head">
            <span class="job-name">${tr(j.name, l)}</span>
            <span class="job-role" style="background:${j.accentColor}">${tr(j.role, l)}</span>
          </div>
          <div class="job-sub">${tr(j.subtitle, l)}</div>
          <div class="job-list">
            <div><b>${tr(UI_TEXT.passive, l)}:</b> ${tr(j.passiveName, l)} — ${tr(j.passiveDesc, l)}</div>
            <div><b>${tr(UI_TEXT.dash, l)}:</b> ${tr(j.dashName, l)} — ${tr(j.dashDesc, l)}</div>
            <div><b>${tr(UI_TEXT.boriSynergy, l)}:</b> ${tr(j.boriSynergyName, l)} — ${tr(j.boriSynergyDesc, l)}</div>
            <div><b>${tr(UI_TEXT.ult, l)}:</b> ${tr(j.ultName, l)} — ${tr(j.ultDesc, l)}</div>
          </div>
        </button>
      `;
    }).join('');

    return `
      <div class="screen-backdrop" data-screen="title">
        <div class="title-card">
          <div class="title-top">
            <div>
              <div class="phase-badge">${tr(UI_TEXT.phaseTag, l)}</div>
              <h1 class="title-h1">${tr(UI_TEXT.gameTitle, l)}</h1>
              <p class="title-sub">${tr(UI_TEXT.tagline, l)}</p>
            </div>
            <div class="lang-switch">
              <button class="p-btn sm ${l === 'ko' ? '' : 'sec'}" data-action="set-lang" data-lang="ko">한국어</button>
              <button class="p-btn sm ${l === 'en' ? '' : 'sec'}" data-action="set-lang" data-lang="en">EN</button>
            </div>
          </div>
          <div class="job-grid">${jobCards}</div>
          <div class="controls-box">
            <strong>${tr(UI_TEXT.controlsTitle, l)}</strong>
            <div>${tr(UI_TEXT.controlsLine1, l)}</div>
            <div>${tr(UI_TEXT.controlsLine2, l)}</div>
          </div>
          <div class="title-footer">
            <button class="p-btn start-btn" data-action="start-run">${tr(UI_TEXT.startRun, l)} ▶</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderHud(snap: HudSnapshot): string {
    const l = snap.lang;
    const hpPct = Math.round((snap.hp / Math.max(1, snap.maxHp)) * 100);
    const xpPct = Math.round((snap.xp / Math.max(1, snap.xpToNext)) * 100);
    const job = JOBS[snap.jobId];

    const bossHtml = snap.boss
      ? `
        <div class="boss-bar-wrap" data-testid="boss-bar">
          <div class="boss-bar-head">
            <span>👑 ${tr(snap.boss.name, l)} ${snap.boss.phase > 1 ? '(PHASE 2!)' : ''}</span>
            <span>${snap.boss.hp} / ${snap.boss.maxHp}</span>
          </div>
          <div class="bar-track"><div class="bar-fill boss" style="width:${Math.round((snap.boss.hp / Math.max(1, snap.boss.maxHp)) * 100)}%"></div></div>
        </div>
      `
      : '';

    const touchHtml = snap.isTouchDevice
      ? `<div class="touch-pad" id="touch-pad"><div class="touch-knob" id="touch-knob"></div></div>`
      : '';

    return `
      <div class="hud-top" data-screen="hud">
        <div class="hud-box">
          <div class="bar-row">
            <span style="min-width:44px;color:${job.accentColor}">${tr(job.name, l)}</span>
            <div class="bar-track"><div class="bar-fill hp" style="width:${hpPct}%"></div></div>
            <span style="min-width:56px;text-align:right">${snap.hp}/${snap.maxHp}${snap.shield > 0 ? `+${snap.shield}` : ''}</span>
          </div>
          <div class="bar-row">
            <span style="min-width:44px">LV.${snap.level}</span>
            <div class="bar-track"><div class="bar-fill xp" style="width:${xpPct}%"></div></div>
            <span style="min-width:56px;text-align:right">${snap.xp}/${snap.xpToNext}</span>
          </div>
          <div class="bar-row">
            <span style="min-width:44px;color:var(--gold)">ULT</span>
            <div class="bar-track"><div class="bar-fill ult" style="width:${snap.ultCharge}%"></div></div>
            <span style="min-width:56px;text-align:right">${snap.ultCharge}%</span>
          </div>
        </div>

        <div class="hud-center">
          <div class="wave-pill">
            <span>${tr(UI_TEXT.wave, l)} ${snap.wave}/${snap.totalWaves}</span>
            <span class="wave-timer">${snap.boss ? 'BOSS' : `${snap.timeLeftSec}s`}</span>
            <span style="font-size:11px;color:var(--muted)">${tr(snap.waveTitle, l)}</span>
          </div>
          ${bossHtml}
        </div>

        <div class="hud-right">
          <div class="hud-counters">
            <span style="color:var(--gold)">🪙 ${snap.gold}</span>
            <span>💀 ${snap.kills}</span>
            ${snap.combo >= 3 ? `<span class="combo-badge">${snap.combo} ${tr(UI_TEXT.combo, l)}</span>` : ''}
          </div>
          <div class="hud-actions">
            <button class="p-btn sm sec" data-action="toggle-aim">${snap.autoAim ? tr(UI_TEXT.autoAimOn, l) : tr(UI_TEXT.autoAimOff, l)}</button>
            <button class="p-btn sm sec" data-action="toggle-mute">${snap.muted ? 'SFX OFF' : 'SFX ON'}</button>
            <button class="p-btn sm sec" data-action="pause">II</button>
          </div>
        </div>
      </div>

      ${touchHtml}

      <div class="hud-bottom">
        <button class="skill-slot ${snap.dashReadyPct >= 1 ? 'ready' : ''}" data-action="dash">
          <div>${tr(UI_TEXT.dashKey, l)}</div>
          <div class="skill-cd-fill" style="width:${Math.round(snap.dashReadyPct * 100)}%;background:var(--mint)"></div>
        </button>
        <button class="skill-slot ${snap.boriCmdReadyPct >= 1 ? 'ready' : ''}" data-action="bori-sic">
          <div>🐾 ${tr(UI_TEXT.boriSic, l)}</div>
          <div class="skill-cd-fill" style="width:${Math.round(snap.boriCmdReadyPct * 100)}%;background:var(--orange)"></div>
        </button>
        <button class="skill-slot ${snap.boriRecallReadyPct >= 1 ? 'ready' : ''}" data-action="bori-recall">
          <div>🛡 ${tr(UI_TEXT.boriRecall, l)}</div>
          <div class="skill-cd-fill" style="width:${Math.round(snap.boriRecallReadyPct * 100)}%;background:var(--cyan)"></div>
        </button>
        <button class="skill-slot ${snap.ultCharge >= 100 ? 'ult-ready' : ''}" data-action="ult">
          <div>⚡ ${snap.ultCharge >= 100 ? tr(UI_TEXT.ultReady, l) : `${tr(UI_TEXT.ultKey, l)} ${snap.ultCharge}%`}</div>
          <div class="skill-cd-fill" style="width:${snap.ultCharge}%;background:var(--gold)"></div>
        </button>
      </div>
    `;
  }

  private renderBoriEvo(snap: HudSnapshot): string {
    const l = snap.lang;
    const cards = snap.boriEvoChoices
      .map((branchId) => {
        const b = BORI_BRANCHES[branchId];
        const curLv = snap.boriLevels[branchId];
        const nextLv = Math.min(3, curLv + 1);
        return `
          <div class="evo-card" style="border-color:${b.color}">
            <div>
              <div class="job-head">
                <span class="job-name" style="color:${b.color}">🐾 ${tr(b.name, l)}</span>
                <span class="tier-badge">LV.${curLv} → LV.${nextLv}</span>
              </div>
              <div class="job-sub">${tr(b.role, l)}</div>
              <div class="shop-card-desc" style="color:var(--cream)">${tr(b.levels[nextLv - 1], l)}</div>
            </div>
            <button class="p-btn" style="background:${b.color}" data-action="choose-evo" data-branch="${branchId}">
              ${tr(UI_TEXT.choose, l)}
            </button>
          </div>
        `;
      })
      .join('');

    return `
      <div class="screen-backdrop" data-screen="bori_evo">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">✨ ${tr(UI_TEXT.boriEvoTitle, l)}</h2>
              <div class="title-sub">${tr(UI_TEXT.boriEvoSub, l)}</div>
            </div>
            <span class="gold-pill">WAVE ${snap.wave} CLEAR!</span>
          </div>
          <div class="evo-grid">${cards}</div>
        </div>
      </div>
    `;
  }

  private renderShop(snap: HudSnapshot): string {
    const l = snap.lang;

    const cardHtml = snap.shopCards.map((c) => this.renderShopCard(c, snap)).join('');

    const weaponSlots = snap.weapons
      .map((w) => {
        const def = WEAPONS[w.defId];
        return `<div class="weapon-slot-row"><span>${tr(def.name, l)}</span><span class="tier-badge">T${w.tier}</span></div>`;
      })
      .join('');

    const synHtml = snap.synergies
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count)
      .map((s) => {
        const info = TAG_LABELS[s.tag];
        const bonusTxt = s.tier >= 2 ? tr(info.bonus4, l) : s.tier === 1 ? tr(info.bonus2, l) : `${s.count}/2`;
        return `
          <div class="synergy-row ${s.tier > 0 ? 'active' : ''}">
            <span class="tag-pill" style="background:${info.color}">${tr(info.name, l)} ${s.count}</span>
            <span style="font-size:11px;color:${s.tier > 0 ? 'var(--gold)' : 'var(--muted)'}">${bonusTxt}</span>
          </div>
        `;
      })
      .join('');

    return `
      <div class="screen-backdrop" data-screen="shop">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">🛒 ${tr(UI_TEXT.shopTitle, l)} — ${tr(UI_TEXT.wave, l)} ${snap.wave} → ${snap.wave + 1}</h2>
              <div class="title-sub">${tr(UI_TEXT.shopHint, l)}</div>
            </div>
            <div class="gold-pill">🪙 ${snap.gold} ${tr(UI_TEXT.gold, l)} · ❤️ ${snap.hp}/${snap.maxHp}</div>
          </div>

          <div class="shop-layout">
            <div class="card-grid">${cardHtml}</div>
            <div class="side-panel">
              <div>
                <div class="side-section-title">${tr(UI_TEXT.weapons, l)} (${snap.weapons.length}/4)</div>
                <div class="weapon-slots">${weaponSlots}</div>
              </div>
              <div>
                <div class="side-section-title">${tr(UI_TEXT.synergies, l)}</div>
                <div class="synergy-list">${synHtml || '<span style="color:var(--muted)">—</span>'}</div>
              </div>
              <div>
                <div class="side-section-title">${tr(UI_TEXT.stats, l)}</div>
                <div class="stat-grid">
                  <div>DMG <b>${Math.round(snap.stats.damageMult * 100)}%</b></div>
                  <div>ASPD <b>${Math.round(snap.stats.attackSpeed * 100)}%</b></div>
                  <div>CRIT <b>${Math.round(snap.stats.critChance * 100)}%</b></div>
                  <div>SPD <b>${snap.stats.speed}</b></div>
                  <div>BORI <b>${Math.round(snap.stats.boriDamageMult * 100)}%</b></div>
                  <div>ARM <b>${snap.stats.armor}</b></div>
                </div>
              </div>
            </div>
          </div>

          <div class="shop-footer">
            <div class="shop-footer-left">
              <button class="p-btn sec" data-action="reroll" ${snap.gold < snap.rerollCost ? 'disabled' : ''}>
                🎲 ${tr(UI_TEXT.reroll, l)} (${snap.rerollCost}G)
              </button>
              <button class="p-btn pink" data-action="heal" ${snap.healUsedThisWave || snap.gold < snap.healCost || snap.hp >= snap.maxHp ? 'disabled' : ''}>
                🦴 ${tr(UI_TEXT.healSnack, l)} (${snap.healCost}G)
              </button>
            </div>
            <button class="p-btn mint start-btn" data-action="next-wave">
              ${tr(UI_TEXT.nextWave, l)} (${snap.wave + 1}/${snap.totalWaves}) ▶
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private renderShopCard(card: ShopCard, snap: HudSnapshot): string {
    const l = snap.lang;
    const isWeapon = card.kind === 'weapon';
    const def = isWeapon ? WEAPONS[card.defId] : RELICS[card.defId];
    const canMerge =
      isWeapon && snap.weapons.some((w) => w.defId === card.defId && w.tier === card.tier && w.tier < 4);
    const slotsFull = isWeapon && !canMerge && snap.weapons.length >= 4;
    const canAfford = snap.gold >= card.price;
    const disabled = card.purchased || !canAfford || slotsFull;

    const tags = def.tags
      .map((t) => `<span class="tag-pill" style="background:${TAG_LABELS[t].color}">${tr(TAG_LABELS[t].name, l)}</span>`)
      .join('');

    const btnLabel = card.purchased
      ? tr(UI_TEXT.sold, l)
      : slotsFull
        ? tr(UI_TEXT.fullSlots, l)
        : canMerge
          ? `✨ ${tr(UI_TEXT.merge, l)} (${card.price}G)`
          : `${tr(UI_TEXT.buy, l)} (${card.price}G)`;

    return `
      <div class="shop-card ${canMerge && !card.purchased ? 'mergeable' : ''} ${card.purchased ? 'purchased' : ''}">
        <div>
          <div class="shop-card-top">
            <span class="shop-card-name">${isWeapon ? '⚔️' : '🎁'} ${tr(def.name, l)}</span>
            <span class="tier-badge">${isWeapon ? `T${card.tier}` : '★'.repeat(card.tier)}</span>
          </div>
          <div class="shop-card-desc" style="margin-top:5px">${tr(def.desc, l)}</div>
        </div>
        <div class="shop-card-tags">${tags}</div>
        <div class="shop-card-foot">
          <button class="p-btn sm sec" data-action="lock-card" data-card="${card.id}" ${card.purchased ? 'disabled' : ''}>
            ${card.locked ? `🔒 ${tr(UI_TEXT.locked, l)}` : `🔓 ${tr(UI_TEXT.lock, l)}`}
          </button>
          <button class="p-btn sm ${canMerge ? 'mint' : ''}" data-action="buy-card" data-card="${card.id}" ${disabled ? 'disabled' : ''}>
            ${btnLabel}
          </button>
        </div>
      </div>
    `;
  }

  private renderPause(snap: HudSnapshot): string {
    const l = snap.lang;
    return `
      <div class="screen-backdrop" data-screen="paused">
        <div class="modal-panel summary-box">
          <h2 class="modal-title">${tr(UI_TEXT.paused, l)}</h2>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
            <button class="p-btn mint" data-action="resume">${tr(UI_TEXT.resume, l)}</button>
            <button class="p-btn" data-action="restart">${tr(UI_TEXT.restart, l)}</button>
            <button class="p-btn sec" data-action="to-title">${tr(UI_TEXT.toTitle, l)}</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderSummary(snap: HudSnapshot): string {
    const l = snap.lang;
    const isWin = snap.phase === 'victory';
    const totalDmg = Math.max(1, snap.heroDamageTotal + snap.boriDamageTotal);
    const heroPct = Math.round((snap.heroDamageTotal / totalDmg) * 100);
    const boriPct = 100 - heroPct;
    const mm = Math.floor(snap.runTimeSec / 60);
    const ss = String(snap.runTimeSec % 60).padStart(2, '0');

    return `
      <div class="screen-backdrop" data-screen="${snap.phase}">
        <div class="modal-panel summary-box">
          <div class="phase-badge" style="align-self:center;background:${isWin ? 'var(--gold)' : 'var(--red)'};color:var(--ink)">
            ${isWin ? '🏆 VICTORY' : '💔 DEFEAT'}
          </div>
          <h2 class="modal-title">${isWin ? tr(UI_TEXT.victoryTitle, l) : tr(UI_TEXT.defeatTitle, l)}</h2>
          <p class="title-sub" style="margin:0">${isWin ? tr(UI_TEXT.victorySub, l) : tr(UI_TEXT.defeatSub, l)}</p>

          <div class="summary-grid">
            <div class="summary-stat"><span>${tr(UI_TEXT.reachedWave, l)}</span><strong>${snap.wave} / ${snap.totalWaves}</strong></div>
            <div class="summary-stat"><span>${tr(UI_TEXT.runTime, l)}</span><strong>${mm}:${ss}</strong></div>
            <div class="summary-stat"><span>${tr(UI_TEXT.heroDmg, l)}</span><strong style="color:var(--cyan)">${snap.heroDamageTotal.toLocaleString()} (${heroPct}%)</strong></div>
            <div class="summary-stat"><span>${tr(UI_TEXT.boriDmg, l)}</span><strong style="color:var(--orange)">${snap.boriDamageTotal.toLocaleString()} (${boriPct}%)</strong></div>
          </div>

          <div>
            <div class="dps-split-bar">
              <div style="width:${heroPct}%;background:var(--cyan)"></div>
              <div style="width:${boriPct}%;background:var(--orange)"></div>
            </div>
          </div>

          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
            <button class="p-btn start-btn" data-action="restart">${tr(UI_TEXT.playAgain, l)} ▶</button>
            <button class="p-btn sec" data-action="to-title">${tr(UI_TEXT.toTitle, l)}</button>
          </div>
        </div>
      </div>
    `;
  }

  private bindDelegatedEvents(): void {
    this.root.addEventListener('click', (ev) => {
      const target = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      switch (action) {
        case 'set-lang':
          this.scene.setLang(target.dataset.lang === 'en' ? 'en' : 'ko');
          break;
        case 'select-job':
          if (target.dataset.job === 'angler' || target.dataset.job === 'cheer') {
            this.scene.setJob(target.dataset.job as JobId);
          }
          break;
        case 'start-run':
          this.scene.startNewRun();
          break;
        case 'toggle-aim':
          this.scene.toggleAutoAim();
          break;
        case 'toggle-mute':
          this.scene.toggleMute();
          break;
        case 'pause':
          this.scene.setPaused(true);
          break;
        case 'resume':
          this.scene.setPaused(false);
          break;
        case 'restart':
          this.scene.startNewRun();
          break;
        case 'to-title':
          this.scene.returnToTitle();
          break;
        case 'dash':
          this.scene.triggerDash();
          break;
        case 'bori-sic':
          this.scene.triggerBoriSic();
          break;
        case 'bori-recall':
          this.scene.triggerBoriRecall();
          break;
        case 'ult':
          this.scene.triggerUltimate();
          break;
        case 'choose-evo':
          if (target.dataset.branch) {
            this.scene.chooseBoriEvolution(target.dataset.branch as BoriBranchId);
          }
          break;
        case 'buy-card':
          if (target.dataset.card) this.scene.buyShopCard(target.dataset.card);
          break;
        case 'lock-card':
          if (target.dataset.card) this.scene.toggleLockCard(target.dataset.card);
          break;
        case 'reroll':
          this.scene.rerollShop();
          break;
        case 'heal':
          this.scene.buyHealSnack();
          break;
        case 'next-wave':
          this.scene.proceedNextWave();
          break;
      }
    });
  }

  private bindTouchPad(): void {
    const pad = this.root.querySelector<HTMLElement>('#touch-pad');
    const knob = this.root.querySelector<HTMLElement>('#touch-knob');
    if (!pad || !knob) return;

    let activeId: number | null = null;
    const maxR = 34;

    const updateStick = (clientX: number, clientY: number) => {
      const rect = pad.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const nx = dist > 0.1 ? (dx / dist) * (clamped / maxR) : 0;
      const ny = dist > 0.1 ? (dy / dist) * (clamped / maxR) : 0;
      knob.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
      this.scene.setTouchMove(nx, ny);
    };

    pad.addEventListener('pointerdown', (e) => {
      activeId = e.pointerId;
      pad.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });
    pad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeId) return;
      updateStick(e.clientX, e.clientY);
    });
    const reset = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return;
      activeId = null;
      knob.style.transform = 'translate(0px, 0px)';
      this.scene.setTouchMove(0, 0);
    };
    pad.addEventListener('pointerup', reset);
    pad.addEventListener('pointercancel', reset);
  }
}
