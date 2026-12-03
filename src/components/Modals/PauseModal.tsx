import React from 'react';
import { Home, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { SupportedLanguage, t } from '../../utils/i18n';

interface PauseModalProps {
  open: boolean;
  soundEnabled: boolean;
  language: SupportedLanguage;
  onResume: () => void;
  onRestart: () => void;
  onRequestHome: () => void;
  onToggleSound: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  open,
  soundEnabled,
  language,
  onResume,
  onRestart,
  onRequestHome,
  onToggleSound,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'paused')}
    >
      <div className="bm-card-panel w-full max-w-[330px] rounded-3xl p-6 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full bg-gradient-to-b from-purple-500 to-indigo-700 border-2 border-indigo-300/40 shadow-lg flex items-center justify-center mb-3">
          <Pause className="w-7 h-7 text-white fill-white" />
        </div>

        <h2 className="font-display text-2xl font-bold text-white mb-5">
          {t(language, 'paused')}
        </h2>

        <div className="w-full flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="bm-btn-purple w-full min-h-[48px] rounded-2xl px-5 py-3 font-display font-bold text-base flex items-center justify-center gap-2.5 transition-transform"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>{t(language, 'resume')}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="bm-btn-cyan w-full min-h-[48px] rounded-2xl px-5 py-3 font-display font-bold text-base flex items-center justify-center gap-2.5 transition-transform"
          >
            <RotateCcw className="w-5 h-5" />
            <span>{t(language, 'restart')}</span>
          </button>

          <button
            type="button"
            onClick={onRequestHome}
            className="bm-btn-indigo w-full min-h-[48px] rounded-2xl px-5 py-3 font-display font-bold text-base flex items-center justify-center gap-2.5 transition-transform"
          >
            <Home className="w-5 h-5" />
            <span>{t(language, 'home')}</span>
          </button>

          <div className="mt-1 flex items-center justify-between px-4 py-3 rounded-2xl bg-[#151a4c] border border-indigo-400/25">
            <div className="flex items-center gap-2.5 font-semibold text-sm text-indigo-100">
              {soundEnabled ? (
                <Volume2 className="w-5 h-5 text-cyan-300" />
              ) : (
                <VolumeX className="w-5 h-5 text-indigo-300/60" />
              )}
              <span>{t(language, 'sound')}</span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              onClick={onToggleSound}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                soundEnabled ? 'bg-purple-600 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
