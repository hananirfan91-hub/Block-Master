import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  FileText,
  Globe,
  Music,
  Palette,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { ConfirmModal } from '../../components/Modals/ConfirmModal';
import { GameSettings, PersistedSaveData } from '../../types/game';
import { LANGUAGE_LABELS, SupportedLanguage } from '../../utils/i18n';

interface SettingsScreenProps {
  save: PersistedSaveData;
  onBack: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onOpenThemeShop: () => void;
  onOpenHowToPlay: () => void;
  onOpenPrivacyPolicy: () => void;
  onOpenTerms: () => void;
  onResetGameData: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  save,
  onBack,
  onUpdateSettings,
  onOpenThemeShop,
  onOpenHowToPlay,
  onOpenPrivacyPolicy,
  onOpenTerms,
  onResetGameData,
}) => {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const cycleLanguage = () => {
    const order: SupportedLanguage[] = ['en', 'es', 'fr', 'de'];
    const idx = order.indexOf(save.settings.language);
    const next = order[(idx + 1) % order.length];
    onUpdateSettings({ language: next });
  };

  const renderToggle = (
    checked: boolean,
    onToggle: () => void,
    label: string
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
        checked ? 'bg-purple-600 justify-end' : 'bg-slate-700 justify-start'
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-white shadow" />
    </button>
  );

  return (
    <div className="h-full w-full flex flex-col items-center px-4 py-4 overflow-hidden">
      <header className="w-full max-w-[440px] flex items-center justify-between mb-4 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="font-display font-black text-xl text-white">Settings</h1>

        <div className="w-[44px]" />
      </header>

      <div className="w-full max-w-[440px] flex-1 bm-scroll flex flex-col gap-2.5 pb-6 pr-1">
        {/* Audio & Haptics Rows */}
        <div className="bm-card-panel rounded-2xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Volume2 className="w-5 h-5 text-cyan-300" />
            <span className="font-display font-bold text-sm text-white">
              Sound Effects
            </span>
          </div>
          {renderToggle(
            save.settings.soundEnabled,
            () => onUpdateSettings({ soundEnabled: !save.settings.soundEnabled }),
            'Toggle Sound Effects'
          )}
        </div>

        <div className="bm-card-panel rounded-2xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Music className="w-5 h-5 text-purple-300" />
            <span className="font-display font-bold text-sm text-white">
              Background Music
            </span>
          </div>
          {renderToggle(
            save.settings.musicEnabled,
            () => onUpdateSettings({ musicEnabled: !save.settings.musicEnabled }),
            'Toggle Background Music'
          )}
        </div>

        <div className="bm-card-panel rounded-2xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-emerald-300" />
            <span className="font-display font-bold text-sm text-white">
              Vibration
            </span>
          </div>
          {renderToggle(
            save.settings.vibrationEnabled,
            () =>
              onUpdateSettings({
                vibrationEnabled: !save.settings.vibrationEnabled,
              }),
            'Toggle Vibration'
          )}
        </div>

        <div className="bm-card-panel rounded-2xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <span className="font-display font-bold text-sm text-white">
              Reduced Motion
            </span>
          </div>
          {renderToggle(
            save.settings.reducedMotion,
            () =>
              onUpdateSettings({
                reducedMotion: !save.settings.reducedMotion,
              }),
            'Toggle Reduced Motion'
          )}
        </div>

        {/* Navigation Rows */}
        <button
          type="button"
          onClick={onOpenThemeShop}
          className="bm-card-panel rounded-2xl px-4 py-3.5 flex items-center justify-between hover:brightness-110"
        >
          <div className="flex items-center gap-3">
            <Palette className="w-5 h-5 text-pink-300" />
            <span className="font-display font-bold text-sm text-white">
              Theme
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-200">
            <span>Customize</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={cycleLanguage}
          className="bm-card-panel rounded-2xl px-4 py-3.5 flex items-center justify-between hover:brightness-110"
        >
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-cyan-300" />
            <span className="font-display font-bold text-sm text-white">
              Language
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-200">
            <span>{LANGUAGE_LABELS[save.settings.language]}</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenHowToPlay}
          className="bm-card-panel rounded-2xl px-4 py-3.5 flex items-center justify-between hover:brightness-110"
        >
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-amber-300" />
            <span className="font-display font-bold text-sm text-white">
              How to Play
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-200" />
        </button>

        <button
          type="button"
          onClick={onOpenPrivacyPolicy}
          className="bm-card-panel rounded-2xl px-4 py-3.5 flex items-center justify-between hover:brightness-110"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-300" />
            <span className="font-display font-bold text-sm text-white">
              Privacy Policy
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-200" />
        </button>

        <button
          type="button"
          onClick={onOpenTerms}
          className="bm-card-panel rounded-2xl px-4 py-3.5 flex items-center justify-between hover:brightness-110"
        >
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-sky-300" />
            <span className="font-display font-bold text-sm text-white">
              Terms &amp; Conditions
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-200" />
        </button>

        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="rounded-2xl px-4 py-3.5 flex items-center justify-between bg-red-950/50 border border-red-500/40 hover:bg-red-900/50 mt-2"
        >
          <div className="flex items-center gap-3">
            <Trash2 className="w-5 h-5 text-red-400" />
            <span className="font-display font-bold text-sm text-red-200">
              Reset Game Data
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-red-300" />
        </button>
      </div>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset All Progress?"
        message="This permanently clears your scores, coins, unlocked themes, campaign progress, and achievements on this device."
        confirmLabel="Reset Data"
        destructive
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetGameData();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
