import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../../utils/audio';

export const NEW_YEAR_2027_STORAGE_KEY = 'bm_new_year_2027_seen';

/**
 * Returns true through January 7, 2027 (end of day local time)
 * so the celebration popup appears whenever the game opens during the season.
 */
export function shouldShowNewYear2027Popup(now: Date = new Date()): boolean {
  const expiry = new Date(2027, 0, 7, 23, 59, 59, 999);
  return now.getTime() <= expiry.getTime();
}

export function markNewYear2027PopupSeen(): void {
  try {
    window.localStorage.setItem(NEW_YEAR_2027_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota/privacy restrictions
  }
}

interface NewYear2027ModalProps {
  open: boolean;
  onPlay: () => void;
  onClose?: () => void;
}

const FIREWORK_BURSTS: ReadonlyArray<{
  top: string;
  left: string;
  delay: string;
  scale: number;
}> = [
  { top: '14%', left: '18%', delay: '0s', scale: 1 },
  { top: '16%', left: '82%', delay: '0.7s', scale: 0.92 },
  { top: '8%', left: '50%', delay: '1.35s', scale: 1.08 },
];

const FIREWORK_RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

const CONFETTI_PIECES: ReadonlyArray<{
  left: string;
  top: string;
  color: string;
  w: number;
  h: number;
  delay: string;
  duration: string;
  drift: string;
  rot: string;
  round?: boolean;
}> = [
  { left: '8%', top: '-4%', color: '#fbbf24', w: 7, h: 4, delay: '0s', duration: '3.8s', drift: '18px', rot: '220deg' },
  { left: '17%', top: '-6%', color: '#a855f7', w: 6, h: 6, delay: '-1.2s', duration: '4.4s', drift: '-14px', rot: '-180deg', round: true },
  { left: '28%', top: '-5%', color: '#fde047', w: 8, h: 4, delay: '-0.5s', duration: '3.6s', drift: '20px', rot: '260deg' },
  { left: '41%', top: '-4%', color: '#f59e0b', w: 5, h: 5, delay: '-2.1s', duration: '4.1s', drift: '-16px', rot: '190deg', round: true },
  { left: '53%', top: '-6%', color: '#fde68a', w: 7, h: 4, delay: '-0.9s', duration: '3.9s', drift: '14px', rot: '-240deg' },
  { left: '66%', top: '-4%', color: '#c084fc', w: 6, h: 6, delay: '-1.8s', duration: '4.5s', drift: '-18px', rot: '210deg', round: true },
  { left: '77%', top: '-5%', color: '#fbbf24', w: 8, h: 4, delay: '-0.3s', duration: '3.7s', drift: '16px', rot: '-200deg' },
  { left: '89%', top: '-4%', color: '#fef08a', w: 6, h: 4, delay: '-2.4s', duration: '4.2s', drift: '-14px', rot: '250deg' },
  { left: '13%', top: '-5%', color: '#fde047', w: 5, h: 5, delay: '-2.8s', duration: '4.6s', drift: '12px', rot: '170deg', round: true },
  { left: '47%', top: '-6%', color: '#9333ea', w: 7, h: 4, delay: '-1.5s', duration: '4.0s', drift: '-12px', rot: '-220deg' },
  { left: '72%', top: '-5%', color: '#f59e0b', w: 5, h: 5, delay: '-2.6s', duration: '4.3s', drift: '16px', rot: '200deg', round: true },
  { left: '94%', top: '-6%', color: '#fde68a', w: 6, h: 4, delay: '-1.1s', duration: '3.9s', drift: '-16px', rot: '-210deg' },
];

export const NewYear2027Modal: React.FC<NewYear2027ModalProps> = ({
  open,
  onPlay,
  onClose,
}) => {
  const [closing, setClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const playedChimeRef = useRef(false);

  useEffect(() => {
    if (!open) {
      playedChimeRef.current = false;
      setClosing(false);
      return;
    }
    if (!playedChimeRef.current) {
      playedChimeRef.current = true;
      soundEngine.playNewYearChime();
    }
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [open]);

  const handleLetsPlay = useCallback(() => {
    if (closing) return;
    markNewYear2027PopupSeen();
    soundEngine.playClick();
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onPlay();
    }, 185);
  }, [closing, onPlay]);

  const handleClose = useCallback(() => {
    if (closing) return;
    soundEngine.playClick();
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      if (onClose) {
        onClose();
      } else {
        onPlay();
      }
    }, 185);
  }, [closing, onClose, onPlay]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-5 overflow-hidden select-none ${
        closing ? 'animate-bm-ny-backdrop-out' : 'animate-bm-ny-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ny-2027-heading"
    >
      {/* Golden Fireworks (pure CSS GPU transforms) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {FIREWORK_BURSTS.map((fw, bIdx) => (
          <div
            key={`fw_${bIdx}`}
            className="absolute -ml-1 -mt-1"
            style={{
              top: fw.top,
              left: fw.left,
              transform: `scale(${fw.scale})`,
            }}
          >
            {FIREWORK_RAYS.map((angle, rIdx) => (
              <span
                key={`ray_${bIdx}_${rIdx}`}
                className="absolute left-0 top-0 block w-1.5 h-1.5 rounded-full bg-amber-300 animate-bm-ny-firework"
                style={{
                  animationDelay: fw.delay,
                  ['--fw-rot' as string]: `${angle}deg`,
                }}
              />
            ))}
          </div>
        ))}

        {/* Subtle Gold & Royal Purple Confetti */}
        {CONFETTI_PIECES.map((c, idx) => (
          <span
            key={`conf_${idx}`}
            className={`absolute animate-bm-ny-confetti ${c.round ? 'rounded-full' : 'rounded-[1px]'}`}
            style={{
              left: c.left,
              top: c.top,
              width: `${c.w}px`,
              height: `${c.h}px`,
              backgroundColor: c.color,
              animationDelay: c.delay,
              animationDuration: c.duration,
              ['--conf-drift' as string]: c.drift,
              ['--conf-rot' as string]: c.rot,
            }}
          />
        ))}
      </div>

      {/* Celebration Card: Dark Purple, Gold & Black */}
      <div
        className={`relative w-full max-w-[350px] rounded-3xl border-2 border-amber-400/75 px-6 py-7 text-center overflow-hidden ${
          closing ? 'animate-bm-ny-out' : 'animate-bm-ny-in'
        }`}
        style={{
          background:
            'linear-gradient(175deg, #240f4a 0%, #120726 52%, #070311 100%)',
          boxShadow:
            'inset 0 1px 0 rgba(254, 240, 138, 0.35), 0 0 36px rgba(251, 191, 36, 0.22), 0 18px 42px rgba(0, 0, 0, 0.8)',
        }}
      >
        {/* Top subtle radial gold crest glow */}
        <div
          className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-36 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(147,51,234,0.14) 55%, transparent 75%)',
          }}
          aria-hidden="true"
        />

        {/* Close button to return straight to the home screen */}
        {onClose && (
          <button
            type="button"
            onClick={handleClose}
            disabled={closing}
            aria-label="Close Happy New Year popup"
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/10 border border-amber-300/35 text-amber-100 flex items-center justify-center hover:bg-white/20 active:scale-95 transition-transform"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Brand & Year Emblem */}
        <div className="relative flex flex-col items-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-black/55 px-3.5 py-1 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-display font-extrabold text-[11px] tracking-[0.2em] uppercase text-amber-200">
              BLOCK MASTER
            </span>
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          </div>

          <div
            className="font-display font-black text-5xl sm:text-[54px] leading-none tracking-tight bg-gradient-to-b from-[#fff9c4] via-[#fbbf24] to-[#d97706] bg-clip-text text-transparent mb-2"
            style={{
              filter: 'drop-shadow(0 3px 0 rgba(0,0,0,0.85))',
            }}
          >
            2027
          </div>

          <h2
            id="ny-2027-heading"
            className="font-display font-black text-2xl sm:text-[26px] leading-tight bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-transparent mb-2"
          >
            Happy New Year 2027!
          </h2>

          <p className="text-sm font-medium text-purple-100/90 leading-snug mb-6 max-w-[260px]">
            New Year, New Challenges, New Records!
          </p>

          <button
            type="button"
            onClick={handleLetsPlay}
            disabled={closing}
            className="bm-btn-gold w-full min-h-[52px] rounded-2xl px-6 py-3 font-display font-black text-lg tracking-wider flex items-center justify-center gap-2.5 transition-transform"
          >
            <Play className="w-5 h-5 fill-[#1e1338]" />
            <span>LET&apos;S PLAY</span>
          </button>
        </div>
      </div>
    </div>
  );
};
