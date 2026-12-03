import React from 'react';
import { Crown, Home, RotateCcw, Trophy } from 'lucide-react';
import { SupportedLanguage, t } from '../../utils/i18n';

interface GameOverModalProps {
  open: boolean;
  score: number;
  bestScore: number;
  linesCleared: number;
  coinsEarned: number;
  isNewRecord: boolean;
  reasonText?: string;
  language: SupportedLanguage;
  onRetry: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  open,
  score,
  bestScore,
  linesCleared,
  coinsEarned,
  isNewRecord,
  reasonText,
  language,
  onRetry,
  onHome,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'gameOver')}
    >
      <div className="bm-card-panel w-full max-w-[340px] rounded-3xl p-6 flex flex-col items-center text-center">
        {/* Golden Trophy Crest */}
        <div className="relative mb-2">
          <div className="w-20 h-20 rounded-full bg-amber-400/15 border border-amber-300/35 flex items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.3)]">
            <Trophy className="w-11 h-11 text-amber-400 drop-shadow-[0_2px_6px_rgba(245,158,11,0.6)]" />
          </div>
        </div>

        {/* Purple Ribbon Title */}
        <div className="px-7 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 via-violet-500 to-purple-600 border border-purple-300/40 shadow-md -mt-4 mb-4">
          <h2 className="font-display text-2xl font-black text-white tracking-wide">
            {t(language, 'gameOver')}
          </h2>
        </div>

        {reasonText && (
          <p className="text-xs text-indigo-200/80 mb-2">{reasonText}</p>
        )}

        <div className="text-xs uppercase tracking-wider text-indigo-200/75 font-semibold">
          {t(language, 'score')}
        </div>
        <div className="font-display text-4xl font-black text-white tabular-nums mb-2">
          {score.toLocaleString()}
        </div>

        <div className="flex items-center justify-center gap-4 text-sm text-indigo-100/90 mb-3">
          <div className="flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-400" />
            <span className="font-semibold tabular-nums">{bestScore.toLocaleString()}</span>
          </div>
          <span className="text-indigo-400/50">·</span>
          <div className="tabular-nums font-medium">
            {linesCleared} {t(language, 'lines')}
          </div>
        </div>

        {isNewRecord && (
          <div className="w-full py-1.5 px-4 mb-3 rounded-lg bg-gradient-to-r from-amber-500/20 via-amber-400 to-amber-500/20 text-[#1b1035] font-display font-black text-sm tracking-wider">
            NEW RECORD!
          </div>
        )}

        {coinsEarned > 0 && (
          <div className="mb-5 flex flex-col items-center">
            <span className="text-xs text-indigo-200/75 mb-1">Coins Earned</span>
            <div className="flex items-center gap-1.5 font-display font-extrabold text-xl text-amber-300 tabular-nums">
              <span className="w-5 h-5 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 inline-flex items-center justify-center text-[11px] font-black text-amber-950 shadow">
                $
              </span>
              <span>+{coinsEarned}</span>
            </div>
          </div>
        )}

        <div className="w-full grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="bm-btn-purple min-h-[48px] rounded-2xl px-4 py-3 font-display font-bold text-base flex items-center justify-center gap-2 transition-transform"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t(language, 'retry')}</span>
          </button>

          <button
            type="button"
            onClick={onHome}
            className="bm-btn-cyan min-h-[48px] rounded-2xl px-4 py-3 font-display font-bold text-base flex items-center justify-center gap-2 transition-transform"
          >
            <Home className="w-4 h-4" />
            <span>{t(language, 'home')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
