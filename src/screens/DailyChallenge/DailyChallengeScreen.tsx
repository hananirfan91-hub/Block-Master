import React, { useMemo } from 'react';
import { Calendar, CheckCircle2, Play, X } from 'lucide-react';
import { createBoardFromPrefilled } from '../../game/board/boardLogic';
import {
  formatReadableDate,
  generateDailyChallenge,
  getLocalDateKey,
} from '../../game/levels/dailyChallenge';
import { getBlockPalette } from '../../game/themes/themesCatalog';
import { PersistedSaveData } from '../../types/game';

interface DailyChallengeScreenProps {
  save: PersistedSaveData;
  onClose: () => void;
  onStartDaily: (dateKey: string) => void;
}

export const DailyChallengeScreen: React.FC<DailyChallengeScreenProps> = ({
  save,
  onClose,
  onStartDaily,
}) => {
  const dateKey = getLocalDateKey();
  const config = useMemo(() => generateDailyChallenge(dateKey), [dateKey]);
  const previewBoard = useMemo(
    () => createBoardFromPrefilled(config.prefilledCells),
    [config.prefilledCells]
  );
  const palette = getBlockPalette(save.settings.activeBlockThemeId);
  const completion = save.dailyCompletedDates[dateKey];

  return (
    <div className="h-full w-full flex flex-col items-center justify-center px-4 py-4 overflow-y-auto bm-scroll">
      <div className="bm-card-panel w-full max-w-[380px] rounded-3xl p-5 flex flex-col gap-4">
        {/* Header matching Reference #5 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h1 className="font-display font-black text-xl text-white leading-tight">
                Daily Challenge
              </h1>
              <div className="text-xs text-indigo-200/80">
                {formatReadableDate(dateKey)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#11153e] border border-indigo-400/25 flex items-center justify-center text-indigo-200 hover:text-white"
            aria-label="Close Daily Challenge"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Light/Crisp Inner Card matching Reference #5 */}
        <div className="rounded-2xl bg-gradient-to-b from-indigo-100 to-indigo-50 text-[#171847] p-4 flex flex-col items-center gap-3 shadow-inner">
          <h2 className="font-display font-black text-lg text-[#1b1750]">
            {config.title}
          </h2>

          <div className="w-full grid grid-cols-[116px_1fr] gap-3 items-center">
            {/* Mini 10x10 Board Preview */}
            <div className="w-[116px] h-[116px] rounded-xl bg-[#131849] p-1.5 grid grid-cols-10 grid-rows-10 gap-[1.5px] shadow">
              {previewBoard.map((row, r) =>
                row.map((cell, c) => (
                  <div
                    key={`${r}_${c}`}
                    className="rounded-[2px]"
                    style={{
                      background:
                        cell.filled && cell.color
                          ? palette[cell.color].main
                          : '#212a6d',
                    }}
                  />
                ))
              )}
            </div>

            <div className="flex flex-col gap-1.5 text-left">
              <div className="text-xs font-extrabold uppercase tracking-wide text-indigo-900/75">
                Objectives:
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1d1c4d]">
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
                <span>Clear {config.objective.targetLines} Lines</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1d1c4d]">
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
                <span>Score {config.objective.targetScore.toLocaleString()}</span>
              </div>

              <div className="pt-1">
                <div className="text-[11px] font-bold text-indigo-900/70">
                  Daily Reward
                </div>
                <div className="flex items-center gap-1.5 font-display font-black text-lg text-amber-600 tabular-nums">
                  <span className="w-5 h-5 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 inline-flex items-center justify-center text-[11px] font-black text-amber-950 shadow">
                    $
                  </span>
                  <span>{config.rewardCoins}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Completion Progress Bar */}
        <div className="rounded-xl bg-[#11153e] border border-indigo-400/25 px-3.5 py-2.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-indigo-100">
            Status:
          </span>
          {completion ? (
            <span className="flex items-center gap-1.5 font-bold text-emerald-300 tabular-nums">
              <CheckCircle2 className="w-4 h-4" />
              Completed ({completion.score.toLocaleString()} pts)
            </span>
          ) : (
            <span className="font-bold text-amber-300">
              Ready to Play
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onStartDaily(dateKey)}
          className="bm-btn-purple w-full min-h-[52px] rounded-2xl px-5 py-3 font-display font-black text-base flex items-center justify-center gap-2 transition-transform"
        >
          <Play className="w-5 h-5 fill-white" />
          <span>{completion ? 'Replay Challenge' : 'Play Challenge'}</span>
        </button>
      </div>
    </div>
  );
};
