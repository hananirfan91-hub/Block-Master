/**
 * Offline Audio Engine for BLOCK MASTER:
 * - Plays bundled retro arcade MP3 background music (enabled by default, loops seamlessly).
 * - Handles mobile WebView / browser autoplay restrictions gracefully on first user interaction.
 * - Synthesizes crisp, tactile block sound effects via Web Audio API with zero network calls.
 */

const BGM_SRC = '/assets/aistudio/monume-retro-arcade-game-music-629809_849f67e9.mp3';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private bgmAudio: HTMLAudioElement | null = null;
  private unlockBound = false;
  private visibilityBound = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.bindUnlockListeners();
      this.bindVisibilityListener();
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const durationSec = 0.25;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private getBgmAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.bgmAudio) {
      const audio = new Audio(BGM_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.35;
      this.bgmAudio = audio;
    }
    return this.bgmAudio;
  }

  private bindUnlockListeners(): void {
    if (this.unlockBound || typeof document === 'undefined') return;
    this.unlockBound = true;

    const unlock = () => {
      const ctx = this.getContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (this.musicEnabled && document.visibilityState !== 'hidden') {
        this.tryPlayBgm();
      }
    };

    const events: Array<keyof DocumentEventMap> = [
      'pointerdown',
      'touchstart',
      'mousedown',
      'keydown',
      'click',
    ];
    events.forEach((evt) => {
      document.addEventListener(evt, unlock, { capture: true, passive: true });
    });
  }

  private bindVisibilityListener(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.pauseBgm();
      } else if (this.musicEnabled) {
        this.tryPlayBgm();
      }
    });
  }

  private tryPlayBgm(): void {
    if (!this.musicEnabled) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    const audio = this.getBgmAudio();
    if (!audio) return;
    if (!audio.paused) return;

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay blocked until first user gesture; unlock listener will retry automatically.
      });
    }
  }

  private pauseBgm(): void {
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (enabled) {
      this.tryPlayBgm();
    } else {
      this.pauseBgm();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
    endFreq?: number,
    attack = 0.008
  ): void {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (typeof endFreq === 'number') {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, endFreq),
          now + duration
        );
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(attack, duration * 0.4));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on locked devices
    }
  }

  private playNoiseBurst(
    duration = 0.04,
    volume = 0.06,
    startHz = 1200,
    endHz = startHz,
    q = 1.4,
    delay = 0
  ): void {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx || !this.noiseBuffer) return;

    try {
      const now = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(startHz, now);
      if (endHz !== startHz) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, endHz), now + duration);
      }
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
      source.stop(now + duration + 0.01);
    } catch {
      // Ignore audio errors
    }
  }

  playClick(): void {
    if (!this.soundEnabled) return;
    this.playTone(620, 0.045, 'triangle', 0.075, 0, 480, 0.004);
  }

  playPickup(): void {
    if (!this.soundEnabled) return;
    // Ultra-crisp subtle lift pop when grabbing a piece
    this.playTone(360, 0.04, 'sine', 0.075, 0, 560, 0.003);
    this.playTone(720, 0.03, 'triangle', 0.04, 0.008, 860, 0.003);
  }

  playPlace(): void {
    if (!this.soundEnabled) return;
    // Clean, subtle wooden block knock with slight organic pitch variance
    const pitch = 0.96 + Math.random() * 0.08;
    this.playNoiseBurst(0.022, 0.05, 1450 * pitch, 900 * pitch, 2.2);
    this.playTone(245 * pitch, 0.068, 'triangle', 0.13, 0, 118 * pitch, 0.003);
    this.playTone(490 * pitch, 0.038, 'sine', 0.045, 0.002, 360 * pitch, 0.003);
  }

  playInvalid(): void {
    if (!this.soundEnabled) return;
    // Muted low double knock when placement fails
    this.playTone(175, 0.09, 'triangle', 0.09, 0, 130);
    this.playTone(140, 0.1, 'sawtooth', 0.045, 0.055, 105);
  }

  playClear(lines: number): void {
    if (!this.soundEnabled || lines <= 0) return;

    // 1. Noticeably louder & punchier line-smash transient synchronized with line flash
    const intensity = Math.min(4, Math.max(1, lines));
    const impactBoost = 1 + (intensity - 1) * 0.1;

    this.playTone(165, 0.18, 'sine', Math.min(0.36, 0.28 * impactBoost), 0, 46, 0.004);
    this.playTone(330, 0.11, 'triangle', Math.min(0.24, 0.19 * impactBoost), 0, 105, 0.004);
    this.playNoiseBurst(
      0.14,
      Math.min(0.26, 0.2 * impactBoost),
      1950,
      420,
      0.95,
      0
    );

    // 2. Smooth ascending resonant chime / combo cascade scaled by cleared lines
    const base = 523.25; // C5
    const ratios =
      lines >= 4
        ? [1, 1.25, 1.5, 2, 2.5]
        : lines === 3
        ? [1, 1.25, 1.5, 2]
        : lines === 2
        ? [1, 1.25, 1.5]
        : [1, 1.5];

    ratios.forEach((mult, idx) => {
      const noteDelay = 0.025 + idx * 0.042;
      this.playTone(
        base * mult,
        0.26,
        idx % 2 === 0 ? 'triangle' : 'sine',
        0.18,
        noteDelay,
        undefined,
        0.006
      );
      if (lines >= 2) {
        this.playTone(
          base * mult * 0.5,
          0.22,
          'sine',
          0.08,
          noteDelay,
          undefined,
          0.008
        );
      }
    });
  }

  playWin(): void {
    if (!this.soundEnabled) return;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.3, 'triangle', 0.14, idx * 0.075);
    });
  }

  playGameOver(): void {
    if (!this.soundEnabled) return;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.24, 'sine', 0.12, idx * 0.095);
    });
  }
}

export const soundEngine = new SoundEngine();
