import { BlockColorId, BlockShape, BoardGrid, PieceInstance } from '../../types/game';
import { BOARD_SIZE, canPlacePiece } from '../board/boardLogic';

export const BLOCK_COLORS: BlockColorId[] = [
  'cyan',
  'blue',
  'purple',
  'pink',
  'red',
  'amber',
  'green',
];

function countCells(matrix: number[][]): number {
  let count = 0;
  for (const row of matrix) {
    for (const v of row) {
      if (v === 1) count++;
    }
  }
  return count;
}

function def(
  id: string,
  name: string,
  matrix: number[][],
  weight: number,
  tier: BlockShape['tier']
): BlockShape {
  return {
    id,
    name,
    matrix,
    weight,
    tier,
    cellCount: countCells(matrix),
  };
}

export const BLOCK_SHAPES: BlockShape[] = [
  // Single cell
  def('dot_1', 'Dot', [[1]], 8, 'basic'),

  // Two-cell horizontal & vertical
  def('line_2_h', 'Domino H', [[1, 1]], 10, 'basic'),
  def('line_2_v', 'Domino V', [[1], [1]], 10, 'basic'),

  // Three-cell horizontal & vertical
  def('line_3_h', 'Bar 3 H', [[1, 1, 1]], 11, 'basic'),
  def('line_3_v', 'Bar 3 V', [[1], [1], [1]], 11, 'basic'),

  // Four-cell horizontal & vertical
  def('line_4_h', 'Bar 4 H', [[1, 1, 1, 1]], 7, 'standard'),
  def('line_4_v', 'Bar 4 V', [[1], [1], [1], [1]], 7, 'standard'),

  // Five-cell horizontal & vertical
  def('line_5_h', 'Bar 5 H', [[1, 1, 1, 1, 1]], 3, 'advanced'),
  def('line_5_v', 'Bar 5 V', [[1], [1], [1], [1], [1]], 3, 'advanced'),

  // Squares
  def('sq_2', 'Square 2x2', [
    [1, 1],
    [1, 1],
  ], 13, 'basic'),
  def('sq_3', 'Big Square 3x3', [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ], 4, 'advanced'),

  // Small corners (3-cell L)
  def('corner_3_tl', 'Corner TL', [
    [1, 1],
    [1, 0],
  ], 9, 'basic'),
  def('corner_3_tr', 'Corner TR', [
    [1, 1],
    [0, 1],
  ], 9, 'basic'),
  def('corner_3_bl', 'Corner BL', [
    [1, 0],
    [1, 1],
  ], 9, 'basic'),
  def('corner_3_br', 'Corner BR', [
    [0, 1],
    [1, 1],
  ], 9, 'basic'),

  // 4-cell L shapes
  def('l4_1', 'L-Shape 1', [
    [1, 0],
    [1, 0],
    [1, 1],
  ], 6, 'standard'),
  def('l4_2', 'L-Shape 2', [
    [1, 1, 1],
    [1, 0, 0],
  ], 6, 'standard'),
  def('l4_3', 'L-Shape 3', [
    [1, 1],
    [0, 1],
    [0, 1],
  ], 6, 'standard'),
  def('l4_4', 'L-Shape 4', [
    [0, 0, 1],
    [1, 1, 1],
  ], 6, 'standard'),

  // 4-cell Reverse L (J) shapes
  def('j4_1', 'Reverse L 1', [
    [0, 1],
    [0, 1],
    [1, 1],
  ], 6, 'standard'),
  def('j4_2', 'Reverse L 2', [
    [1, 0, 0],
    [1, 1, 1],
  ], 6, 'standard'),
  def('j4_3', 'Reverse L 3', [
    [1, 1],
    [1, 0],
    [1, 0],
  ], 6, 'standard'),
  def('j4_4', 'Reverse L 4', [
    [1, 1, 1],
    [0, 0, 1],
  ], 6, 'standard'),

  // Large 3x3 L corners (5-cell)
  def('big_l_1', 'Big Corner 1', [
    [1, 0, 0],
    [1, 0, 0],
    [1, 1, 1],
  ], 3, 'advanced'),
  def('big_l_2', 'Big Corner 2', [
    [0, 0, 1],
    [0, 0, 1],
    [1, 1, 1],
  ], 3, 'advanced'),
  def('big_l_3', 'Big Corner 3', [
    [1, 1, 1],
    [1, 0, 0],
    [1, 0, 0],
  ], 3, 'advanced'),
  def('big_l_4', 'Big Corner 4', [
    [1, 1, 1],
    [0, 0, 1],
    [0, 0, 1],
  ], 3, 'advanced'),

  // T shapes
  def('t_up', 'T-Up', [
    [0, 1, 0],
    [1, 1, 1],
  ], 6, 'standard'),
  def('t_down', 'T-Down', [
    [1, 1, 1],
    [0, 1, 0],
  ], 6, 'standard'),
  def('t_left', 'T-Left', [
    [0, 1],
    [1, 1],
    [0, 1],
  ], 6, 'standard'),
  def('t_right', 'T-Right', [
    [1, 0],
    [1, 1],
    [1, 0],
  ], 6, 'standard'),

  // Z & Reverse Z (S) shapes
  def('z_h', 'Z-Shape H', [
    [1, 1, 0],
    [0, 1, 1],
  ], 5, 'standard'),
  def('z_v', 'Z-Shape V', [
    [0, 1],
    [1, 1],
    [1, 0],
  ], 5, 'standard'),
  def('s_h', 'Reverse Z H', [
    [0, 1, 1],
    [1, 1, 0],
  ], 5, 'standard'),
  def('s_v', 'Reverse Z V', [
    [1, 0],
    [1, 1],
    [0, 1],
  ], 5, 'standard'),

  // Medium geometric 2x3 / 3x2 rectangles (balanced standard shapes)
  def('rect_2x3', 'Block 2x3', [
    [1, 1, 1],
    [1, 1, 1],
  ], 6, 'standard'),
  def('rect_3x2', 'Block 3x2', [
    [1, 1],
    [1, 1],
    [1, 1],
  ], 6, 'standard'),

  // Larger 2x4 / 4x2 rectangles (advanced tier)
  def('rect_2x4', 'Block 2x4', [
    [1, 1, 1, 1],
    [1, 1, 1, 1],
  ], 2, 'advanced'),
  def('rect_4x2', 'Block 4x2', [
    [1, 1],
    [1, 1],
    [1, 1],
    [1, 1],
  ], 2, 'advanced'),
];

/**
 * Deterministic PRNG step (mulberry32-style) returning [nextFloat, nextState]
 */
export function nextRand(state: number): [number, number] {
  let s = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const val = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [val, s];
}

function shapeFitsAnywhere(board: BoardGrid, shape: BlockShape): boolean {
  const maxR = BOARD_SIZE - shape.matrix.length;
  const maxC = BOARD_SIZE - shape.matrix[0].length;
  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (canPlacePiece(board, shape, r, c)) return true;
    }
  }
  return false;
}

/**
 * Balanced piece generator:
 * - Respects difficulty/tutorial tier when specified
 * - Ensures at least one piece in a newly dealt 3-piece tray can fit on the board
 *   whenever ANY non-trivial piece fits, preventing unfair early-game bricking.
 */
export function generateBalancedTray(
  board: BoardGrid,
  rngState: number,
  options?: {
    allowedTiers?: Array<BlockShape['tier']>;
    moveIndex?: number;
  }
): { tray: PieceInstance[]; nextRngState: number } {
  let state = rngState;
  const allowed = options?.allowedTiers ?? ['basic', 'standard', 'advanced'];
  const pool = BLOCK_SHAPES.filter((s) => allowed.includes(s.tier));
  const totalWeight = pool.reduce((sum, s) => sum + s.weight, 0);

  const pickWeightedShape = (restrictPool?: BlockShape[]): BlockShape => {
    const activePool = restrictPool && restrictPool.length > 0 ? restrictPool : pool;
    const activeWeight = activePool.reduce((sum, s) => sum + s.weight, 0);
    const [r, ns] = nextRand(state);
    state = ns;
    let target = r * activeWeight;
    for (const s of activePool) {
      target -= s.weight;
      if (target <= 0) return s;
    }
    return activePool[activePool.length - 1];
  };

  const pickColor = (): BlockColorId => {
    const [r, ns] = nextRand(state);
    state = ns;
    return BLOCK_COLORS[Math.floor(r * BLOCK_COLORS.length) % BLOCK_COLORS.length];
  };

  // Count board occupancy so crowded 8x8 boards receive fairer medium/small pieces
  let filledCells = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].filled) filledCells++;
    }
  }

  const nonAdvancedPool = pool.filter((s) => s.tier !== 'advanced');
  const compactPool = pool.filter((s) => s.cellCount <= 4);
  const firstPool =
    filledCells >= 34 && compactPool.length > 0
      ? compactPool
      : filledCells >= 24 && nonAdvancedPool.length > 0
      ? nonAdvancedPool
      : pool;

  const shapes: BlockShape[] = [];
  let advancedCount = 0;
  for (let i = 0; i < 3; i++) {
    let candidatePool =
      advancedCount >= 1 && nonAdvancedPool.length > 0 ? nonAdvancedPool : firstPool;
    // Encourage variety across the 3-piece tray
    const distinctPool = candidatePool.filter(
      (s) => !shapes.some((existing) => existing.id === s.id)
    );
    if (distinctPool.length > 0) candidatePool = distinctPool;
    const picked = pickWeightedShape(candidatePool);
    if (picked.tier === 'advanced') advancedCount++;
    shapes.push(picked);
  }

  // Fair play safeguard on 8x8 (64 cells):
  // On open boards (< 28 filled cells), replace any unplaceable piece with a fitting one;
  // on fuller boards, ensure at least 1 piece fits (preferring manageable pieces when crowded).
  const fittingPool = pool.filter((s) => shapeFitsAnywhere(board, s));
  if (fittingPool.length > 0) {
    if (filledCells < 28) {
      for (let i = 0; i < shapes.length; i++) {
        if (!shapeFitsAnywhere(board, shapes[i])) {
          const [r, ns] = nextRand(state);
          state = ns;
          const distinctFit = fittingPool.filter(
            (s) => !shapes.some((existing, j) => j !== i && existing.id === s.id)
          );
          const source = distinctFit.length > 0 ? distinctFit : fittingPool;
          shapes[i] = source[Math.floor(r * source.length) % source.length];
        }
      }
    } else if (!shapes.some((s) => shapeFitsAnywhere(board, s))) {
      const [r, ns] = nextRand(state);
      state = ns;
      const manageable = fittingPool.filter((s) => s.cellCount >= 2 && s.cellCount <= 4);
      const source = manageable.length > 0 ? manageable : fittingPool;
      shapes[0] = source[Math.floor(r * source.length) % source.length];
    }
  }

  const movePrefix = options?.moveIndex ?? Math.floor(Math.abs(state) % 100000);
  const tray: PieceInstance[] = shapes.map((shape, idx) => ({
    uid: `p_${movePrefix}_${idx}_${shape.id}_${Math.abs(state + idx * 97)}`,
    shape,
    color: pickColor(),
    used: false,
  }));

  return { tray, nextRngState: state };
}
