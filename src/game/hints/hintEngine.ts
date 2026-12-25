import { BoardGrid, HintRecommendation, PieceInstance } from '../../types/game';
import {
  BOARD_SIZE,
  canAnyPieceFit,
  clearCompletedLines,
  findCompletedLines,
  getValidPlacements,
  placePieceOnBoard,
} from '../board/boardLogic';

/**
 * Evaluates board health after a placement:
 * - Rewards near-complete lines (7, 8, 9 cells filled)
 * - Penalizes isolated single-cell holes surrounded by filled cells
 * - Rewards clean contiguous empty space (3x3 pockets remain open)
 */
function evaluateBoardHeuristic(board: BoardGrid): number {
  let score = 0;

  // Row and column line-readiness
  for (let i = 0; i < BOARD_SIZE; i++) {
    let rowCount = 0;
    let colCount = 0;
    for (let j = 0; j < BOARD_SIZE; j++) {
      if (board[i][j].filled) rowCount++;
      if (board[j][i].filled) colCount++;
    }
    if (rowCount >= BOARD_SIZE - 3) score += rowCount * 3;
    if (colCount >= BOARD_SIZE - 3) score += colCount * 3;
  }

  // Penalize trapped isolated 1x1 empty cells
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!board[r][c].filled) {
        let blockedNeighbors = 0;
        if (r === 0 || board[r - 1][c].filled) blockedNeighbors++;
        if (r === BOARD_SIZE - 1 || board[r + 1][c].filled) blockedNeighbors++;
        if (c === 0 || board[r][c - 1].filled) blockedNeighbors++;
        if (c === BOARD_SIZE - 1 || board[r][c + 1].filled) blockedNeighbors++;
        if (blockedNeighbors === 4) score -= 18;
        else if (blockedNeighbors === 3) score -= 5;
      }
    }
  }

  // Reward open 3x3 pockets so large blocks keep fitting
  let open3x3 = 0;
  for (let r = 0; r <= BOARD_SIZE - 3; r++) {
    for (let c = 0; c <= BOARD_SIZE - 3; c++) {
      let clear = true;
      for (let dr = 0; dr < 3 && clear; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          if (board[r + dr][c + dc].filled) {
            clear = false;
            break;
          }
        }
      }
      if (clear) open3x3++;
    }
  }
  score += Math.min(open3x3, 12) * 2.5;

  return score;
}

/**
 * Analytical Hint Engine:
 * Searches all legal placements across all unused pieces in the tray,
 * factoring in line clears, combo synergy, surviving remaining pieces in tray,
 * and future board openness. Never uses random positions.
 */
export function computeBestHint(
  board: BoardGrid,
  tray: PieceInstance[]
): HintRecommendation | null {
  let best: HintRecommendation | null = null;

  for (let pieceIndex = 0; pieceIndex < tray.length; pieceIndex++) {
    const piece = tray[pieceIndex];
    if (piece.used) continue;

    const remainingTray = tray.filter((p, idx) => idx !== pieceIndex && !p.used);
    const hasRemainingTray = remainingTray.length > 0;
    const placements = getValidPlacements(board, piece.shape);
    for (const { row, col } of placements) {
      const placed = placePieceOnBoard(board, piece.shape, row, col, piece.color);
      const { rows, cols, totalLines } = findCompletedLines(placed);
      const { nextBoard } =
        totalLines > 0
          ? clearCompletedLines(placed, rows, cols)
          : { nextBoard: placed };

      // Check whether remaining unused pieces in tray can still fit after this move
      const keepsTrayAlive =
        !hasRemainingTray || canAnyPieceFit(nextBoard, remainingTray);

      let moveScore = 0;
      moveScore += totalLines * 220;
      if (totalLines >= 2) moveScore += (totalLines - 1) * 160;
      moveScore += piece.shape.cellCount * 4;
      moveScore += keepsTrayAlive ? 140 : -350;
      moveScore += evaluateBoardHeuristic(nextBoard);

      // Slight preference for packing adjacent to edges/existing blocks when not clearing
      if (row === 0 || row + piece.shape.matrix.length === BOARD_SIZE) moveScore += 3;
      if (col === 0 || col + piece.shape.matrix[0].length === BOARD_SIZE) moveScore += 3;

      if (!best || moveScore > best.score) {
        let reason = 'Best open fit to preserve board space';
        if (totalLines >= 2) {
          reason = `Clears ${totalLines} lines at once for a combo!`;
        } else if (totalLines === 1) {
          reason = 'Clears a full line for bonus points';
        } else if (!keepsTrayAlive) {
          reason = 'Only remaining valid placement available';
        }

        best = {
          pieceIndex,
          row,
          col,
          score: moveScore,
          expectedLinesCleared: totalLines,
          reason,
        };
      }
    }
  }

  return best;
}
