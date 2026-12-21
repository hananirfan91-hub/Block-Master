import {
  ActiveGameState,
  BlockColorId,
  CampaignLevelConfig,
  LevelObjective,
  ObjectiveType,
} from '../../types/game';
import { BOARD_SIZE, createBoardFromPrefilled } from '../board/boardLogic';
import { BLOCK_COLORS, generateBalancedTray } from '../pieces/blockShapes';
import { hashStringToSeed, SeededRandom } from './seededRng';
import { LEVEL_SEED_SALTS } from './verifiedSalts';

export const TOTAL_CHAPTERS = 60;
export const LEVELS_PER_CHAPTER = 100;
export const TOTAL_CAMPAIGN_LEVELS = TOTAL_CHAPTERS * LEVELS_PER_CHAPTER; // 6,000

const CHAPTER_THEMES = [
  'Cosmic Dawn',
  'Neon Valley',
  'Starlight Harbor',
  'Crystal Spire',
  'Aurora Ridge',
  'Prism Gate',
  'Nebula Forge',
  'Cobalt Peak',
  'Amber Citadel',
  'Velvet Orbit',
  'Meteor Crossing',
  'Solaris Vault',
];

export function getChapterTitle(chapter: number): string {
  const theme = CHAPTER_THEMES[(chapter - 1) % CHAPTER_THEMES.length];
  const tier = Math.floor((chapter - 1) / CHAPTER_THEMES.length) + 1;
  return tier === 1 ? theme : `${theme} ${tier}`;
}

function getChapter1LessonTag(levelInChapter: number): string {
  if (levelInChapter <= 10) return 'Basic Placements';
  if (levelInChapter <= 20) return 'Row & Column Clearing';
  if (levelInChapter <= 30) return 'Placement Strategy';
  if (levelInChapter <= 40) return 'Planning Multiple Moves';
  if (levelInChapter <= 50) return 'Intermediate Challenges';
  if (levelInChapter <= 60) return 'Strategic Challenges';
  if (levelInChapter <= 70) return 'Advanced Placement';
  if (levelInChapter <= 80) return 'Advanced Strategy';
  if (levelInChapter <= 90) return 'Expert Preparation';
  return 'Chapter Finale';
}

/**
 * Progressive, smooth difficulty curve:
 * - Level 1 = 10.00
 * - Level 100 = 12.50 (+25% relative increase, exceeding the >= 24% requirement)
 * - Level 101..6000 = smoothly climbs from 12.52 to 28.00
 */
export function calculateDifficultyScore(levelId: number): number {
  if (levelId <= 100) {
    const t = (levelId - 1) / 99;
    return Number((10 + t * 2.5).toFixed(2));
  }
  const t = (levelId - 100) / (TOTAL_CAMPAIGN_LEVELS - 100);
  return Number((12.5 + t * 15.5).toFixed(2));
}

/**
 * Generates clean, structured starter layouts that never fragment the board unfairly
 * and never start with an already-completed row or column.
 */
function generatePrefilledLayout(
  levelId: number,
  chapter: number,
  levelInChapter: number,
  objectiveType: ObjectiveType,
  rng: SeededRandom
): Array<{ r: number; c: number; color: BlockColorId }> {
  // Levels 1-5 start completely clean for onboarding
  if (chapter === 1 && levelInChapter <= 5) {
    return [];
  }

  const last = BOARD_SIZE - 1; // 7 on 8x8
  const cells: Array<{ r: number; c: number; color: BlockColorId }> = [];
  const occupied = new Set<string>();
  const rowCounts = new Array<number>(BOARD_SIZE).fill(0);
  const colCounts = new Array<number>(BOARD_SIZE).fill(0);

  const tryAdd = (r: number, c: number, color: BlockColorId) => {
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;
    const key = `${r},${c}`;
    if (occupied.has(key)) return;
    // Never fill a row or column past BOARD_SIZE - 2 (leaves at least 2 open cells per line)
    if (rowCounts[r] >= BOARD_SIZE - 2 || colCounts[c] >= BOARD_SIZE - 2) return;
    occupied.add(key);
    rowCounts[r]++;
    colCounts[c]++;
    cells.push({ r, c, color });
  };

  // Levels 6-10: almost-full row with a 3-cell gap so beginners immediately learn line clearing
  if (chapter === 1 && levelInChapter <= 10) {
    const row = 3 + (levelInChapter % 2);
    const gapStart = 2 + (levelInChapter % 3);
    const color = BLOCK_COLORS[levelInChapter % BLOCK_COLORS.length];
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c < gapStart || c >= gapStart + 3) {
        tryAdd(row, c, color);
      }
    }
    return cells;
  }

  const c1 = rng.pick(BLOCK_COLORS);
  const c2 = rng.pick(BLOCK_COLORS);
  const c3 = rng.pick(BLOCK_COLORS);

  // Combo levels get an intentional intersecting row + column setup leaving a crisp 2x2 corner pocket
  if (objectiveType === 'COMBO') {
    const targetRow = 1 + (levelId % 5); // 1..5
    const targetCol = 1 + ((levelId * 3) % 5); // 1..5
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c !== targetCol && c !== targetCol + 1) {
        tryAdd(targetRow, c, c1);
      }
    }
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (r !== targetRow && r !== targetRow + 1) {
        tryAdd(r, targetCol, c2);
      }
    }
    return cells;
  }

  const patternType = (levelId + chapter) % 6;
  const variant = rng.int(0, 3);

  if (patternType === 0) {
    // Clean twin corner anchors (leaves wide central 4x4+ play area on 8x8)
    const arm = chapter <= 12 ? 2 : 3;
    for (let i = 0; i < arm; i++) {
      tryAdd(0, i, c1);
      tryAdd(i, 0, c1);
      tryAdd(last, last - i, c2);
      tryAdd(last - i, last, c2);
    }
    if (variant > 0 && arm === 2) {
      tryAdd(0, last - variant, c3);
      tryAdd(last, variant, c3);
    }
  } else if (patternType === 1) {
    // Compact central cluster (leaves all 4 quadrants open for 3x3 & 2x3 pieces)
    const cr = 3 + (variant % 2);
    const cc = 3 + ((variant >> 1) % 2);
    tryAdd(cr, cc, c1);
    tryAdd(cr - 1, cc, c2);
    tryAdd(cr + 1, cc, c2);
    tryAdd(cr, cc - 1, c3);
    if (chapter >= 5) {
      tryAdd(cr, cc + 1, c3);
    }
  } else if (patternType === 2) {
    // Twin horizontal guide rows with 3-cell aligned gaps on 8x8
    const r1 = 1 + (variant % 2);
    const r2 = last - 1 - (variant % 2);
    const gapStart = 2 + (levelId % 3); // 2..4 -> gap ends at 5..7
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c < gapStart || c >= gapStart + 3) {
        tryAdd(r1, c, c1);
      }
      if (chapter >= 3 && (c < Math.max(0, gapStart - 1) || c >= gapStart + 3)) {
        tryAdd(r2, c, c2);
      }
    }
  } else if (patternType === 3) {
    // Twin vertical guide columns with 3-cell open corridor on 8x8
    const col1 = 1 + (variant % 2);
    const col2 = last - 1 - (variant % 2);
    const gapStart = 2 + (levelId % 3);
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (r < gapStart || r >= gapStart + 3) {
        tryAdd(r, col1, c1);
      }
      if (chapter >= 4 && (r < gapStart || r >= gapStart + 4)) {
        tryAdd(r, col2, c2);
      }
    }
  } else if (patternType === 4) {
    // Border frame brackets (top-right and bottom-left) scaled cleanly to 8x8
    const len = Math.min(3, 2 + Math.floor(chapter / 25));
    for (let i = 0; i < len; i++) {
      tryAdd(0, last - i, c1);
      tryAdd(i, last, c1);
      tryAdd(last, i, c2);
      tryAdd(last - i, 0, c2);
    }
  } else {
    // Compact 2x2 anchor blocks placed symmetrically near opposite corners
    const offset = variant % 2; // 0 or 1 so central 4x4 stays clear
    for (let dr = 0; dr < 2; dr++) {
      for (let dc = 0; dc < 2; dc++) {
        tryAdd(offset + dr, offset + dc, c1);
        tryAdd(last - offset - dr, last - offset - dc, c2);
      }
    }
  }

  return cells;
}

function buildObjective(
  levelId: number,
  chapter: number,
  levelInChapter: number,
  difficultyScore: number
): { objective: LevelObjective; moveLimit: number | null } {
  // Levels 1-10: Basic gameplay and simple placements
  if (chapter === 1 && levelInChapter <= 10) {
    const targetScore = 100 + levelInChapter * 40;
    return {
      objective: {
        type: 'SCORE',
        targetScore,
        targetLines: 0,
        targetCombos: 0,
        description: `Score ${targetScore.toLocaleString()} points`,
      },
      moveLimit: null,
    };
  }

  // Levels 11-20: Basic row and column clearing
  if (chapter === 1 && levelInChapter <= 20) {
    const targetLines = 2 + Math.floor((levelInChapter - 11) / 4);
    return {
      objective: {
        type: 'LINES',
        targetScore: 0,
        targetLines,
        targetCombos: 0,
        description: `Clear ${targetLines} line${targetLines > 1 ? 's' : ''}`,
      },
      moveLimit: null,
    };
  }

  const scale = (difficultyScore - 10) / 18; // 0.0 .. 1.0 across 6000 levels
  const modeRoll = (levelId + chapter * 3) % 4;

  let type: ObjectiveType = 'SCORE';
  if (chapter === 1 && levelInChapter <= 30) {
    type = levelInChapter % 2 === 0 ? 'LINES' : 'SCORE';
  } else if (chapter === 1 && levelInChapter <= 40) {
    type = levelInChapter % 4 === 0 ? 'COMBO' : levelInChapter % 2 === 0 ? 'LINES' : 'SCORE';
  } else {
    if (modeRoll === 0) type = 'SCORE';
    else if (modeRoll === 1) type = 'LINES';
    else if (modeRoll === 2) type = 'COMBO';
    else type = 'SCORE';
  }

  const isFinale = levelInChapter >= 91;
  const finaleBoost = isFinale ? 1.1 : 1;

  if (type === 'LINES') {
    const rawLines = Math.round((2 + scale * 8) * finaleBoost);
    const targetLines = Math.max(2, Math.min(12, rawLines));
    const hasMoveLimit = chapter >= 2 || levelInChapter >= 45;
    const moveLimit = hasMoveLimit ? Math.max(28, targetLines * 6 + 14) : null;
    return {
      objective: {
        type: 'LINES',
        targetScore: 0,
        targetLines,
        targetCombos: 0,
        description: `Clear ${targetLines} lines`,
      },
      moveLimit,
    };
  }

  if (type === 'COMBO') {
    const targetCombos = 1;
    const targetLines = Math.max(2, Math.min(8, Math.round(2 + scale * 5)));
    return {
      objective: {
        type: 'COMBO',
        targetScore: 0,
        targetLines,
        targetCombos,
        description: `Clear ${targetLines} lines & land a 2+ line combo`,
      },
      moveLimit: null,
    };
  }

  // SCORE objective
  const rawScore = Math.round(((400 + scale * 1450) * finaleBoost) / 25) * 25;
  const targetScore = Math.max(300, Math.min(2200, rawScore));
  const hasMoveLimit = chapter >= 2 || levelInChapter >= 35;
  const moveLimit = hasMoveLimit
    ? Math.max(26, Math.ceil(targetScore / 42) + 14)
    : null;

  return {
    objective: {
      type: 'SCORE',
      targetScore,
      targetLines: 0,
      targetCombos: 0,
      description: `Reach ${targetScore.toLocaleString()} points`,
    },
    moveLimit,
  };
}

/**
 * Generates a single campaign level (1..6000) deterministically on demand.
 */
export function generateCampaignLevel(levelId: number): CampaignLevelConfig {
  const clampedId = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(levelId)));
  const chapter = Math.floor((clampedId - 1) / LEVELS_PER_CHAPTER) + 1;
  const levelInChapter = ((clampedId - 1) % LEVELS_PER_CHAPTER) + 1;

  const salt = LEVEL_SEED_SALTS[clampedId] ?? 0;
  const baseSeed = hashStringToSeed(`BLOCK_MASTER_LVL_${clampedId}_CH_${chapter}`);
  const seed =
    salt === 0
      ? baseSeed
      : hashStringToSeed(`BLOCK_MASTER_LVL_${clampedId}_CH_${chapter}_S_${salt}`);
  const rng = new SeededRandom(baseSeed);
  const difficultyScore = calculateDifficultyScore(clampedId);
  const { objective, moveLimit } = buildObjective(
    clampedId,
    chapter,
    levelInChapter,
    difficultyScore
  );
  const prefilledCells = generatePrefilledLayout(
    clampedId,
    chapter,
    levelInChapter,
    objective.type,
    rng
  );

  const lessonTag =
    chapter === 1
      ? getChapter1LessonTag(levelInChapter)
      : levelInChapter === 100
      ? 'Chapter Finale'
      : getChapterTitle(chapter);

  const rewardCoins =
    20 +
    Math.min(80, Math.floor(difficultyScore * 2.2)) +
    (levelInChapter === 100 ? 60 : 0);
  const rewardXp = 40 + Math.min(180, Math.floor(difficultyScore * 4.5));

  const cellSig = prefilledCells.map((c) => `${c.r}:${c.c}`).join(',');
  const signature = `${objective.type}|${objective.targetScore}|${objective.targetLines}|${objective.targetCombos}|${moveLimit ?? 'inf'}|${cellSig}|${seed}`;

  return {
    levelId: clampedId,
    chapter,
    levelInChapter,
    title: `Level ${clampedId}`,
    lessonTag,
    difficultyScore,
    objective,
    moveLimit,
    prefilledCells,
    rewardCoins,
    rewardXp,
    seed,
    signature,
  };
}

export function isObjectiveCompleted(
  objective: LevelObjective,
  score: number,
  linesCleared: number,
  combosAchieved: number
): boolean {
  if (objective.type === 'SCORE') {
    return score >= objective.targetScore;
  }
  if (objective.type === 'LINES') {
    return linesCleared >= objective.targetLines;
  }
  if (objective.type === 'COMBO') {
    return linesCleared >= objective.targetLines && combosAchieved >= objective.targetCombos;
  }
  return score >= objective.targetScore && linesCleared >= objective.targetLines;
}

export function calculateLevelStars(
  level: CampaignLevelConfig,
  score: number,
  movesUsed: number
): number {
  if (level.moveLimit !== null) {
    const remaining = level.moveLimit - movesUsed;
    if (remaining >= Math.ceil(level.moveLimit * 0.3)) return 3;
    if (remaining >= Math.ceil(level.moveLimit * 0.12)) return 2;
    return 1;
  }
  const baseTarget =
    level.objective.targetScore > 0 ? level.objective.targetScore : 400;
  if (score >= baseTarget * 1.45) return 3;
  if (score >= baseTarget * 1.15) return 2;
  return 1;
}

export function createInitialCampaignSession(levelId: number): ActiveGameState {
  const config = generateCampaignLevel(levelId);
  const board = createBoardFromPrefilled(config.prefilledCells);
  const allowedTiers: Array<'basic' | 'standard' | 'advanced'> =
    levelId <= 10
      ? ['basic']
      : levelId <= 25
      ? ['basic', 'standard']
      : ['basic', 'standard', 'advanced'];

  const { tray, nextRngState } = generateBalancedTray(board, config.seed, {
    allowedTiers,
    moveIndex: 0,
  });

  return {
    mode: 'campaign',
    levelId: config.levelId,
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
