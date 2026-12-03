/**
 * Offline Audio Engine for BLOCK MASTER:
 * - Plays bundled retro arcade MP3 background music (enabled by default, loops seamlessly).
 * - Handles mobile WebView / browser autoplay restrictions gracefully on first user interaction.
 * - Synthesizes crisp, tactile block sound effects via Web Audio API with zero network calls.
 */

const BGM_SRC = '/assets/aistudio/monume-retro-arcade-game-music-629809_849f67e9.mp3';

class SoundEngine {
  private ctx: AudioContext | null = null;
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
    return this.ctx;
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
    endFreq?: number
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
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on locked devices
    }
  }

  private playBlockBurst(duration = 0.04, volume = 0.06, centerHz = 1100): void {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.35));
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerHz, ctx.currentTime);
      filter.Q.setValueAtTime(1.4, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch {
      // Ignore audio errors
    }
  }

  playClick(): void {
    this.playTone(620, 0.05, 'triangle', 0.08, 0, 480);
  }

  playPickup(): void {
    // Crisp upward pop when lifting a block piece
    this.playTone(340, 0.055, 'sine', 0.11, 0, 560);
    this.playTone(680, 0.04, 'triangle', 0.06, 0.015, 820);
  }

  playPlace(): void {
    // Tactile block snap: punchy low thud + crystalline overtone + subtle tap transient
    this.playBlockBurst(0.038, 0.075, 1300);
    this.playTone(210, 0.09, 'triangle', 0.18, 0, 105);
    this.playTone(540, 0.065, 'sine', 0.1, 0.012, 420);
  }

  playInvalid(): void {
    // Muted low double knock when placement fails
    this.playTone(175, 0.095, 'triangle', 0.1, 0, 130);
    this.playTone(140, 0.11, 'sawtooth', 0.055, 0.055, 105);
  }

  playClear(lines: number): void {
    // Punchy block placement + shimmering ascending line-clear chime
    this.playPlace();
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
      this.playTone(
        base * mult,
        0.22,
        idx % 2 === 0 ? 'triangle' : 'sine',
        0.15,
        0.02 + idx * 0.05
      );
    });
  }

  playWin(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.3, 'triangle', 0.14, idx * 0.075);
    });
  }

  playGameOver(): void {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.24, 'sine', 0.12, idx * 0.095);
    });
  }
}

export const soundEngine = new SoundEngine();
