import type { BountyStatus } from "../config/prismflow";

// Lydian crystalline glass-harp scale (C5, D5, E5, F#5, A5) for luminous gallery acoustics
const SPECTRUM_NOTES_HZ = [523.25, 587.33, 659.25, 739.99, 880.0];

class GlassHarpAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private lastHoverMs = 0;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      if (ctx) {
        this.playGlassNote(ctx, 659.25, 0.028, 0.65, 0);
        this.playGlassNote(ctx, 987.77, 0.022, 0.78, 0.07);
        this.playGlassNote(ctx, 1318.51, 0.015, 0.9, 0.14);
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private playGlassNote(
    ctx: AudioContext,
    freq: number,
    peakGain: number,
    duration: number,
    delay = 0,
    type: OscillatorType = "sine"
  ): void {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Subtle glass-rim harmonic overtone
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2.004, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.024);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(peakGain * 0.28, now + 0.02);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.7);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.03);
    overtone.stop(now + duration + 0.03);
  }

  public playBeamHover(beamIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverMs < 110) return;
    this.lastHoverMs = nowMs;

    const idx = Math.max(0, Math.min(SPECTRUM_NOTES_HZ.length - 1, beamIndex));
    this.playGlassNote(ctx, SPECTRUM_NOTES_HZ[idx] * 2, 0.02, 0.55, 0);
  }

  public playBeamSelect(beamIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const idx = Math.max(0, Math.min(SPECTRUM_NOTES_HZ.length - 1, beamIndex));
    const base = SPECTRUM_NOTES_HZ[idx];
    this.playGlassNote(ctx, base, 0.03, 0.65, 0);
    this.playGlassNote(ctx, base * 1.5, 0.02, 0.75, 0.06);
  }

  public playOpticalPulse(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playGlassNote(ctx, 523.25, 0.026, 0.7, 0);
    this.playGlassNote(ctx, 739.99, 0.022, 0.8, 0.06);
    this.playGlassNote(ctx, 1046.5, 0.018, 0.9, 0.13);
  }

  public playAuditStep(stepIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const idx = Math.max(0, Math.min(SPECTRUM_NOTES_HZ.length - 1, stepIndex));
    this.playGlassNote(ctx, SPECTRUM_NOTES_HZ[idx], 0.032, 0.62, 0);
  }

  public playInjectionAlert(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Crisp dissonant crystal tension for blocked prompt-injection exploit
    this.playGlassNote(ctx, 311.13, 0.035, 0.55, 0, "triangle");
    this.playGlassNote(ctx, 329.63, 0.03, 0.65, 0.04, "triangle");
    this.playGlassNote(ctx, 220.0, 0.025, 0.85, 0.12, "sine");
  }

  public playVerdictSeal(status: BountyStatus): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (status === "REJECTED") {
      this.playInjectionAlert();
      return;
    }
    const chord =
      status === "RELEASED"
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : [493.88, 587.33, 739.99];
    chord.forEach((hz, idx) => {
      this.playGlassNote(ctx, hz, 0.032 - idx * 0.004, 1.35, idx * 0.06);
    });
  }
}

export const glassHarpAudio = new GlassHarpAudioEngine();
