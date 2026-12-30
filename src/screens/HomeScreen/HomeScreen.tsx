import React, { useMemo } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  HelpCircle,
  Map,
  Palette,
  Play,
  Settings,
  Snowflake,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { BlockMasterLogo } from '../../components/Branding/BlockMasterLogo';
import { getLocalDateKey } from '../../game/levels/dailyChallenge';
import { TOTAL_CAMPAIGN_LEVELS } from '../../game/levels/levelGenerator';
import { getPlayerLevelInfo } from '../../game/rewards/rewardsSystem';
import { PersistedSaveData, ScreenId } from '../../types/game';
import { t } from '../../utils/i18n';

interface HomeScreenProps {
  save: PersistedSaveData;
  onNavigate: (screen: ScreenId) => void;
  onStartClassic: () => void;
  onResumeActive: () => void;
  onQuickPlayCampaign: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  save,
  onNavigate,
  onStartClassic,
  onResumeActive,
  onQuickPlayCampaign,
}) => {
  const lang = save.settings.language;
  const levelInfo = getPlayerLevelInfo(save.xp);
  const todayKey = getLocalDateKey();
  const dailyDone = Boolean(save.dailyCompletedDates[todayKey]);
  const hasActiveSession = Boolean(save.activeSession);
  const showNewYear2027 = useMemo(
    () => Date.now() <= new Date(2027, 0, 7, 23, 59, 59, 999).getTime(),
    []
  );

  return (
    <div className="h-full w-full flex flex-col items-center justify-between px-4 py-4 sm:py-6 overflow-y-auto bm-scroll">
      {/* Top Bar: How to Play left, Coins center, Settings right */}
      <header className="w-full max-w-[420px] flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('howtoplay')}
          className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
          aria-label={t(lang, 'howToPlay')}
        >
          <HelpCircle className="w-5 h-5 text-cyan-300" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#151a4e]/95 border border-indigo-400/35 shadow-md min-h-[44px]"
          aria-label={`Coins: ${save.coins}`}
        >
          <span className="w-5 h-5 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 inline-flex items-center justify-center text-[11px] font-black text-amber-950 shadow">
            $
          </span>
          <span className="font-display font-extrabold text-base text-white tabular-nums">
            {save.coins.toLocaleString()}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
          aria-label={t(lang, 'settings')}
        >
          <Settings className="w-5 h-5 text-indigo-100" />
        </button>
      </header>

      {/* Center Hero Logo & Mode Actions */}
      <main className="w-full max-w-[420px] flex-1 flex flex-col items-center justify-center py-3 gap-3.5">
        <div className="relative flex flex-col items-center w-full">
          {/* Small subtle snowflake decorations tucked into open corners beside the logo */}
          <Snowflake
            className="pointer-events-none absolute top-2 left-5 w-3.5 h-3.5 text-sky-200/45 animate-bm-twinkle"
            style={{ animationDuration: '4.8s', animationDelay: '-0.8s' }}
            aria-hidden="true"
          />
          <Snowflake
            className="pointer-events-none absolute top-7 right-6 w-3 h-3 text-white/40 animate-bm-twinkle"
            style={{ animationDuration: '5.5s', animationDelay: '-2.2s' }}
            aria-hidden="true"
          />
          <Snowflake
            className="pointer-events-none absolute bottom-10 left-10 w-2.5 h-2.5 text-sky-100/35"
            aria-hidden="true"
          />
          <BlockMasterLogo showTagline />
        </div>

        {/* Compact New Year 2027 Announcement (purple, blue & gold matching existing identity) */}
        {showNewYear2027 && (
          <div
            className="relative w-full max-w-[330px] rounded-xl border border-amber-300/45 px-3.5 py-2 flex items-center justify-center overflow-hidden shrink-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(46,20,104,0.88) 0%, rgba(20,32,96,0.9) 55%, rgba(18,22,70,0.92) 100%)',
              boxShadow: 'inset 0 1px 0 rgba(254,240,138,0.22), 0 4px 14px rgba(10,12,42,0.45)',
            }}
          >
            {/* Mini golden firework sparkles flanking the announcement */}
            <span
              className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 w-1 h-1"
              aria-hidden="true"
            >
              {[0, 72, 144, 216, 288].map((angle) => (
                <span
                  key={`hl_${angle}`}
                  className="absolute left-0 top-0 block w-1 h-1 rounded-full bg-amber-300/90 animate-bm-mini-firework"
                  style={{
                    ['--fw-rot' as string]: `${angle}deg`,
                  }}
                />
              ))}
            </span>
            <span
              className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 w-1 h-1"
              aria-hidden="true"
            >
              {[36, 108, 180, 252, 324].map((angle) => (
                <span
                  key={`hr_${angle}`}
                  className="absolute left-0 top-0 block w-1 h-1 rounded-full bg-amber-200/90 animate-bm-mini-firework"
                  style={{
                    animationDelay: '1.3s',
                    ['--fw-rot' as string]: `${angle}deg`,
                  }}
                />
              ))}
            </span>

            <div className="relative flex flex-col items-center text-center leading-tight px-5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span className="font-display font-extrabold text-[13px] sm:text-sm tracking-wide bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-transparent">
                  Happy New Year 2027!
                </span>
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-medium text-indigo-100/90 mt-0.5">
                New Year, New Challenges, New Records!
              </span>
            </div>
          </div>
        )}

        {/* Player Level & XP Compact Progress Bar */}
        <div className="w-full max-w-[300px] flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-200/90">
            <span>Lv. {levelInfo.level}</span>
            <span className="tabular-nums text-cyan-300">
              {levelInfo.currentLevelXp} / {levelInfo.xpForNextLevel} XP
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#11153e] border border-indigo-400/30 overflow-hidden">
            <div
              className="h-full w-full bg-gradient-to-r from-cyan-400 to-purple-500 rounded-full transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${Math.max(0, Math.min(1, levelInfo.progressPercent / 100))})` }}
            />
          </div>
        </div>

        {/* Primary Play Button matching Reference Golden CTA */}
        <div className="w-full flex flex-col gap-2.5 mt-1">
          {hasActiveSession ? (
            <button
              type="button"
              onClick={onResumeActive}
              className="bm-btn-gold w-full min-h-[56px] rounded-2xl px-6 py-3.5 font-display font-black text-xl tracking-wide flex items-center justify-center gap-3 transition-transform"
            >
              <Play className="w-6 h-6 fill-[#1e1338]" />
              <span>Resume Match</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartClassic}
              className="bm-btn-gold w-full min-h-[56px] rounded-2xl px-6 py-3.5 font-display font-black text-xl tracking-wide flex items-center justify-center gap-3 transition-transform"
            >
              <Play className="w-6 h-6 fill-[#1e1338]" />
              <span>{t(lang, 'play')}</span>
            </button>
          )}

          {/* Classic Mode + Daily Challenge 2-column row matching reference */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onStartClassic}
              className="bm-btn-purple min-h-[58px] rounded-2xl px-3 py-2.5 flex items-center justify-center gap-2.5 transition-transform"
            >
              <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
              <span className="font-display font-bold text-sm leading-tight text-left">
                {t(lang, 'classicMode')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('daily')}
              className="bm-btn-cyan min-h-[58px] rounded-2xl px-3 py-2.5 flex items-center justify-center gap-2.5 relative transition-transform"
            >
              <Calendar className="w-5 h-5 text-white shrink-0" />
              <span className="font-display font-bold text-sm leading-tight text-left">
                {t(lang, 'dailyChallenge')}
              </span>
              {dailyDone && (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 absolute top-1.5 right-1.5" />
              )}
            </button>
          </div>

          {/* Campaign Mode Card (6,000 Levels) */}
          <div className="grid grid-cols-[1fr_auto] gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('campaign')}
              className="bm-card-panel min-h-[58px] rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 hover:brightness-110 active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-700 flex items-center justify-center shrink-0 shadow">
                  <Map className="w-5 h-5 text-amber-300" />
                </div>
                <div className="text-left">
                  <div className="font-display font-bold text-sm text-white">
                    {t(lang, 'campaignMode')}
                  </div>
                  <div className="text-[11px] text-indigo-200/80 tabular-nums">
                    Level {save.highestUnlockedLevel.toLocaleString()} /{' '}
                    {TOTAL_CAMPAIGN_LEVELS.toLocaleString()}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-300 whitespace-nowrap">
                60 Chapters
              </span>
            </button>

            <button
              type="button"
              onClick={onQuickPlayCampaign}
              className="bm-btn-purple min-h-[58px] min-w-[68px] rounded-2xl px-3 font-display font-bold text-xs flex flex-col items-center justify-center"
              aria-label={`Play Campaign Level ${save.highestUnlockedLevel}`}
            >
              <Play className="w-4 h-4 fill-white mb-0.5" />
              <span>Lv.{save.highestUnlockedLevel}</span>
            </button>
          </div>
        </div>

        {/* Best Score Trophy Banner matching reference */}
        <div className="flex flex-col items-center pt-1">
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-indigo-200/80 font-semibold">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>{t(lang, 'bestScore')}</span>
          </div>
          <div className="font-display font-black text-3xl text-white tabular-nums drop-shadow">
            {save.stats.classicBestScore.toLocaleString()}
          </div>
        </div>
      </main>

      {/* Bottom Shortcuts: Theme Shop & Achievements */}
      <footer className="w-full max-w-[420px] grid grid-cols-2 gap-3 shrink-0 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="bm-btn-indigo min-h-[48px] rounded-2xl px-3 py-2 flex items-center justify-center gap-2 text-sm font-display font-bold"
        >
          <Palette className="w-4 h-4 text-pink-300 shrink-0" />
          <span className="truncate">{t(lang, 'themeShop')}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('achievements')}
          className="bm-btn-indigo min-h-[48px] rounded-2xl px-3 py-2 flex items-center justify-center gap-2 text-sm font-display font-bold"
        >
          <Award className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="truncate">{t(lang, 'achievements')}</span>
        </button>
      </footer>
    </div>
  );
};
