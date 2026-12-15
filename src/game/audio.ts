// Procedural Web Audio API sound effects (zero external audio files)

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastShotTime = 0;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pitchJitter = 0.94 + Math.random() * 0.12;

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd * pitchJitter), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playBuild() {
    this.playTone(180, 110, 0.14, 'triangle', 0.16);
    setTimeout(() => this.playTone(320, 420, 0.1, 'sine', 0.08), 55);
  }

  playUpgrade() {
    this.playTone(330, 440, 0.12, 'triangle', 0.14);
    setTimeout(() => this.playTone(440, 660, 0.16, 'triangle', 0.14), 90);
  }

  playSell() {
    this.playTone(580, 740, 0.09, 'sine', 0.12);
    setTimeout(() => this.playTone(740, 920, 0.1, 'sine', 0.1), 70);
  }

  playShot(type: 'bolt' | 'shell' | 'frost' | 'lightning' | 'beam') {
    const now = performance.now();
    if (now - this.lastShotTime < 55) return; // avoid audio spam during dense waves
    this.lastShotTime = now;

    switch (type) {
      case 'bolt':
        this.playTone(540, 220, 0.06, 'triangle', 0.06);
        break;
      case 'shell':
        this.playTone(160, 52, 0.18, 'sawtooth', 0.1);
        break;
      case 'frost':
        this.playTone(780, 520, 0.11, 'sine', 0.06);
        break;
      case 'lightning':
        this.playTone(920, 260, 0.09, 'sawtooth', 0.055);
        break;
      case 'beam':
        this.playTone(420, 880, 0.16, 'sawtooth', 0.08);
        break;
    }
  }

  playExplosion() {
    this.playTone(120, 38, 0.22, 'sawtooth', 0.12);
  }

  playBossHorn() {
    this.playTone(130, 98, 0.45, 'sawtooth', 0.15);
    setTimeout(() => this.playTone(195, 146, 0.5, 'sawtooth', 0.14), 220);
  }

  playVictory() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n * 1.01, 0.26, 'triangle', 0.13), idx * 110);
    });
  }

  playDefeat() {
    const notes = [311.13, 277.18, 246.94, 196.0];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n * 0.96, 0.28, 'sawtooth', 0.11), idx * 130);
    });
  }
}

export const soundEngine = new SoundEngine();
