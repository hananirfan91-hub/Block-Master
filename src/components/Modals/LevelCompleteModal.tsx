import React from 'react';
import { ArrowRight, Home, RotateCcw, Sparkles, Star } from 'lucide-react';
import { SupportedLanguage, t } from '../../utils/i18n';

interface LevelCompleteModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  stars: number; // 1..3
  score: number;
  coinsEarned: number;
  xpEarned: number;
  hasNextLevel: boolean;
  language: SupportedLanguage;
  onNextLevel?: () => void;
  onReplay: () => void;
  onHome: () => void;
}

const CELEBRATION_ELEMENTS = [
  { top: '12%', left: '10%', size: 'w-2.5 h-2.5 rounded-sm bg-amber-300', delay: '0s' },
  { top: '18%', right: '11%', size: 'w-2 h-2 rounded-full bg-cyan-300', delay: '-0.8s' },
  { top: '34%', left: '6%', size: 'w-2 h-2 rounded-full bg-emerald-300', delay: '-1.5s' },
  { top: '42%', right: '7%', size: 'w-2.5 h-2.5 rounded-sm bg-purple-400', delay: '-2.1s' },
  { bottom: '28%', left: '9%', size: 'w-2 h-2 rounded-sm bg-pink-400', delay: '-1.1s' },
  { bottom: '22%', right: '10%', size: 'w-2.5 h-2.5 rounded-full bg-amber-400', delay: '-2.6s' },
  { top: '8%', left: '46%', size: 'w-2 h-2 rounded-full bg-yellow-200', delay: '-0.4s' },
  { bottom: '12%', left: '52%', size: 'w-2 h-2 rounded-sm bg-sky-300', delay: '-1.8s' },
];

const BURST_PARTICLES = [
  { x: -115, y: -95, rot: -150, color: '#fbbf24', round: false, delay: 0 },
  { x: 118, y: -88, rot: 145, color: '#22d3ee', round: true, delay: 30 },
  { x: -130, y: -25, rot: -110, color: '#f472b6', round: false, delay: 45 },
  { x: 132, y: -18, rot: 120, color: '#34d399', round: false, delay: 20 },
  { x: -92, y: -128, rot: -175, color: '#a78bfa', round: true, delay: 55 },
  { x: 88, y: -132, rot: 165, color: '#fde047', round: false, delay: 15 },
  { x: -102, y: 78, rot: -130, color: '#38bdf8', round: true, delay: 40 },
  { x: 108, y: 82, rot: 140, color: '#fb7185', round: false, delay: 60 },
  { x: -45, y: -145, rot: -95, color: '#4ade80', round: false, delay: 35 },
  { x: 48, y: -140, rot: 110, color: '#facc15', round: true, delay: 50 },
];

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  open,
  title,
  subtitle,
  stars,
  score,
  coinsEarned,
  xpEarned,
  hasNextLevel,
  language,
  onNextLevel,
  onReplay,
  onHome,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Subtle floating celebration sparkles & short confetti burst */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <div className="relative w-full max-w-[420px] h-[440px]">
          {CELEBRATION_ELEMENTS.map((item, idx) => (
            <span
              key={idx}
              className={`absolute ${item.size} opacity-80 animate-bm-celebrate`}
              style={{
                top: item.top,
                bottom: item.bottom,
                left: item.left,
                right: item.right,
                animationDelay: item.delay,
              }}
            />
          ))}
          {BURST_PARTICLES.map((p, idx) => (
            <span
              key={`burst_${idx}`}
              className={`absolute left-1/2 top-1/3 w-2.5 h-2.5 animate-bm-burst-confetti ${
                p.round ? 'rounded-full' : 'rounded-[2px]'
              }`}
              style={{
                backgroundColor: p.color,
                animationDelay: `${p.delay}ms`,
                ['--burst-x' as string]: `${p.x}px`,
                ['--burst-y' as string]: `${p.y}px`,
                ['--burst-rot' as string]: `${p.rot}deg`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="relative bm-card-panel w-full max-w-[345px] rounded-3xl p-6 flex flex-col items-center text-center">
        {/* 3 Stars Row */}
        <div className="flex items-end justify-center gap-3 mb-3">
          {[1, 2, 3].map((idx) => {
            const active = idx <= stars;
            const middle = idx === 2;
            return (
              <Star
                key={idx}
                className={`${middle ? 'w-12 h-12 -translate-y-1.5' : 'w-9 h-9'} ${
                  active
                    ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)] animate-bm-star-pop'
                    : 'text-indigo-800 fill-indigo-950'
                }`}
                style={active ? { animationDelay: `${(idx - 1) * 110}ms` } : undefined}
              />
            );
          })}
        </div>

        <div className="px-6 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 text-[#092023] font-display text-lg font-black mb-2 shadow-md">
          {title}
        </div>
        <p className="text-sm text-indigo-100/90 mb-4">{subtitle}</p>

        <div className="w-full grid grid-cols-3 gap-2 rounded-2xl bg-[#11153e] border border-indigo-400/25 p-3 mb-5">
          <div>
            <div className="text-[11px] text-indigo-200/70">Score</div>
            <div className="font-display font-bold text-base text-white tabular-nums">
              {score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-indigo-200/70">Coins</div>
            <div className="font-display font-bold text-base text-amber-300 tabular-nums">
              +{coinsEarned}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-indigo-200/70">XP</div>
            <div className="font-display font-bold text-base text-cyan-300 tabular-nums flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5 animate-bm-twinkle" />
              +{xpEarned}
            </div>
          </div>
        </div>

        <div className="w-full flex flex-col gap-3">
          {hasNextLevel && onNextLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="bm-btn-gold w-full min-h-[50px] rounded-2xl px-5 py-3 font-display font-extrabold text-base flex items-center justify-center gap-2 transition-transform"
            >
              <span>Next Level</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="bm-btn-purple min-h-[46px] rounded-2xl px-4 py-2.5 font-display font-bold text-sm flex items-center justify-center gap-2 transition-transform"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onHome}
              className="bm-btn-cyan min-h-[46px] rounded-2xl px-4 py-2.5 font-display font-bold text-sm flex items-center justify-center gap-2 transition-transform"
            >
              <Home className="w-4 h-4" />
              <span>{t(language, 'home')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
