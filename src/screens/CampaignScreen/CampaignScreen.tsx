import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Lock,
  Play,
  Star,
  Target,
} from 'lucide-react';
import {
  generateCampaignLevel,
  getChapterTitle,
  LEVELS_PER_CHAPTER,
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_CHAPTERS,
} from '../../game/levels/levelGenerator';
import { CampaignLevelConfig, PersistedSaveData } from '../../types/game';

interface CampaignScreenProps {
  save: PersistedSaveData;
  onBack: () => void;
  onStartLevel: (levelId: number) => void;
}

export const CampaignScreen: React.FC<CampaignScreenProps> = ({
  save,
  onBack,
  onStartLevel,
}) => {
  const currentChapter = Math.min(
    TOTAL_CHAPTERS,
    Math.max(1, Math.ceil(save.highestUnlockedLevel / LEVELS_PER_CHAPTER))
  );
  const [selectedChapter, setSelectedChapter] = useState<number>(currentChapter);
  const [previewLevel, setPreviewLevel] = useState<CampaignLevelConfig | null>(null);

  const completedCount = save.stats.totalLevelsCompleted;
  const overallPercent = Number(
    ((completedCount / TOTAL_CAMPAIGN_LEVELS) * 100).toFixed(1)
  );

  // Only generate/render the 100 levels of the currently selected chapter (efficient memory & DOM)
  const chapterLevels = useMemo(() => {
    const startId = (selectedChapter - 1) * LEVELS_PER_CHAPTER + 1;
    return Array.from({ length: LEVELS_PER_CHAPTER }, (_, idx) => {
      const id = startId + idx;
      const progress = save.levelProgress[id];
      const unlocked = id <= save.highestUnlockedLevel;
      const isCurrent = id === save.highestUnlockedLevel;
      return {
        id,
        levelInChapter: idx + 1,
        unlocked,
        isCurrent,
        completed: Boolean(progress?.completed),
        stars: progress?.stars ?? 0,
      };
    });
  }, [selectedChapter, save.highestUnlockedLevel, save.levelProgress]);

  const chapterCompletedCount = chapterLevels.filter((l) => l.completed).length;

  return (
    <div className="h-full w-full flex flex-col items-center px-4 py-4 overflow-hidden">
      {/* Header */}
      <header className="w-full max-w-[460px] flex items-center justify-between gap-3 mb-3 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <h1 className="font-display font-black text-xl text-white">
            Campaign
          </h1>
          <p className="text-xs text-indigo-200/80 tabular-nums">
            {completedCount.toLocaleString()} / {TOTAL_CAMPAIGN_LEVELS.toLocaleString()} Levels ({overallPercent}%)
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartLevel(save.highestUnlockedLevel)}
          className="bm-btn-gold min-h-[44px] rounded-xl px-3 font-display font-extrabold text-xs flex items-center gap-1"
        >
          <Play className="w-3.5 h-3.5 fill-[#1e1338]" />
          <span>Lv.{save.highestUnlockedLevel}</span>
        </button>
      </header>

      {/* Chapter Selector Card */}
      <div className="bm-card-panel w-full max-w-[460px] rounded-2xl p-3 mb-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={selectedChapter <= 1}
            onClick={() => setSelectedChapter((c) => Math.max(1, c - 1))}
            className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center disabled:opacity-40"
            aria-label="Previous Chapter"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center flex-1 min-w-0">
            <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
              Chapter {selectedChapter} of {TOTAL_CHAPTERS}
            </div>
            <div className="font-display font-bold text-base text-white truncate">
              {getChapterTitle(selectedChapter)}
            </div>
            <div className="text-[11px] text-indigo-200/75 tabular-nums">
              {chapterCompletedCount} / {LEVELS_PER_CHAPTER} completed
            </div>
          </div>

          <button
            type="button"
            disabled={selectedChapter >= TOTAL_CHAPTERS}
            onClick={() =>
              setSelectedChapter((c) => Math.min(TOTAL_CHAPTERS, c + 1))
            }
            className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center disabled:opacity-40"
            aria-label="Next Chapter"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Chapter Jump Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 pb-1 bm-scroll">
          {Array.from({ length: TOTAL_CHAPTERS }, (_, i) => i + 1).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setSelectedChapter(ch)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                ch === selectedChapter
                  ? 'bg-purple-600 text-white'
                  : 'bg-[#121644] text-indigo-200/75 hover:text-white'
              }`}
            >
              Ch.{ch}
            </button>
          ))}
        </div>
      </div>

      {/* 100 Levels Grid for Active Chapter */}
      <div className="w-full max-w-[460px] flex-1 bm-scroll pr-1">
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 pb-6">
          {chapterLevels.map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              disabled={!lvl.unlocked}
              onClick={() => setPreviewLevel(generateCampaignLevel(lvl.id))}
              className={`min-h-[68px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1 transition-transform ${
                !lvl.unlocked
                  ? 'bg-[#10143b]/70 border border-indigo-900/50 text-indigo-400/50 cursor-not-allowed'
                  : lvl.isCurrent
                  ? 'bm-btn-gold ring-2 ring-amber-200'
                  : lvl.completed
                  ? 'bm-btn-purple'
                  : 'bm-btn-indigo'
              }`}
            >
              {lvl.unlocked ? (
                <>
                  <span className="font-display font-black text-base tabular-nums leading-none">
                    {lvl.id}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${
                          s <= lvl.stars
                            ? 'text-amber-300 fill-amber-300'
                            : lvl.isCurrent
                            ? 'text-amber-900/40'
                            : 'text-indigo-950/70 fill-indigo-950/50'
                        }`}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 opacity-70" />
                  <span className="text-[11px] font-bold tabular-nums">
                    {lvl.id}
                  </span>
                </>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Level Objective Preview Sheet */}
      {previewLevel && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bm-card-panel w-full max-w-[360px] rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-cyan-300 uppercase">
                  Chapter {previewLevel.chapter} · {previewLevel.lessonTag}
                </div>
                <h2 className="font-display font-black text-2xl text-white">
                  {previewLevel.title}
                </h2>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-indigo-200/75">Difficulty</div>
                <div className="font-display font-bold text-base text-amber-300 tabular-nums">
                  {previewLevel.difficultyScore}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#11153e] border border-indigo-400/25 p-3.5 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Target className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{previewLevel.objective.description}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-indigo-200/80">
                <span>
                  Move Limit:{' '}
                  <strong className="text-white">
                    {previewLevel.moveLimit ?? 'Unlimited'}
                  </strong>
                </span>
                <span>
                  Reward:{' '}
                  <strong className="text-amber-300">
                    +{previewLevel.rewardCoins} Coins
                  </strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPreviewLevel(null)}
                className="bm-btn-indigo min-h-[48px] rounded-2xl font-display font-bold text-sm"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = previewLevel.levelId;
                  setPreviewLevel(null);
                  onStartLevel(id);
                }}
                className="bm-btn-gold min-h-[48px] rounded-2xl font-display font-black text-base flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-[#1e1338]" />
                <span>Play</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
