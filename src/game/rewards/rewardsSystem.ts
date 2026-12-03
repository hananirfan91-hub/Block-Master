import { AchievementDef, PersistedSaveData } from '../../types/game';

export interface PlayerLevelInfo {
  level: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  progressPercent: number;
}

export function xpRequiredForLevel(level: number): number {
  return 250 + (level - 1) * 150;
}

export function getPlayerLevelInfo(totalXp: number): PlayerLevelInfo {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  let req = xpRequiredForLevel(level);

  while (remaining >= req && level < 999) {
    remaining -= req;
    level++;
    req = xpRequiredForLevel(level);
  }

  return {
    level,
    currentLevelXp: remaining,
    xpForNextLevel: req,
    progressPercent: Math.min(100, Math.round((remaining / req) * 100)),
  };
}

export function calculateClassicRunCoins(score: number, linesCleared: number): number {
  const fromScore = Math.floor(score / 60);
  const fromLines = linesCleared * 5;
  return Math.max(5, Math.min(500, fromScore + fromLines));
}

export function calculateClassicRunXp(score: number, linesCleared: number): number {
  return Math.max(15, Math.floor(score / 25) + linesCleared * 10);
}

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  {
    id: 'first_game',
    title: 'First Game',
    description: 'Complete your first puzzle match.',
    rewardCoins: 50,
    icon: 'award',
    target: 1,
    getValue: (s) => s.stats.gamesPlayed,
  },
  {
    id: 'first_line',
    title: 'First Line Clear',
    description: 'Clear your very first full row or column.',
    rewardCoins: 50,
    icon: 'layers',
    target: 1,
    getValue: (s) => s.stats.totalLinesCleared,
  },
  {
    id: 'first_combo',
    title: 'First Combo',
    description: 'Clear 2 or more lines in a single move.',
    rewardCoins: 100,
    icon: 'zap',
    target: 1,
    getValue: (s) => s.stats.totalCombos,
  },
  {
    id: 'score_1000',
    title: 'Score Milestone 1K',
    description: 'Reach a Classic score of 1,000 points.',
    rewardCoins: 100,
    icon: 'star',
    target: 1000,
    getValue: (s) => s.stats.classicBestScore,
  },
  {
    id: 'score_5000',
    title: 'Master Scorer 5K',
    description: 'Reach a Classic score of 5,000 points.',
    rewardCoins: 250,
    icon: 'crown',
    target: 5000,
    getValue: (s) => s.stats.classicBestScore,
  },
  {
    id: 'games_10',
    title: '10 Games Played',
    description: 'Play 10 complete puzzle matches.',
    rewardCoins: 150,
    icon: 'flame',
    target: 10,
    getValue: (s) => s.stats.gamesPlayed,
  },
  {
    id: 'games_100',
    title: '100 Games Played',
    description: 'Play 100 complete puzzle matches.',
    rewardCoins: 500,
    icon: 'trophy',
    target: 100,
    getValue: (s) => s.stats.gamesPlayed,
  },
  {
    id: 'levels_10',
    title: '10 Levels Completed',
    description: 'Beat 10 Campaign levels.',
    rewardCoins: 150,
    icon: 'star',
    target: 10,
    getValue: (s) => s.stats.totalLevelsCompleted,
  },
  {
    id: 'levels_100',
    title: 'Chapter Conqueror',
    description: 'Complete 100 Campaign levels.',
    rewardCoins: 600,
    icon: 'crown',
    target: 100,
    getValue: (s) => s.stats.totalLevelsCompleted,
  },
  {
    id: 'daily_1',
    title: 'Daily Challenger',
    description: 'Complete a Daily Challenge puzzle.',
    rewardCoins: 150,
    icon: 'calendar',
    target: 1,
    getValue: (s) => s.stats.dailyChallengesCompleted,
  },
  {
    id: 'lines_500',
    title: 'Line Crusher',
    description: 'Clear 500 total lines across all modes.',
    rewardCoins: 300,
    icon: 'layers',
    target: 500,
    getValue: (s) => s.stats.totalLinesCleared,
  },
  {
    id: 'triple_clear',
    title: 'Triple Threat',
    description: 'Clear 3 or more lines in a single placement.',
    rewardCoins: 250,
    icon: 'zap',
    target: 3,
    getValue: (s) => s.stats.highestComboLines,
  },
];

export function evaluateNewAchievements(state: PersistedSaveData): {
  newlyUnlockedIds: string[];
  bonusCoins: number;
} {
  const unlockedSet = new Set(state.unlockedAchievements);
  const newlyUnlockedIds: string[] = [];
  let bonusCoins = 0;

  for (const ach of ACHIEVEMENTS_CATALOG) {
    if (!unlockedSet.has(ach.id) && ach.getValue(state) >= ach.target) {
      newlyUnlockedIds.push(ach.id);
      bonusCoins += ach.rewardCoins;
    }
  }

  return { newlyUnlockedIds, bonusCoins };
}
