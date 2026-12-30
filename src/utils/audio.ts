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
  private unlockCleanup: (() => void) | null = null;
  private bgmUnlocked = false;
  private lastPlaceMs = 0;
  private lastClearMs = 0;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private voicesListenerBound = false;
  private speechUnlocked = false;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private bgmDuckTimer: number | null = null;
  private readonly defaultBgmVolume = 0.35;

  constructor() {
    if (typeof window !== 'undefined') {
      this.bindUnlockListeners();
      this.bindVisibilityListener();
      this.scheduleIdleWarmup();
    }
  }

  private scheduleIdleWarmup(): void {
    const warm = () => {
      if (typeof window === 'undefined' || this.ctx) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.noiseBuffer = this.createNoiseBuffer(this.ctx);
        }
      } catch {
        // Defer safely until first user gesture
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(warm, { timeout: 1500 });
    } else {
      window.setTimeout(warm, 650);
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
      audio.preload = 'metadata';
      audio.volume = this.defaultBgmVolume;
      this.bgmAudio = audio;
    }
    return this.bgmAudio;
  }

  private removeUnlockListeners(): void {
    if (this.unlockCleanup) {
      this.unlockCleanup();
      this.unlockCleanup = null;
    }
  }

  private bindUnlockListeners(): void {
    if (this.unlockBound || typeof document === 'undefined') return;
    this.unlockBound = true;

    const unlock = () => {
      const ctx = this.getContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.unlockSpeech();
      if (this.musicEnabled && document.visibilityState !== 'hidden') {
        this.tryPlayBgm();
      } else {
        this.bgmUnlocked = true;
      }
      // Detach global capture listeners as soon as AudioContext, Speech, and BGM are active
      if ((!ctx || ctx.state === 'running') && this.bgmUnlocked && this.speechUnlocked) {
        this.removeUnlockListeners();
      }
    };

    const events: Array<keyof DocumentEventMap> =
      typeof window !== 'undefined' && 'PointerEvent' in window
        ? ['pointerdown', 'keydown']
        : ['touchstart', 'mousedown', 'keydown'];

    events.forEach((evt) => {
      document.addEventListener(evt, unlock, { capture: true, passive: true });
    });

    this.unlockCleanup = () => {
      events.forEach((evt) => {
        document.removeEventListener(evt, unlock, { capture: true });
      });
    };
  }

  private bindVisibilityListener(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.pauseBgm();
        this.restoreBgmVolume();
      } else {
        if (this.musicEnabled) {
          this.tryPlayBgm();
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {
            // Ignore on unsupported WebViews
          }
        }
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
    if (!audio.paused) {
      this.bgmUnlocked = true;
      return;
    }

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.bgmUnlocked = true;
          if (!this.ctx || this.ctx.state === 'running') {
            this.removeUnlockListeners();
          }
        })
        .catch(() => {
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
    if (!enabled) {
      this.activeUtterance = null;
      this.restoreBgmVolume();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore on unsupported WebViews
        }
      }
    }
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
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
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
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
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
    const now = performance.now();
    if (now - this.lastPlaceMs < 40) return;
    this.lastPlaceMs = now;
    // Slightly fuller, clean tactile wooden block snap with subtle organic pitch variance
    const pitch = 0.96 + Math.random() * 0.08;
    this.playNoiseBurst(0.026, 0.072, 1500 * pitch, 860 * pitch, 2.1);
    this.playTone(250 * pitch, 0.072, 'triangle', 0.175, 0, 112 * pitch, 0.003);
    this.playTone(500 * pitch, 0.042, 'sine', 0.062, 0.002, 360 * pitch, 0.003);
  }

  playInvalid(): void {
    if (!this.soundEnabled) return;
    // Muted low double knock when placement fails
    this.playTone(175, 0.09, 'triangle', 0.095, 0, 130);
    this.playTone(140, 0.1, 'sawtooth', 0.048, 0.055, 105);
  }

  playClear(lines: number, streak = 1): void {
    if (!this.soundEnabled || lines <= 0) return;
    const now = performance.now();
    if (now - this.lastClearMs < 75) return;
    this.lastClearMs = now;

    // 1. Prominent punchy line-smash transient synchronized with line highlight & shatter
    const intensity = Math.min(4, Math.max(1, lines));
    const impactBoost = 1 + (intensity - 1) * 0.12;
    const streakPitch = Math.min(1.38, 1 + Math.max(0, streak - 1) * 0.06);

    this.playTone(165, 0.18, 'sine', Math.min(0.42, 0.34 * impactBoost), 0, 46, 0.004);
    this.playNoiseBurst(
      0.14,
      Math.min(0.32, 0.25 * impactBoost),
      2000,
      420,
      0.95,
      0
    );

    // 2. Smooth ascending resonant chime scaled by cleared lines & streak (lightweight node count)
    const base = 523.25 * streakPitch; // C5 rising with consecutive clears
    const ratios =
      lines >= 3
        ? [1, 1.25, 1.5, 2]
        : lines === 2
        ? [1, 1.25, 1.5]
        : [1, 1.5];

    ratios.forEach((mult, idx) => {
      this.playTone(
        base * mult,
        0.25,
        idx % 2 === 0 ? 'triangle' : 'sine',
        0.22,
        0.018 + idx * 0.042,
        undefined,
        0.006
      );
    });
  }

  playWin(): void {
    if (!this.soundEnabled) return;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.3, 'triangle', 0.14, idx * 0.075);
    });
  }

  playNewYearChime(): void {
    if (!this.soundEnabled) return;
    const notes: Array<[number, number, OscillatorType, number]> = [
      [523.25, 0.0, 'triangle', 0.11],
      [659.25, 0.08, 'sine', 0.12],
      [783.99, 0.16, 'triangle', 0.13],
      [987.77, 0.24, 'sine', 0.12],
      [1046.5, 0.34, 'triangle', 0.14],
      [1318.5, 0.44, 'sine', 0.11],
    ];
    for (let i = 0; i < notes.length; i++) {
      const [freq, delay, type, vol] = notes[i];
      this.playTone(freq, 0.42, type, vol, delay, undefined, 0.01);
    }
  }

  private pickBestVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
    if (!voices || voices.length === 0) return null;
    // Prefer local (offline-capable) English voices for Android Chrome & TWA reliability
    return (
      voices.find((v) => v.localService && /^en(-|_)(US|GB)$/i.test(v.lang)) ??
      voices.find((v) => v.localService && /^en/i.test(v.lang)) ??
      voices.find((v) => v.localService && v.default) ??
      voices.find((v) => /^en(-|_)(US|GB)$/i.test(v.lang)) ??
      voices.find((v) => /^en/i.test(v.lang)) ??
      voices.find((v) => v.default) ??
      null
    );
  }

  private bindVoicesChanged(synth: SpeechSynthesis): void {
    if (this.voicesListenerBound) return;
    this.voicesListenerBound = true;
    const refresh = () => {
      try {
        const list = synth.getVoices();
        if (list.length > 0) {
          this.cachedVoice = this.pickBestVoice(list);
          console.debug(
            '[BLOCK MASTER Voice] Loaded voices:',
            list.length,
            'selected:',
            this.cachedVoice ? `${this.cachedVoice.name} (${this.cachedVoice.lang}, local=${this.cachedVoice.localService})` : 'system default'
          );
        }
      } catch (err) {
        console.warn('[BLOCK MASTER Voice] Failed to refresh voices:', err);
      }
    };
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', refresh);
    } else if ('onvoiceschanged' in synth) {
      synth.onvoiceschanged = refresh;
    }
  }

  private resolvePraiseVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
    this.bindVoicesChanged(synth);
    if (this.cachedVoice) return this.cachedVoice;
    try {
      const voices = synth.getVoices();
      if (voices.length > 0) {
        this.cachedVoice = this.pickBestVoice(voices);
        return this.cachedVoice;
      }
    } catch (err) {
      console.warn('[BLOCK MASTER Voice] getVoices() error:', err);
    }
    return null;
  }

  private unlockSpeech(): void {
    if (this.speechUnlocked) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.speechUnlocked = true;
      console.warn('[BLOCK MASTER Voice] speechSynthesis is unavailable in this browser/WebView.');
      return;
    }
    try {
      const synth = window.speechSynthesis;
      this.bindVoicesChanged(synth);
      this.resolvePraiseVoice(synth);
      if (synth.paused) {
        synth.resume();
      }
      this.speechUnlocked = true;
    } catch (err) {
      console.warn('[BLOCK MASTER Voice] Speech unlock failed:', err);
    }
  }

  private duckBgmForVoice(): void {
    if (typeof window === 'undefined') return;
    if (this.bgmDuckTimer !== null) {
      window.clearTimeout(this.bgmDuckTimer);
      this.bgmDuckTimer = null;
    }
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.volume = 0.12;
    }
    // Safety restore in case a mobile WebView omits utterance onend
    this.bgmDuckTimer = window.setTimeout(() => {
      this.bgmDuckTimer = null;
      this.restoreBgmVolume();
    }, 2400);
  }

  private restoreBgmVolume(): void {
    if (typeof window !== 'undefined' && this.bgmDuckTimer !== null) {
      window.clearTimeout(this.bgmDuckTimer);
      this.bgmDuckTimer = null;
    }
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.defaultBgmVolume;
    }
  }

  private dispatchUtterance(
    synth: SpeechSynthesis,
    word: string,
    voice: SpeechSynthesisVoice | null,
    isRetry: boolean
  ): void {
    const utterance = new SpeechSynthesisUtterance(word);
    if (voice) {
      utterance.voice = voice;
    }
    utterance.lang = voice?.lang ?? 'en-US';
    utterance.rate = 1.05;
    utterance.pitch = 1.1;
    utterance.volume = 1.0;

    // Keep strong reference to prevent Android Chrome GC from dropping audio mid-queue
    this.activeUtterance = utterance;

    utterance.onstart = () => {
      console.debug('[BLOCK MASTER Voice] Speaking:', word);
    };

    utterance.onend = () => {
      if (this.activeUtterance === utterance) {
        this.activeUtterance = null;
        this.restoreBgmVolume();
      }
    };

    utterance.onerror = (event) => {
      const errCode = event?.error ?? 'unknown';
      if (errCode === 'canceled' || errCode === 'interrupted') {
        if (this.activeUtterance === utterance) {
          this.activeUtterance = null;
          this.restoreBgmVolume();
        }
        return;
      }
      console.warn('[BLOCK MASTER Voice] Playback error:', errCode, 'word:', word, 'retry:', isRetry);
      if (this.activeUtterance === utterance) {
        this.activeUtterance = null;
      }
      // If a pinned voice fails offline on Android, retry once using the system default voice
      if (!isRetry && voice) {
        try {
          if (synth.paused) synth.resume();
          this.dispatchUtterance(synth, word, null, true);
          return;
        } catch (retryErr) {
          console.warn('[BLOCK MASTER Voice] Retry failed:', retryErr);
        }
      }
      this.restoreBgmVolume();
    };

    synth.speak(utterance);
  }

  speakPraise(word: string): void {
    if (!this.soundEnabled || !word) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      console.warn('[BLOCK MASTER Voice] speechSynthesis unavailable; skipping voice for:', word);
      return;
    }

    // IMPORTANT: Run synchronously inside the pointerup/tap user gesture so Android Chrome & TWA
    // do not drop speech due to missing transient user activation.
    try {
      const synth = window.speechSynthesis;
      if (synth.paused) {
        synth.resume();
      }
      // Only cancel when actually speaking/pending to avoid Chromium's empty-cancel silent bug
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      this.duckBgmForVoice();
      const preferred = this.resolvePraiseVoice(synth);
      this.dispatchUtterance(synth, word, preferred, false);
    } catch (err) {
      this.restoreBgmVolume();
      console.warn('[BLOCK MASTER Voice] Exception while speaking praise:', err);
    }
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
