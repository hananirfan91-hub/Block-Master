import { BlockColorId, BlockShape, BoardGrid, PieceInstance } from '../../types/game';

export const BOARD_SIZE = 8;

const EMPTY_CELL: { filled: boolean; color: BlockColorId | null } = Object.freeze({
  filled: false,
  color: null,
});

const EMPTY_ROW = Object.freeze(
  Array.from({ length: BOARD_SIZE }, () => EMPTY_CELL)
) as Array<{ filled: boolean; color: BlockColorId | null }>;

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, () => EMPTY_ROW.slice());
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) =>
    row.map((cell) => ({
      filled: cell.filled,
      color: cell.color,
    }))
  );
}

export function createBoardFromPrefilled(
  prefilled: Array<{ r: number; c: number; color: BlockColorId }>
): BoardGrid {
  const board = createEmptyBoard();
  for (const cell of prefilled) {
    if (cell.r >= 0 && cell.r < BOARD_SIZE && cell.c >= 0 && cell.c < BOARD_SIZE) {
      board[cell.r][cell.c] = { filled: true, color: cell.color };
    }
  }
  return board;
}

export function canPlacePiece(
  board: BoardGrid,
  shape: BlockShape,
  startRow: number,
  startCol: number
): boolean {
  const rows = shape.matrix.length;
  const cols = shape.matrix[0].length;

  if (
    startRow < 0 ||
    startCol < 0 ||
    startRow + rows > BOARD_SIZE ||
    startCol + cols > BOARD_SIZE
  ) {
    return false;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (shape.matrix[r][c] === 1 && board[startRow + r][startCol + c].filled) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Smart grid snapping:
 * 1. Returns the rounded target cell if valid.
 * 2. Otherwise checks immediate neighbors (radius 1) ordered by Euclidean distance
 *    to (rawRow, rawCol) so dragging snaps naturally to the nearest valid slot.
 * 3. Falls back to the rounded cell marked invalid so the red preview renders.
 */
export function findNearestSnapCell(
  board: BoardGrid,
  shape: BlockShape,
  rawRow: number,
  rawCol: number
): { row: number; col: number; isValid: boolean } | null {
  const baseRow = Math.round(rawRow);
  const baseCol = Math.round(rawCol);
  const pRows = shape.matrix.length;
  const pCols = shape.matrix[0].length;

  // Allow snapping smoothly when pointer is over or slightly bordering the 8x8 grid
  if (
    baseRow < -2 ||
    baseCol < -2 ||
    baseRow > BOARD_SIZE - pRows + 2 ||
    baseCol > BOARD_SIZE - pCols + 2
  ) {
    return null;
  }

  if (canPlacePiece(board, shape, baseRow, baseCol)) {
    return { row: baseRow, col: baseCol, isValid: true };
  }

  let bestRow = -1;
  let bestCol = -1;
  let bestDistSq = Infinity;

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const rr = baseRow + dr;
      const cc = baseCol + dc;
      if (!canPlacePiece(board, shape, rr, cc)) continue;
      const dy = rr - rawRow;
      const dx = cc - rawCol;
      const distSq = dx * dx + dy * dy;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestRow = rr;
        bestCol = cc;
      }
    }
  }

  if (bestRow !== -1) {
    // Only magnet-snap if the nearest valid cell is within ~1.05 cells of pointer target
    if (bestDistSq <= 1.25) {
      return { row: bestRow, col: bestCol, isValid: true };
    }
  }

  // Clamp invalid preview slightly so players always see clear red feedback near edges
  const clampedRow = Math.max(0, Math.min(BOARD_SIZE - pRows, baseRow));
  const clampedCol = Math.max(0, Math.min(BOARD_SIZE - pCols, baseCol));
  return { row: clampedRow, col: clampedCol, isValid: false };
}

export function placePieceOnBoard(
  board: BoardGrid,
  shape: BlockShape,
  startRow: number,
  startCol: number,
  color: BlockColorId
): BoardGrid {
  const next = board.slice();
  const matrix = shape.matrix;
  const rows = matrix.length;
  const cols = matrix[0].length;

  // Strip stale justPlaced flags only on rows that actually contain one (typically 1-2 rows)
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row = board[r];
    let hasJustPlaced = false;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (row[c].justPlaced) {
        hasJustPlaced = true;
        break;
      }
    }
    if (hasJustPlaced) {
      next[r] = row.map((cell) =>
        cell.justPlaced ? { filled: cell.filled, color: cell.color } : cell
      );
    }
  }

  for (let r = 0; r < rows; r++) {
    const srcRow = matrix[r];
    let nextRow: BoardGrid[number] | null = null;
    const baseRow = next[startRow + r];
    for (let c = 0; c < cols; c++) {
      if (srcRow[c] === 1) {
        if (!nextRow) {
          nextRow = baseRow === board[startRow + r] ? baseRow.slice() : baseRow;
          next[startRow + r] = nextRow;
        }
        nextRow[startCol + c] = {
          filled: true,
          color,
          justPlaced: true,
        };
      }
    }
  }
  return next;
}

export function findCompletedLines(board: BoardGrid): {
  rows: number[];
  cols: number[];
  totalLines: number;
} {
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let full = true;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!board[r][c].filled) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (!board[r][c].filled) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return {
    rows,
    cols,
    totalLines: rows.length + cols.length,
  };
}

export function findCompletedLinesWithPiece(
  board: BoardGrid,
  shape: BlockShape,
  startRow: number,
  startCol: number
): {
  rows: number[];
  cols: number[];
} {
  const matrix = shape.matrix;
  const pRows = matrix.length;
  const pCols = matrix[0].length;
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let full = true;
    const dr = r - startRow;
    const inPieceRow = dr >= 0 && dr < pRows;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].filled) continue;
      if (inPieceRow) {
        const dc = c - startCol;
        if (dc >= 0 && dc < pCols && matrix[dr][dc] === 1) {
          continue;
        }
      }
      full = false;
      break;
    }
    if (full) rows.push(r);
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    const dc = c - startCol;
    const inPieceCol = dc >= 0 && dc < pCols;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[r][c].filled) continue;
      if (inPieceCol) {
        const dr = r - startRow;
        if (dr >= 0 && dr < pRows && matrix[dr][dc] === 1) {
          continue;
        }
      }
      full = false;
      break;
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function clearCompletedLines(
  board: BoardGrid,
  rows: number[],
  cols: number[]
): { nextBoard: BoardGrid; clearedCellCount: number } {
  const next = board.slice();
  const clearedMask = new Uint8Array(BOARD_SIZE * BOARD_SIZE);
  let clearedCellCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowOffset = r * BOARD_SIZE;
    for (let c = 0; c < BOARD_SIZE; c++) {
      const idx = rowOffset + c;
      if (clearedMask[idx] === 0) {
        clearedMask[idx] = 1;
        clearedCellCount++;
      }
    }
    next[r] = EMPTY_ROW.slice();
  }

  if (cols.length > 0) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (rows.length > 0 && rows.indexOf(r) !== -1) continue;
      let nextRow: BoardGrid[number] | null = null;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        const idx = r * BOARD_SIZE + c;
        if (clearedMask[idx] === 0) {
          clearedMask[idx] = 1;
          clearedCellCount++;
        }
        if (!nextRow) {
          nextRow = next[r].slice();
          next[r] = nextRow;
        }
        nextRow[c] = EMPTY_CELL;
      }
    }
  }

  return {
    nextBoard: next,
    clearedCellCount,
  };
}

export function getValidPlacements(
  board: BoardGrid,
  shape: BlockShape
): Array<{ row: number; col: number }> {
  const placements: Array<{ row: number; col: number }> = [];
  const rows = shape.matrix.length;
  const cols = shape.matrix[0].length;

  for (let r = 0; r <= BOARD_SIZE - rows; r++) {
    for (let c = 0; c <= BOARD_SIZE - cols; c++) {
      if (canPlacePiece(board, shape, r, c)) {
        placements.push({ row: r, col: c });
      }
    }
  }
  return placements;
}

export function canAnyPieceFit(board: BoardGrid, tray: PieceInstance[]): boolean {
  for (let i = 0; i < tray.length; i++) {
    const piece = tray[i];
    if (piece.used) continue;
    const shape = piece.shape;
    const maxR = BOARD_SIZE - shape.matrix.length;
    const maxC = BOARD_SIZE - shape.matrix[0].length;
    for (let r = 0; r <= maxR; r++) {
      for (let c = 0; c <= maxC; c++) {
        if (canPlacePiece(board, shape, r, c)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function countFilledCells(board: BoardGrid): number {
  let count = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].filled) count++;
    }
  }
  return count;
}
