import { ActiveGameState, BlockColorId, DailyChallengeConfig } from '../../types/game';
import { BOARD_SIZE, createBoardFromPrefilled } from '../board/boardLogic';
import { BLOCK_COLORS, generateBalancedTray } from '../pieces/blockShapes';
import { hashStringToSeed, SeededRandom } from './seededRng';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function generateDailyChallenge(dateKey: string = getLocalDateKey()): DailyChallengeConfig {
  const seed = hashStringToSeed(`BLOCK_MASTER_DAILY_${dateKey}`);
  const rng = new SeededRandom(seed);

  const prefilledCells: Array<{ r: number; c: number; color: BlockColorId }> = [];
  const occupied = new Set<string>();
  const rowCounts = new Array<number>(BOARD_SIZE).fill(0);
  const colCounts = new Array<number>(BOARD_SIZE).fill(0);

  const targetCells = 14 + rng.int(0, 6);
  let guard = 0;
  while (prefilledCells.length < targetCells && guard < 100) {
    guard++;
    const r = rng.int(1, BOARD_SIZE - 2);
    const c = rng.int(1, BOARD_SIZE - 2);
    const key = `${r},${c}`;
    if (occupied.has(key) || rowCounts[r] >= 6 || colCounts[c] >= 6) continue;
    occupied.add(key);
    rowCounts[r]++;
    colCounts[c]++;
    prefilledCells.push({ r, c, color: rng.pick(BLOCK_COLORS) });
  }

  const targetLines = 5 + rng.int(0, 3);
  const targetScore = 900 + rng.int(0, 4) * 150;

  return {
    dateKey,
    title: "Today's Puzzle",
    objective: {
      type: 'COMBO',
      targetScore,
      targetLines,
      targetCombos: 1,
      description: `Clear ${targetLines} lines & score ${targetScore.toLocaleString()}`,
    },
    moveLimit: null,
    prefilledCells,
    rewardCoins: 300,
    rewardXp: 250,
    seed,
  };
}

export function isDailyObjectiveComplete(
  config: DailyChallengeConfig,
  score: number,
  linesCleared: number
): boolean {
  return score >= config.objective.targetScore && linesCleared >= config.objective.targetLines;
}

export function createInitialDailySession(dateKey: string = getLocalDateKey()): ActiveGameState {
  const config = generateDailyChallenge(dateKey);
  const board = createBoardFromPrefilled(config.prefilledCells);
  const { tray, nextRngState } = generateBalancedTray(board, config.seed, {
    moveIndex: 0,
  });

  return {
    mode: 'daily',
    dailyDateKey: dateKey,
    board,
    tray,
    score: 0,
    linesCleared: 0,
    combosAchieved: 0,
    streak: 0,
    movesUsed: 0,
    hintsRemaining: 3,
    undoSnapshot: null,
    rngState: nextRngState,
    startedAt: Date.now(),
  };
}
