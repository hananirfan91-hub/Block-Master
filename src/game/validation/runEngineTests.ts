import assert from 'node:assert/strict';
import {
  canAnyPieceFit,
  canPlacePiece,
  clearCompletedLines,
  createEmptyBoard,
  findCompletedLines,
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

// 1. Valid & invalid block placement
const board1 = createEmptyBoard();
const sq2 = BLOCK_SHAPES.find((s) => s.id === 'sq_2')!;
assert.equal(canPlacePiece(board1, sq2, 0, 0), true, '2x2 should fit at (0,0)');
assert.equal(canPlacePiece(board1, sq2, 9, 9), false, '2x2 should not fit out of bounds at (9,9)');
const placed1 = placePieceOnBoard(board1, sq2, 0, 0, 'cyan');
assert.equal(canPlacePiece(placed1, sq2, 0, 0), false, '2x2 should not overlap occupied cells');

// 2. Row clearing, column clearing, and simultaneous row + column clearing
let comboBoard = createEmptyBoard();
for (let c = 0; c < 10; c++) {
  if (c !== 4) comboBoard[4][c] = { filled: true, color: 'blue' };
}
for (let r = 0; r < 10; r++) {
  if (r !== 4) comboBoard[r][4] = { filled: true, color: 'purple' };
}
const dot = BLOCK_SHAPES.find((s) => s.id === 'dot_1')!;
const afterDot = placePieceOnBoard(comboBoard, dot, 4, 4, 'amber');
const cleared = findCompletedLines(afterDot);
assert.deepEqual(cleared.rows, [4], 'Row 4 should be complete');
assert.deepEqual(cleared.cols, [4], 'Col 4 should be complete');
assert.equal(cleared.totalLines, 2, 'Simultaneous row+col clear should equal 2 lines');

const { nextBoard, clearedCellCount } = clearCompletedLines(afterDot, cleared.rows, cleared.cols);
assert.equal(clearedCellCount, 19, '10 + 10 - 1 intersection = 19 unique cells cleared');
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
for (let r = 0; r < 10; r++) {
  for (let c = 0; c < 10; c++) {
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

console.log('ALL CORE ENGINE, HINT, LEVEL, DAILY, AND STORAGE TESTS PASSED!');
