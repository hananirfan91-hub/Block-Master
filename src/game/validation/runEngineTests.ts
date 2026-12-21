import assert from 'node:assert/strict';
import {
  BOARD_SIZE,
  canAnyPieceFit,
  canPlacePiece,
  clearCompletedLines,
  createEmptyBoard,
  findCompletedLines,
  findNearestSnapCell,
  placePieceOnBoard,
} from '../board/boardLogic';
import { computeBestHint } from '../hints/hintEngine';
import { generateDailyChallenge, isDailyObjectiveComplete } from '../levels/dailyChallenge';
import {
  calculateLevelStars,
  generateCampaignLevel,
  isObjectiveCompleted,
} from '../levels/levelGenerator';
import { BLOCK_SHAPES, generateBalancedTray } from '../pieces/blockShapes';
import { calculateMoveScore } from '../scoring/scoringEngine';
import {
  createDefaultSaveData,
  validateAndMigrateSaveData,
} from '../../storage/saveManager/saveManager';

// 1. Valid & invalid block placement (8x8 grid)
assert.equal(BOARD_SIZE, 8, 'Main gameplay grid must be 8x8');
const board1 = createEmptyBoard();
const sq2 = BLOCK_SHAPES.find((s) => s.id === 'sq_2')!;
assert.equal(canPlacePiece(board1, sq2, 0, 0), true, '2x2 should fit at (0,0)');
assert.equal(
  canPlacePiece(board1, sq2, BOARD_SIZE - 1, BOARD_SIZE - 1),
  false,
  '2x2 should not fit out of bounds at (7,7)'
);
const placed1 = placePieceOnBoard(board1, sq2, 0, 0, 'cyan');
assert.equal(canPlacePiece(placed1, sq2, 0, 0), false, '2x2 should not overlap occupied cells');

// 1b. Smart grid snapping
const exactSnap = findNearestSnapCell(placed1, sq2, 2.1, 2.2);
assert.ok(exactSnap !== null && exactSnap.isValid && exactSnap.row === 2 && exactSnap.col === 2, 'Exact valid cell snaps directly');
const neighborSnap = findNearestSnapCell(placed1, sq2, 1.4, 1.4);
assert.ok(neighborSnap !== null && neighborSnap.isValid, 'Near occupied corner snaps to nearest valid neighbor');
const blockedBoard = createEmptyBoard();
for (let r = 0; r < 5; r++) {
  for (let c = 0; c < 5; c++) {
    blockedBoard[r][c] = { filled: true, color: 'blue' };
  }
}
const invalidSnap = findNearestSnapCell(blockedBoard, sq2, 1, 1);
assert.ok(invalidSnap !== null && invalidSnap.isValid === false, 'Fully surrounded region returns invalid snap preview');

// 2. Row clearing, column clearing, and simultaneous row + column clearing
let comboBoard = createEmptyBoard();
for (let c = 0; c < BOARD_SIZE; c++) {
  if (c !== 4) comboBoard[4][c] = { filled: true, color: 'blue' };
}
for (let r = 0; r < BOARD_SIZE; r++) {
  if (r !== 4) comboBoard[r][4] = { filled: true, color: 'purple' };
}
const dot = BLOCK_SHAPES.find((s) => s.id === 'dot_1')!;
const afterDot = placePieceOnBoard(comboBoard, dot, 4, 4, 'amber');
const cleared = findCompletedLines(afterDot);
assert.deepEqual(cleared.rows, [4], 'Row 4 should be complete');
assert.deepEqual(cleared.cols, [4], 'Col 4 should be complete');
assert.equal(cleared.totalLines, 2, 'Simultaneous row+col clear should equal 2 lines');

const { nextBoard, clearedCellCount } = clearCompletedLines(afterDot, cleared.rows, cleared.cols);
assert.equal(clearedCellCount, BOARD_SIZE * 2 - 1, '8 + 8 - 1 intersection = 15 unique cells cleared');
assert.equal(nextBoard[4][4].filled, false, 'Cleared intersection should be empty');

// 3. Scoring & combo multipliers
const singleScore = calculateMoveScore(4, 1, 0);
assert.equal(singleScore.totalPoints, 140, '4 cells (40) + 1 line (100)');
const comboScore = calculateMoveScore(1, 2, 1);
assert.equal(comboScore.comboMultiplier, 1.5);
assert.equal(comboScore.nextStreak, 2);
assert.ok(comboScore.totalPoints > 300, 'Combo + streak should award bonus points');

// 4. Game over detection
let fullBoard = createEmptyBoard();
for (let r = 0; r < BOARD_SIZE; r++) {
  for (let c = 0; c < BOARD_SIZE; c++) {
    fullBoard[r][c] = { filled: true, color: 'red' };
  }
}
const { tray } = generateBalancedTray(fullBoard, 42);
assert.equal(canAnyPieceFit(fullBoard, tray), false, 'Full board should detect Game Over');
assert.equal(computeBestHint(fullBoard, tray), null, 'Hint engine returns null when no move exists');

// 5. Hint accuracy
const hint = computeBestHint(comboBoard, [
  { uid: 'h1', shape: dot, color: 'amber', used: false },
]);
assert.ok(hint !== null, 'Hint should find intersection placement');
assert.equal(hint!.row, 4);
assert.equal(hint!.col, 4);
assert.equal(hint!.expectedLinesCleared, 2);

// 6. Campaign level progression & stars
const lv1 = generateCampaignLevel(1);
const lv100 = generateCampaignLevel(100);
assert.equal(lv1.difficultyScore, 10);
assert.ok(lv100.difficultyScore >= 12.4, 'Level 100 difficulty must be >= 12.4');
assert.equal(isObjectiveCompleted(lv1.objective, lv1.objective.targetScore, 0, 0), true);
assert.equal(calculateLevelStars(lv1, lv1.objective.targetScore * 2, 5), 3);

// 7. Daily challenge determinism across different dates
const d1 = generateDailyChallenge('2026-12-03');
const d1Repeat = generateDailyChallenge('2026-12-03');
const d2 = generateDailyChallenge('2026-12-04');
assert.equal(d1.seed, d1Repeat.seed, 'Same date produces identical daily puzzle');
assert.notEqual(d1.seed, d2.seed, 'Different dates produce different daily puzzles');
assert.equal(
  isDailyObjectiveComplete(d1, d1.objective.targetScore, d1.objective.targetLines),
  true
);

// 8. Save migration & validation resilience
const corrupted = validateAndMigrateSaveData({ coins: -50, highestUnlockedLevel: 999999 });
const defaults = createDefaultSaveData();
assert.equal(corrupted.coins, defaults.coins, 'Negative coins fall back safely');
assert.equal(corrupted.highestUnlockedLevel, 6000, 'Level clamps at 6000');
assert.equal(defaults.settings.musicEnabled, true, 'Background music is enabled by default');
const v1Migrated = validateAndMigrateSaveData({ version: 1, settings: { musicEnabled: false } });
assert.equal(v1Migrated.settings.musicEnabled, true, 'v1 saves migrate to default-on music');
const v2Preserved = validateAndMigrateSaveData({ version: 2, settings: { musicEnabled: false } });
assert.equal(v2Preserved.settings.musicEnabled, false, 'v2 explicit music-off preference is preserved');

// 8b. Legacy 10x10 activeSession closes safely while preserving all player progress
const legacy10x10Board = Array.from({ length: 10 }, () =>
  Array.from({ length: 10 }, () => ({ filled: false, color: null }))
);
const legacySave = validateAndMigrateSaveData({
  version: 2,
  coins: 420,
  highestUnlockedLevel: 37,
  stats: { classicBestScore: 2450, totalLinesCleared: 88, gamesPlayed: 14 },
  levelProgress: { '1': { stars: 3, bestScore: 520, completed: true } },
  settings: { soundEnabled: true, musicEnabled: false, vibrationEnabled: true },
  activeSession: {
    mode: 'classic',
    board: legacy10x10Board,
    tray: [],
    score: 300,
    linesCleared: 2,
    movesUsed: 5,
    streak: 0,
    comboMax: 1,
    undoStack: [],
    seed: 123,
    startedAt: 1000,
  },
});
assert.equal(legacySave.activeSession, null, 'Legacy 10x10 active board must be safely cleared');
assert.equal(legacySave.coins, 420, 'Coins preserved during 8x8 migration');
assert.equal(legacySave.highestUnlockedLevel, 37, 'Campaign level preserved during 8x8 migration');
assert.equal(legacySave.stats.classicBestScore, 2450, 'Best score preserved during 8x8 migration');
assert.equal(legacySave.stats.gamesPlayed, 14, 'Games played preserved during 8x8 migration');
assert.equal(legacySave.stats.bestStreak, 0, 'Missing bestStreak defaults cleanly to 0');
assert.equal(legacySave.levelProgress['1']?.stars, 3, 'Level stars preserved during 8x8 migration');
assert.equal(legacySave.settings.musicEnabled, false, 'Settings preserved during 8x8 migration');

// 9. Shape collection & balanced tray variety
const requiredShapeIds = [
  'dot_1',
  'line_2_h',
  'line_2_v',
  'line_3_h',
  'line_3_v',
  'line_4_h',
  'line_4_v',
  'sq_2',
  'sq_3',
  'rect_2x3',
  'rect_3x2',
  'rect_2x4',
  'rect_4x2',
];
for (const id of requiredShapeIds) {
  const shape = BLOCK_SHAPES.find((s) => s.id === id);
  assert.ok(shape, `Missing required shape: ${id}`);
  assert.ok(shape!.matrix.length <= BOARD_SIZE && shape!.matrix[0].length <= BOARD_SIZE, `Shape ${id} must fit on 8x8`);
}
const balancedEmpty = generateBalancedTray(createEmptyBoard(), 777);
assert.equal(balancedEmpty.tray.length, 3, 'Tray must contain 3 pieces');
assert.equal(new Set(balancedEmpty.tray.map((p) => p.shape.id)).size, 3, 'Open-board tray deals 3 distinct shapes');

console.log('ALL CORE ENGINE, SNAP, HINT, LEVEL, DAILY, SHAPE, AND STORAGE TESTS PASSED!');
