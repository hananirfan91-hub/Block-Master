import { BlockColorId, BlockShape, BoardGrid, PieceInstance } from '../../types/game';

export const BOARD_SIZE = 10;

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => ({
      filled: false,
      color: null,
    }))
  );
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

export function placePieceOnBoard(
  board: BoardGrid,
  shape: BlockShape,
  startRow: number,
  startCol: number,
  color: BlockColorId
): BoardGrid {
  const next = cloneBoard(board);
  const rows = shape.matrix.length;
  const cols = shape.matrix[0].length;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (shape.matrix[r][c] === 1) {
        next[startRow + r][startCol + c] = {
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
  const next = cloneBoard(board);
  const clearedSet = new Set<string>();

  for (const r of rows) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      clearedSet.add(`${r},${c}`);
      next[r][c] = { filled: false, color: null };
    }
  }

  for (const c of cols) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      clearedSet.add(`${r},${c}`);
      next[r][c] = { filled: false, color: null };
    }
  }

  return {
    nextBoard: next,
    clearedCellCount: clearedSet.size,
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
  for (const piece of tray) {
    if (piece.used) continue;
    if (getValidPlacements(board, piece.shape).length > 0) {
      return true;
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
