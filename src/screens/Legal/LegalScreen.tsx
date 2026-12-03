import React, { useState } from 'react';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';

interface LegalScreenProps {
  initialTab: 'privacy' | 'terms';
  onBack: () => void;
}

export const LegalScreen: React.FC<LegalScreenProps> = ({
  initialTab,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>(initialTab);

  return (
    <div className="h-full w-full flex flex-col items-center px-4 py-4 overflow-hidden">
      <header className="w-full max-w-[440px] flex items-center justify-between mb-3 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
          aria-label="Back to Settings"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="font-display font-black text-xl text-white">
          {activeTab === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
        </h1>

        <div className="w-[44px]" />
      </header>

      {/* Switcher between Privacy Policy & Terms & Conditions */}
      <div className="w-full max-w-[440px] grid grid-cols-2 gap-2 mb-3 shrink-0 p-1 rounded-2xl bg-[#101542]/90 border border-indigo-400/25">
        <button
          type="button"
          onClick={() => setActiveTab('privacy')}
          className={`min-h-[42px] rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'privacy'
              ? 'bg-purple-600 text-white shadow'
              : 'text-indigo-200/80 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Privacy Policy</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('terms')}
          className={`min-h-[42px] rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'terms'
              ? 'bg-purple-600 text-white shadow'
              : 'text-indigo-200/80 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>Terms & Conditions</span>
        </button>
      </div>

      <div className="w-full max-w-[440px] flex-1 bm-scroll flex flex-col gap-3 pb-6 pr-1">
        {activeTab === 'privacy' ? (
          <>
            <div className="bm-card-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-cyan-300 font-semibold">
                <span>BLOCK MASTER (com.hananirfan.blockmaster)</span>
                <span>Updated Dec 2026</span>
              </div>
              <h2 className="font-display font-bold text-base text-white">
                1. 100% Offline &amp; Zero Data Collection
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                BLOCK MASTER is an offline single-player puzzle game. We do not collect,
                transmit, sell, or share any personal information, device identifiers,
                location data, contacts, or gameplay telemetry.
              </p>
            </div>

            <div className="bm-card-panel rounded-2xl p-4 space-y-2">
              <h2 className="font-display font-bold text-base text-white">
                2. Local Storage on Your Device
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                Your scores, campaign progress, daily challenge completions, unlocked
                themes, achievements, and audio/vibration preferences are saved strictly
                locally on your device using IndexedDB and localStorage. You can erase all
                saved data anytime via <strong>Settings → Reset Game Data</strong> or by
                uninstalling the app.
              </p>
            </div>

            <div className="bm-card-panel rounded-2xl p-4 space-y-2">
              <h2 className="font-display font-bold text-base text-white">
                3. No Third-Party Ads or Trackers
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                BLOCK MASTER contains no third-party advertising SDKs, no behavioral
                tracking, and no external analytics services. All levels, sound effects,
                music, and visual assets are bundled locally inside the app.
              </p>
            </div>

            <div className="bm-card-panel rounded-2xl p-4 space-y-2">
              <h2 className="font-display font-bold text-base text-white">
                4. Children&apos;s Privacy
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                Because BLOCK MASTER operates completely offline and collects zero personal
                data from any player, it is safe for players of all ages.
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="bm-card-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-cyan-300 font-semibold">
                <span>BLOCK MASTER (com.hananirfan.blockmaster)</span>
                <span>Effective Dec 2026</span>
              </div>
              <h2 className="font-display font-bold text-base text-white">
                1. Acceptance of Terms
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                By installing or playing BLOCK MASTER, you agree to these Terms &amp;
                Conditions. If you do not agree, please discontinue use and uninstall the
                application from your device.
              </p>
            </div>

            <div className="bm-card-panel rounded-2xl p-4 space-y-2">
              <h2 className="font-display font-bold text-base text-white">
                2. License &amp; Fair Use
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                You are granted a personal, non-exclusive, non-transferable license to play
                BLOCK MASTER for non-commercial entertainment. You may not reverse-engineer,
                redistribute, or repackage the game or its bundled assets without permission.
              </p>
            </div>

            <div className="bm-card-panel rounded-2xl p-4 space-y-2">
              <h2 className="font-display font-bold text-base text-white">
                3. Virtual Coins &amp; In-Game Items
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                Coins, XP, levels, achievements, and themes are virtual items earned solely
                through gameplay. They have no real-world monetary value, cannot be traded
                or redeemed for money, and may be reset if you clear app data or uninstall.
              </p>
            </div>

            <div className="bm-card-panel rounded-2xl p-4 space-y-2">
              <h2 className="font-display font-bold text-base text-white">
                4. Disclaimer of Warranties
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                BLOCK MASTER is provided &quot;as is&quot; without warranties of any kind.
                While we strive for reliable local persistence, we are not liable for loss
                of locally stored progress caused by device failure, OS updates, or manual
                data deletion.
              </p>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onBack}
          className="bm-btn-purple w-full min-h-[48px] rounded-2xl font-display font-bold text-sm mt-1"
        >
          Back to Settings
        </button>
      </div>
    </div>
  );
};
