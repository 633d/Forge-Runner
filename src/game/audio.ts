class ForgeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, gainPeak: number, delay = 0, filterType: BiquadFilterType = 'lowpass'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    if (filterType === 'lowpass') {
      filter.frequency.exponentialRampToValueAtTime(Math.max(120, filterFreq * 0.25), now + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  public playHit(crit = false): void {
    if (crit) {
      this.playTone(540, 140, 0.14, 'triangle', 0.12);
      this.playTone(220, 68, 0.16, 'sawtooth', 0.08);
      this.playNoise(0.09, 2400, 0.08);
    } else {
      this.playTone(210 + Math.random() * 45, 78, 0.09, 'triangle', 0.08);
      this.playNoise(0.05, 1600, 0.045);
    }
  }

  public playElementHit(element: 'fire' | 'ice' | 'steam' | 'moon', crit = false): void {
    if (element === 'fire') {
      // Crackling whoosh & ember snap
      this.playNoise(0.18, 2200, crit ? 0.13 : 0.09, 0, 'bandpass');
      this.playTone(240, 75, 0.18, 'sawtooth', crit ? 0.11 : 0.075);
      this.playTone(520, 190, 0.08, 'triangle', 0.05, 0.03);
    } else if (element === 'ice') {
      // Crystalline shatter chime
      this.playTone(1480, 920, 0.11, 'sine', crit ? 0.09 : 0.065);
      this.playTone(2120, 1340, 0.13, 'triangle', 0.05, 0.02);
      this.playNoise(0.07, 4600, 0.055, 0, 'highpass');
    } else if (element === 'moon') {
      // Ethereal silver crescent slash
      this.playTone(980, 1680, 0.14, 'sine', crit ? 0.11 : 0.08);
      this.playTone(1520, 620, 0.22, 'triangle', crit ? 0.09 : 0.06, 0.02);
      this.playNoise(0.14, 3800, crit ? 0.09 : 0.06, 0, 'highpass');
    } else {
      // Pressurized steam hiss + warm pop
      this.playNoise(0.24, 3400, crit ? 0.11 : 0.08, 0, 'bandpass');
      this.playTone(420, 160, 0.14, 'triangle', 0.08);
      this.playTone(1180, 720, 0.12, 'sine', 0.045, 0.04);
    }
  }

  public playBlockRaise(): void {
    this.playTone(340, 520, 0.08, 'triangle', 0.065);
  }

  public playBlockSuccess(): void {
    this.playTone(760, 320, 0.16, 'triangle', 0.12);
    this.playTone(1240, 980, 0.22, 'sine', 0.11, 0.01);
    this.playNoise(0.09, 2800, 0.09, 0, 'bandpass');
  }

  public playWarning(): void {
    this.playTone(440, 620, 0.11, 'triangle', 0.065);
    this.playTone(620, 780, 0.12, 'sine', 0.05, 0.08);
  }

  public playHeartbeat(): void {
    this.playTone(78, 42, 0.14, 'sine', 0.11, 0);
    this.playTone(66, 36, 0.16, 'sine', 0.09, 0.16);
  }

  public playHeroHurt(blocked = false): void {
    if (blocked) {
      this.playTone(620, 380, 0.11, 'sine', 0.06);
      this.playTone(910, 620, 0.09, 'triangle', 0.04);
    } else {
      this.playTone(135, 58, 0.12, 'sawtooth', 0.075);
      this.playNoise(0.08, 700, 0.06);
    }
  }

  public playAnvilSlam(): void {
    this.playTone(150, 38, 0.34, 'sawtooth', 0.18);
    this.playTone(880, 320, 0.24, 'triangle', 0.09);
    this.playNoise(0.28, 1200, 0.14);
  }

  public playDiscovery(): void {
    this.playTone(523.25, 523.25, 0.22, 'triangle', 0.1, 0);
    this.playTone(659.25, 659.25, 0.24, 'triangle', 0.1, 0.08);
    this.playTone(783.99, 783.99, 0.28, 'sine', 0.11, 0.16);
    this.playTone(1046.5, 1046.5, 0.5, 'sine', 0.12, 0.24);
  }

  public playChestOpen(): void {
    this.playTone(190, 95, 0.16, 'triangle', 0.12, 0);
    this.playTone(480, 980, 0.24, 'sine', 0.1, 0.07);
    this.playTone(720, 1440, 0.28, 'triangle', 0.08, 0.14);
  }

  public playRevealItem(golden = false): void {
    if (golden) {
      this.playTone(880, 1320, 0.16, 'triangle', 0.1, 0);
      this.playTone(1320, 1760, 0.24, 'sine', 0.11, 0.06);
      this.playTone(1760, 2200, 0.28, 'sine', 0.08, 0.12);
    } else {
      this.playTone(620, 920, 0.12, 'triangle', 0.08);
    }
  }

  public playEnemyDefeat(isBoss = false): void {
    if (isBoss) {
      this.playTone(120, 28, 0.65, 'sawtooth', 0.18);
      this.playNoise(0.55, 950, 0.15);
      this.playTone(440, 220, 0.3, 'triangle', 0.08, 0.08);
    } else {
      // Rattling bone burst
      this.playTone(220, 68, 0.16, 'triangle', 0.09);
      this.playNoise(0.18, 1300, 0.07);
      this.playTone(540, 320, 0.06, 'square', 0.03, 0.04);
      this.playTone(410, 240, 0.06, 'square', 0.025, 0.09);
    }
  }

  public playCoin(): void {
    this.playTone(760, 1040, 0.1, 'sine', 0.08);
    this.playTone(1040, 1320, 0.15, 'triangle', 0.07, 0.06);
  }

  public playEquip(): void {
    this.playTone(420, 240, 0.08, 'triangle', 0.08);
    this.playTone(680, 520, 0.11, 'sine', 0.05, 0.03);
  }

  public playStart(): void {
    this.playTone(180, 92, 0.22, 'sawtooth', 0.11);
    this.playTone(520, 260, 0.26, 'triangle', 0.08, 0.04);
  }

  public playVictory(): void {
    this.playTone(261.63, 261.63, 0.28, 'triangle', 0.09, 0);
    this.playTone(329.63, 329.63, 0.32, 'triangle', 0.09, 0.1);
    this.playTone(392.0, 392.0, 0.42, 'triangle', 0.1, 0.2);
    this.playTone(523.25, 523.25, 0.6, 'sine', 0.11, 0.32);
  }

  public playDefeat(): void {
    this.playTone(220, 175, 0.3, 'sawtooth', 0.08, 0);
    this.playTone(174.6, 130, 0.42, 'sawtooth', 0.08, 0.16);
    this.playTone(110, 62, 0.58, 'triangle', 0.09, 0.32);
  }
}

export const forgeAudio = new ForgeAudioEngine();
