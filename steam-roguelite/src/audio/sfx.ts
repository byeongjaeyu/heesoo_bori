/**
 * Zero-asset procedural WebAudio synth for crisp retro action game feel.
 */
class SfxEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  private lastHitTime = 0;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensure();
  }

  private tone(
    type: OscillatorType,
    fStart: number,
    fEnd: number,
    durSec: number,
    vol = 0.08,
    delaySec = 0,
  ): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, t0);
    if (fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, fEnd), t0 + durSec);
    }
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + durSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durSec + 0.01);
  }

  public hit(combo: number, crit = false): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHitTime < 0.032) return;
    this.lastHitTime = now;
    const pitchBoost = Math.min(260, combo * 7);
    if (crit) {
      this.tone('square', 520 + pitchBoost, 220, 0.09, 0.09);
      this.tone('triangle', 880 + pitchBoost, 1240, 0.07, 0.07);
    } else {
      this.tone('triangle', 340 + pitchBoost, 150, 0.055, 0.065);
    }
  }

  public kill(): void {
    this.tone('square', 240, 560, 0.08, 0.055);
  }

  public hurt(): void {
    this.tone('sawtooth', 190, 72, 0.16, 0.11);
  }

  public dash(): void {
    this.tone('sine', 420, 780, 0.09, 0.07);
  }

  public bark(): void {
    // Cute double Pomeranian "yip-yip!"
    this.tone('triangle', 680, 980, 0.055, 0.09, 0);
    this.tone('triangle', 740, 1080, 0.06, 0.085, 0.065);
  }

  public recall(): void {
    this.tone('sine', 523, 784, 0.09, 0.08, 0);
    this.tone('sine', 784, 1046, 0.11, 0.08, 0.07);
  }

  public coin(): void {
    this.tone('sine', 960, 1380, 0.06, 0.055);
  }

  public snack(): void {
    this.tone('triangle', 520, 780, 0.08, 0.075, 0);
    this.tone('triangle', 780, 1040, 0.09, 0.075, 0.06);
  }

  public buy(): void {
    this.tone('triangle', 587, 880, 0.07, 0.08, 0);
    this.tone('triangle', 880, 1175, 0.09, 0.08, 0.06);
  }

  public merge(): void {
    this.tone('square', 523, 523, 0.07, 0.07, 0);
    this.tone('square', 659, 659, 0.07, 0.07, 0.065);
    this.tone('square', 784, 1046, 0.14, 0.085, 0.13);
  }

  public ult(): void {
    this.tone('sawtooth', 260, 780, 0.18, 0.1, 0);
    this.tone('square', 520, 1040, 0.24, 0.09, 0.08);
    this.tone('triangle', 140, 60, 0.28, 0.11, 0.12);
  }

  public bossWarn(): void {
    this.tone('sawtooth', 220, 180, 0.16, 0.09, 0);
    this.tone('sawtooth', 220, 180, 0.16, 0.09, 0.2);
    this.tone('sawtooth', 290, 160, 0.28, 0.1, 0.4);
  }

  public waveClear(): void {
    this.tone('triangle', 523, 523, 0.08, 0.08, 0);
    this.tone('triangle', 659, 659, 0.08, 0.08, 0.08);
    this.tone('triangle', 784, 784, 0.08, 0.08, 0.16);
    this.tone('triangle', 1046, 1046, 0.2, 0.09, 0.24);
  }
}

export const sfx = new SfxEngine();
