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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bm-card-panel w-full max-w-[345px] rounded-3xl p-6 flex flex-col items-center text-center">
        {/* 3 Stars Row */}
        <div className="flex items-end justify-center gap-3 mb-3">
          {[1, 2, 3].map((idx) => {
            const active = idx <= stars;
            const middle = idx === 2;
            return (
              <Star
                key={idx}
                className={`${middle ? 'w-12 h-12 -translate-y-1.5' : 'w-9 h-9'} transition-transform ${
                  active
                    ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]'
                    : 'text-indigo-800 fill-indigo-950'
                }`}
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
              <Sparkles className="w-3.5 h-3.5" />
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
