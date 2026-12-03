export interface MoveScoreResult {
  placementPoints: number;
  lineClearPoints: number;
  comboBonus: number;
  streakBonus: number;
  totalPoints: number;
  comboMultiplier: number;
  nextStreak: number;
}

const COMBO_MULTIPLIERS: Record<number, number> = {
  0: 1,
  1: 1,
  2: 1.5,
  3: 2.25,
  4: 3,
  5: 4,
};

export function calculateMoveScore(
  placedCells: number,
  linesCleared: number,
  currentStreak: number
): MoveScoreResult {
  // Base placement: 10 points per cell placed
  const placementPoints = placedCells * 10;

  if (linesCleared === 0) {
    return {
      placementPoints,
      lineClearPoints: 0,
      comboBonus: 0,
      streakBonus: 0,
      totalPoints: placementPoints,
      comboMultiplier: 1,
      nextStreak: 0,
    };
  }

  const multiplier = COMBO_MULTIPLIERS[linesCleared] ?? linesCleared;
  const baseLinePoints = linesCleared * 100;
  const lineClearPoints = Math.round(baseLinePoints * multiplier);
  const comboBonus = linesCleared >= 2 ? (linesCleared - 1) * 50 : 0;

  const nextStreak = currentStreak + 1;
  const streakBonus = nextStreak > 1 ? Math.min(nextStreak - 1, 6) * 25 : 0;

  return {
    placementPoints,
    lineClearPoints,
    comboBonus,
    streakBonus,
    totalPoints: placementPoints + lineClearPoints + comboBonus + streakBonus,
    comboMultiplier: multiplier,
    nextStreak,
  };
}
