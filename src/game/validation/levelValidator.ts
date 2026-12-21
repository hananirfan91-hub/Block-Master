import { BoardGrid, ObjectiveType } from '../../types/game';
import {
  BOARD_SIZE,
  canPlacePiece,
  clearCompletedLines,
  createBoardFromPrefilled,
  findCompletedLines,
  placePieceOnBoard,
} from '../board/boardLogic';
import {
  generateCampaignLevel,
  isObjectiveCompleted,
  TOTAL_CAMPAIGN_LEVELS,
} from '../levels/levelGenerator';
import { generateBalancedTray } from '../pieces/blockShapes';
import { calculateMoveScore } from '../scoring/scoringEngine';

export interface LevelValidationIssue {
  levelId: number;
  reason: string;
}

export interface ValidationReport {
  totalConfiguredLevels: number;
  totalValidatedLevels: number;
  invalidLevelsCount: number;
  duplicateConfigurationsCount: number;
  level1Difficulty: number;
  level100Difficulty: number;
  level6000Difficulty: number;
  chapter1IncreasePercent: number;
  monotonicViolations: number;
  issues: LevelValidationIssue[];
  durationMs: number;
}

/**
 * Fast, objective-aware heuristic move selector used by the bounded solver.
 * When objectiveType === 'COMBO' and combosStillNeeded, rewards multi-line clears
 * heavily and rewards setting up intersecting near-complete rows & columns!
 */
function pickSolverMove(
  board: BoardGrid,
  tray: ReturnType<typeof generateBalancedTray>['tray'],
  objectiveType: ObjectiveType,
  needsCombo: boolean
): { pieceIndex: number; row: number; col: number } | null {
  let best: { pieceIndex: number; row: number; col: number; score: number } | null = null;

  for (let pIdx = 0; pIdx < tray.length; pIdx++) {
    const piece = tray[pIdx];
    if (piece.used) continue;

    const mRows = piece.shape.matrix.length;
    const mCols = piece.shape.matrix[0].length;

    for (let r = 0; r <= BOARD_SIZE - mRows; r++) {
      for (let c = 0; c <= BOARD_SIZE - mCols; c++) {
        if (!canPlacePiece(board, piece.shape, r, c)) continue;

        const placed = placePieceOnBoard(board, piece.shape, r, c, piece.color);
        const { rows, cols, totalLines } = findCompletedLines(placed);
        const { nextBoard } =
          totalLines > 0 ? clearCompletedLines(placed, rows, cols) : { nextBoard: placed };

        let moveScore = piece.shape.cellCount * 3;

        // Check if remaining tray pieces still fit after this move
        let keepsTrayAlive = true;
        for (let other = 0; other < tray.length; other++) {
          if (other === pIdx || tray[other].used) continue;
          const oShape = tray[other].shape;
          const oRows = oShape.matrix.length;
          const oCols = oShape.matrix[0].length;
          let fits = false;
          for (let rr = 0; rr <= BOARD_SIZE - oRows && !fits; rr++) {
            for (let cc = 0; cc <= BOARD_SIZE - oCols; cc++) {
              if (canPlacePiece(nextBoard, oShape, rr, cc)) {
                fits = true;
                break;
              }
            }
          }
          if (!fits) {
            keepsTrayAlive = false;
            break;
          }
        }
        if (keepsTrayAlive) moveScore += 500;

        // Fast board health: count near-full lines, isolated holes, and filled cells
        let nearLines = 0;
        let filledTotal = 0;
        let holes = 0;
        const rowCounts = new Array<number>(BOARD_SIZE).fill(0);
        const colCounts = new Array<number>(BOARD_SIZE).fill(0);

        for (let i = 0; i < BOARD_SIZE; i++) {
          for (let j = 0; j < BOARD_SIZE; j++) {
            if (nextBoard[i][j].filled) {
              rowCounts[i]++;
              colCounts[j]++;
              filledTotal++;
            } else {
              let blocked = 0;
              if (i === 0 || nextBoard[i - 1][j].filled) blocked++;
              if (i === BOARD_SIZE - 1 || nextBoard[i + 1][j].filled) blocked++;
              if (j === 0 || nextBoard[i][j - 1].filled) blocked++;
              if (j === BOARD_SIZE - 1 || nextBoard[i][j + 1].filled) blocked++;
              if (blocked === 4) holes += 3;
              else if (blocked === 3) holes += 1;
            }
          }
        }

        let comboIntersections = 0;
        const nearThreshold = BOARD_SIZE - 2;
        for (let i = 0; i < BOARD_SIZE; i++) {
          if (rowCounts[i] >= nearThreshold) nearLines++;
          if (colCounts[i] >= nearThreshold) nearLines++;
          if (needsCombo && rowCounts[i] >= nearThreshold) {
            for (let j = 0; j < BOARD_SIZE; j++) {
              if (!nextBoard[i][j].filled && colCounts[j] >= nearThreshold) {
                comboIntersections++;
              }
            }
          }
        }

        if (needsCombo) {
          if (totalLines >= 2) {
            moveScore += 5000 + totalLines * 500;
          } else if (totalLines === 1) {
            moveScore += filledTotal > 22 ? 240 : -220;
          }
          moveScore += comboIntersections * 120;
        } else {
          moveScore += totalLines * 260;
          if (totalLines >= 2) moveScore += (totalLines - 1) * 180;
        }

        moveScore += nearLines * (needsCombo ? 45 : 16);
        moveScore -= filledTotal * (needsCombo ? 1.3 : 1.6);
        moveScore -= holes * 16;

        if (!best || moveScore > best.score) {
          best = { pieceIndex: pIdx, row: r, col: c, score: moveScore };
        }
      }
    }
  }

  return best ? { pieceIndex: best.pieceIndex, row: best.row, col: best.col } : null;
}

/**
 * Bounded lookahead solver simulation to verify that a generated level
 * is structurally valid and solvable within its move budget.
 */
export function simulateLevelPlayability(
  levelId: number,
  configOverride?: ReturnType<typeof generateCampaignLevel>
): { valid: boolean; reason?: string } {
  const config = configOverride ?? generateCampaignLevel(levelId);
  const board0 = createBoardFromPrefilled(config.prefilledCells);

  const initialCompleted = findCompletedLines(board0);
  if (initialCompleted.totalLines > 0) {
    return { valid: false, reason: 'Board starts with already-completed lines' };
  }

  if (config.prefilledCells.length > 28) {
    return { valid: false, reason: 'Excessive prefilled density for 8x8 board' };
  }

  let board = board0;
  let rngState = config.seed;
  const allowedTiers: Array<'basic' | 'standard' | 'advanced'> =
    levelId <= 10
      ? ['basic']
      : levelId <= 25
      ? ['basic', 'standard']
      : ['basic', 'standard', 'advanced'];

  let { tray, nextRngState } = generateBalancedTray(board, rngState, {
    allowedTiers,
    moveIndex: 0,
  });
  rngState = nextRngState;

  let score = 0;
  let linesCleared = 0;
  let combosAchieved = 0;
  let streak = 0;
  let movesUsed = 0;
  const maxSimMoves = config.moveLimit ?? 75;

  for (let step = 0; step < maxSimMoves; step++) {
    const needsCombo =
      config.objective.type === 'COMBO' && combosAchieved < config.objective.targetCombos;
    const move = pickSolverMove(board, tray, config.objective.type, needsCombo);
    if (!move) {
      return { valid: false, reason: `Deadlocked before completing objective at move ${movesUsed}` };
    }

    const chosen = tray[move.pieceIndex];
    const placed = placePieceOnBoard(board, chosen.shape, move.row, move.col, chosen.color);
    const { rows, cols, totalLines } = findCompletedLines(placed);
    const { nextBoard } =
      totalLines > 0 ? clearCompletedLines(placed, rows, cols) : { nextBoard: placed };

    const scoreRes = calculateMoveScore(chosen.shape.cellCount, totalLines, streak);
    score += scoreRes.totalPoints;
    linesCleared += totalLines;
    if (totalLines >= 2) combosAchieved++;
    streak = scoreRes.nextStreak;
    movesUsed++;

    tray = tray.map((p, idx) => (idx === move.pieceIndex ? { ...p, used: true } : p));
    board = nextBoard;

    if (isObjectiveCompleted(config.objective, score, linesCleared, combosAchieved)) {
      return { valid: true };
    }

    if (tray.every((p) => p.used)) {
      const nextDeal = generateBalancedTray(board, rngState, {
        allowedTiers,
        moveIndex: movesUsed,
      });
      tray = nextDeal.tray;
      rngState = nextDeal.nextRngState;
    }
  }

  return {
    valid: false,
    reason: `Objective unmet within ${maxSimMoves} moves (score=${score}, lines=${linesCleared}, combos=${combosAchieved})`,
  };
}

export function runCampaignValidation(
  maxLevelToSimulate: number = TOTAL_CAMPAIGN_LEVELS
): ValidationReport {
  const start = Date.now();
  const seenSignatures = new Set<string>();
  const issues: LevelValidationIssue[] = [];
  let duplicateConfigurationsCount = 0;
  let monotonicViolations = 0;
  let prevDifficulty = 0;

  let level1Difficulty = 10;
  let level100Difficulty = 12.4;
  let level6000Difficulty = 28;

  const limit = Math.min(TOTAL_CAMPAIGN_LEVELS, maxLevelToSimulate);

  for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
    const cfg = generateCampaignLevel(id);

    if (id === 1) level1Difficulty = cfg.difficultyScore;
    if (id === 100) level100Difficulty = cfg.difficultyScore;
    if (id === TOTAL_CAMPAIGN_LEVELS) level6000Difficulty = cfg.difficultyScore;

    if (id > 1 && cfg.difficultyScore < prevDifficulty) {
      monotonicViolations++;
      issues.push({
        levelId: id,
        reason: `Difficulty dropped from ${prevDifficulty} to ${cfg.difficultyScore}`,
      });
    }
    prevDifficulty = cfg.difficultyScore;

    if (seenSignatures.has(cfg.signature)) {
      duplicateConfigurationsCount++;
      issues.push({ levelId: id, reason: 'Duplicate level signature' });
    }
    seenSignatures.add(cfg.signature);

    if (id <= limit) {
      const sim = simulateLevelPlayability(id);
      if (!sim.valid) {
        issues.push({
          levelId: id,
          reason: sim.reason ?? 'Unsolvable configuration',
        });
      }
    }
  }

  const chapter1IncreasePercent = Number(
    (((level100Difficulty - level1Difficulty) / level1Difficulty) * 100).toFixed(2)
  );

  return {
    totalConfiguredLevels: TOTAL_CAMPAIGN_LEVELS,
    totalValidatedLevels: limit,
    invalidLevelsCount: issues.length,
    duplicateConfigurationsCount,
    level1Difficulty,
    level100Difficulty,
    level6000Difficulty,
    chapter1IncreasePercent,
    monotonicViolations,
    issues: issues.slice(0, 50),
    durationMs: Date.now() - start,
  };
}
