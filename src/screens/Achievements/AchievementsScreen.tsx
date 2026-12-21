import React from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Gamepad2,
  Layers,
  MapPin,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS_CATALOG } from '../../game/rewards/rewardsSystem';
import { PersistedSaveData } from '../../types/game';

interface AchievementsScreenProps {
  save: PersistedSaveData;
  onBack: () => void;
}

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({
  save,
  onBack,
}) => {
  const unlockedCount = save.unlockedAchievements.length;
  const bestComboLabel =
    save.stats.highestComboLines > 0
      ? `${save.stats.highestComboLines} Lines`
      : (save.stats.bestStreak ?? 0) > 0
      ? `Streak x${save.stats.bestStreak}`
      : '—';

  const personalStats = [
    {
      label: 'Highest Score',
      value: save.stats.classicBestScore.toLocaleString(),
      icon: Crown,
      accent: 'text-amber-300',
    },
    {
      label: 'Games Played',
      value: save.stats.gamesPlayed.toLocaleString(),
      icon: Gamepad2,
      accent: 'text-cyan-300',
    },
    {
      label: 'Lines Cleared',
      value: save.stats.totalLinesCleared.toLocaleString(),
      icon: Layers,
      accent: 'text-sky-300',
    },
    {
      label: 'Levels Completed',
      value: save.stats.totalLevelsCompleted.toLocaleString(),
      icon: Trophy,
      accent: 'text-emerald-300',
    },
    {
      label: 'Current Level',
      value: `Lv. ${save.highestUnlockedLevel.toLocaleString()}`,
      icon: MapPin,
      accent: 'text-purple-300',
    },
    {
      label: 'Best Combo',
      value: bestComboLabel,
      icon: Flame,
      accent: 'text-pink-300',
    },
  ];

  return (
    <div className="h-full w-full flex flex-col items-center px-4 py-4 overflow-hidden">
      <header className="w-full max-w-[440px] flex items-center justify-between mb-4 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <h1 className="font-display font-black text-xl text-white">
            Stats &amp; Achievements
          </h1>
          <p className="text-xs text-cyan-300 font-semibold tabular-nums">
            {unlockedCount} / {ACHIEVEMENTS_CATALOG.length} Badges Unlocked
          </p>
        </div>

        <div className="w-[44px]" />
      </header>

      <div className="w-full max-w-[440px] flex-1 bm-scroll flex flex-col gap-2.5 pb-6 pr-1">
        {/* Personal Best & Offline Statistics Card */}
        <section className="bm-card-panel rounded-2xl p-3.5 mb-1" aria-label="Personal Statistics">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-display font-black text-sm text-white uppercase tracking-wide">
              Personal Statistics
            </h2>
            {(save.stats.bestStreak ?? 0) > 1 && (
              <span className="text-[11px] font-bold text-amber-300 tabular-nums">
                Best Streak x{save.stats.bestStreak}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {personalStats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-xl bg-[#101542]/90 border border-indigo-400/20 px-2.5 py-2 flex flex-col gap-0.5"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-indigo-200/80 uppercase tracking-wide">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${stat.accent}`} />
                    <span className="truncate">{stat.label}</span>
                  </div>
                  <div className="font-display font-black text-base text-white tabular-nums">
                    {stat.value}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <h2 className="font-display font-bold text-xs uppercase tracking-wider text-indigo-200/80 px-1 pt-1">
          Achievements
        </h2>

        {ACHIEVEMENTS_CATALOG.map((ach) => {
          const unlocked = save.unlockedAchievements.includes(ach.id);
          const currentVal = Math.min(ach.target, ach.getValue(save));
          const pct = Math.min(100, Math.round((currentVal / ach.target) * 100));

          return (
            <div
              key={ach.id}
              className={`bm-card-panel rounded-2xl p-3.5 flex items-center gap-3.5 ${
                unlocked ? 'border-amber-300/50' : ''
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  unlocked
                    ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 shadow'
                    : 'bg-[#10143b] text-indigo-400/60 border border-indigo-400/20'
                }`}
              >
                {unlocked ? (
                  <Trophy className="w-6 h-6" />
                ) : (
                  <Award className="w-6 h-6" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-sm text-white truncate">
                    {ach.title}
                  </h2>
                  {unlocked ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-emerald-300 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      +{ach.rewardCoins}
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-amber-300 shrink-0 tabular-nums">
                      +{ach.rewardCoins} Coins
                    </span>
                  )}
                </div>

                <p className="text-xs text-indigo-200/80 mb-1.5">
                  {ach.description}
                </p>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-[#0a0d2d] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        unlocked
                          ? 'bg-emerald-400'
                          : 'bg-gradient-to-r from-cyan-400 to-purple-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-indigo-200/85 tabular-nums">
                    {currentVal.toLocaleString()} / {ach.target.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
