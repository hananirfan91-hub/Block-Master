import React, { useCallback, useMemo } from 'react';
import {
  BlockColorId,
  BlockShape,
  BoardGrid,
  HintRecommendation,
} from '../../types/game';
import { BOARD_SIZE } from '../../game/board/boardLogic';
import { getBackgroundTheme, getBlockPalette } from '../../game/themes/themesCatalog';

export interface DragPreviewState {
  shape: BlockShape;
  color: BlockColorId;
  row: number;
  col: number;
  isValid: boolean;
  wouldClearRows: number[];
  wouldClearCols: number[];
}

export interface ScorePopup {
  id: number;
  text: string;
  subtext?: string;
  praise?: string;
  comboLevel?: number;
  highCombo?: boolean;
  anchorXPct?: number;
  anchorYPct?: number;
}

export interface ClearingEffectState {
  id: number;
  rows: number[];
  cols: number[];
  cellColors: Record<number, BlockColorId>;
}

export interface SmashBurstState {
  id: number;
  rows: number[];
  cols: number[];
  streak?: number;
}

export interface PlacementBurstState {
  id: number;
  cells: Array<{ r: number; c: number }>;
  color: BlockColorId;
}

interface GameBoardProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  board: BoardGrid;
  blockThemeId: string;
  bgThemeId: string;
  dragPreview: DragPreviewState | null;
  clearingEffect: ClearingEffectState | null;
  smashBurst: SmashBurstState | null;
  placementBurst: PlacementBurstState | null;
  activeHint: HintRecommendation | null;
  hintShape: BlockShape | null;
  hintColor: BlockColorId | null;
  scorePopup: ScorePopup | null;
  onBoardCellClick?: (row: number, col: number) => void;
}

interface BoardCellProps {
  row: number;
  col: number;
  filled: boolean;
  color: BlockColorId | null;
  justPlaced: boolean;
  clearingId: number;
  clearingColor: BlockColorId | null;
  clearingDelayMs: number;
  isWillClear: boolean;
  isPreview: boolean;
  previewValid: boolean;
  previewColor: BlockColorId | null;
  isHint: boolean;
  hintColor: BlockColorId | null;
  emptyCellBg: string;
  fillBg: string | null;
  smashBg: string | null;
  palette: ReturnType<typeof getBlockPalette>;
}

const BoardCell: React.FC<BoardCellProps> = React.memo(({
  row,
  col,
  filled,
  color,
  justPlaced,
  clearingId,
  clearingColor,
  clearingDelayMs,
  isWillClear,
  isPreview,
  previewValid,
  previewColor,
  isHint,
  hintColor,
  emptyCellBg,
  fillBg,
  smashBg,
  palette,
}) => {
  let bgStyle: string = emptyCellBg;
  let extraClass = '';

  if (filled && color && fillBg) {
    bgStyle = fillBg;
    extraClass = 'bm-block-bevel';
    if (justPlaced) extraClass += ' animate-place-pop';
    if (isWillClear) extraClass += ' ring-2 ring-amber-200 opacity-95';
  } else if (isPreview && previewColor) {
    if (previewValid) {
      const tone = palette[previewColor];
      bgStyle = `${tone.main}aa`;
      extraClass = 'ring-2 ring-emerald-300/95';
    } else {
      bgStyle = 'rgba(239, 68, 68, 0.42)';
      extraClass = 'ring-2 ring-red-400/95';
    }
  } else if (isHint && hintColor) {
    const tone = palette[hintColor];
    bgStyle = `${tone.main}66`;
    extraClass = 'ring-2 ring-amber-300 animate-hint-pulse';
  } else {
    extraClass = 'bm-empty-cell';
  }

  return (
    <button
      type="button"
      data-row={row}
      data-col={col}
      className={`relative w-full h-full rounded-[7px] sm:rounded-[8px] focus:outline-none ${extraClass}`}
      style={{ background: bgStyle }}
      aria-label={`Row ${row + 1} Column ${col + 1}${filled ? ' occupied' : ' empty'}`}
    >
      {smashBg && !filled && clearingColor && (
        <span
          key={`smash_${clearingId}`}
          className="pointer-events-none absolute inset-0 z-10 rounded-[7px] sm:rounded-[8px] bm-block-bevel animate-clear-flash"
          style={{
            background: smashBg,
            animationDelay: `${clearingDelayMs}ms`,
          }}
        />
      )}
    </button>
  );
});

const BUTTERFLY_PALETTES = [
  { wing: '#22d3ee', inner: '#a5f3fc' },
  { wing: '#f472b6', inner: '#fbcfe8' },
  { wing: '#fbbf24', inner: '#fef08a' },
  { wing: '#a78bfa', inner: '#ddd6fe' },
  { wing: '#34d399', inner: '#a7f3d0' },
  { wing: '#fb7185', inner: '#fecdd3' },
];

const PlacementSparkOverlay: React.FC<{
  burst: PlacementBurstState;
  palette: ReturnType<typeof getBlockPalette>;
}> = React.memo(({ burst, palette }) => {
  const cellPct = 100 / BOARD_SIZE;
  const tone = palette[burst.color] ?? palette.cyan;
  const sparks = useMemo(() => {
    const list: Array<{ leftPct: number; topPct: number; dx: number; dy: number }> = [];
    const maxSparks = 8;
    const dirs = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    for (let i = 0; i < burst.cells.length && list.length < maxSparks; i++) {
      const cell = burst.cells[i];
      const [ox, oy] = dirs[i % dirs.length];
      list.push({
        leftPct: (cell.c + 0.5) * cellPct,
        topPct: (cell.r + 0.5) * cellPct,
        dx: ox * 14,
        dy: oy * 14,
      });
      if (burst.cells.length <= 4 && list.length < maxSparks) {
        const [ox2, oy2] = dirs[(i + 2) % dirs.length];
        list.push({
          leftPct: (cell.c + 0.5) * cellPct,
          topPct: (cell.r + 0.5) * cellPct,
          dx: ox2 * 16,
          dy: oy2 * 12,
        });
      }
    }
    return list;
  }, [burst, cellPct]);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 overflow-visible"
      style={{ contain: 'layout style' }}
      aria-hidden="true"
    >
      {sparks.map((s, idx) => (
        <span
          key={`ps_${burst.id}_${idx}`}
          className="absolute w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full animate-bm-place-spark"
          style={{
            left: `${s.leftPct}%`,
            top: `${s.topPct}%`,
            backgroundColor: idx % 2 === 0 ? tone.light : '#ffffff',
            ['--spark-x' as string]: `${s.dx}px`,
            ['--spark-y' as string]: `${s.dy}px`,
          }}
        />
      ))}
    </div>
  );
});

const SmashFlightOverlay: React.FC<{ burst: SmashBurstState }> = React.memo(({ burst }) => {
  const cellPct = 100 / BOARD_SIZE;
  const butterflies = useMemo(() => {
    const list: Array<{
      leftPct: number;
      topPct: number;
      flyX: number;
      flyY: number;
      flyRot: number;
      delayMs: number;
      paletteIdx: number;
      scale: number;
    }> = [];

    const isCombo = (burst.streak ?? 1) >= 2 || burst.rows.length + burst.cols.length >= 2;
    const maxButterflies = isCombo ? 9 : 6;
    let seed = (Math.floor(Math.abs(burst.id)) % 97) + 1;

    burst.rows.forEach((r, rOrder) => {
      const anchors = [16, 38, 62, 84];
      const topPct = (r + 0.5) * cellPct;
      anchors.forEach((xPct, idx) => {
        if (list.length < maxButterflies) {
          const dir = (idx + rOrder) % 2 === 0 ? -1 : 1;
          const pIdx = Math.abs(seed + r + idx) % BUTTERFLY_PALETTES.length;
          list.push({
            leftPct: xPct,
            topPct,
            flyX: dir * (24 + ((seed + idx * 17) % 34)),
            flyY: -(38 + ((seed + idx * 23) % 44)),
            flyRot: dir * (14 + ((seed + idx * 11) % 20)),
            delayMs: idx * 18,
            paletteIdx: pIdx,
            scale: (isCombo ? 1.05 : 0.94) + ((idx + r) % 2) * 0.16,
          });
        }
        seed += 7;
      });
    });

    burst.cols.forEach((c, cOrder) => {
      const anchors = [18, 42, 64, 84];
      const leftPct = (c + 0.5) * cellPct;
      anchors.forEach((yPct, idx) => {
        if (list.length < maxButterflies) {
          const dir = (idx + cOrder) % 2 === 0 ? -1 : 1;
          const pIdx = Math.abs(seed + c + idx) % BUTTERFLY_PALETTES.length;
          list.push({
            leftPct,
            topPct: yPct,
            flyX: dir * (30 + ((seed + idx * 19) % 38)),
            flyY: -(30 + ((seed + idx * 21) % 38)),
            flyRot: dir * (16 + ((seed + idx * 9) % 22)),
            delayMs: idx * 18,
            paletteIdx: pIdx,
            scale: (isCombo ? 1.05 : 0.94) + ((idx + c) % 2) * 0.16,
          });
        }
        seed += 11;
      });
    });

    return list;
  }, [burst, cellPct]);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 overflow-visible"
      style={{ contain: 'layout style' }}
      aria-hidden="true"
    >
      {butterflies.map((b, idx) => {
        const colors = BUTTERFLY_PALETTES[b.paletteIdx] ?? BUTTERFLY_PALETTES[0];
        return (
          <div
            key={`bf_${burst.id}_${idx}`}
            className="absolute -ml-2.5 -mt-2 animate-bm-butterfly"
            style={{
              left: `${b.leftPct}%`,
              top: `${b.topPct}%`,
              animationDelay: `${b.delayMs}ms`,
              ['--fly-x' as string]: `${b.flyX}px`,
              ['--fly-y' as string]: `${b.flyY}px`,
              ['--fly-rot' as string]: `${b.flyRot}deg`,
            }}
          >
            <svg
              width={Math.round(22 * b.scale)}
              height={Math.round(18 * b.scale)}
              viewBox="0 0 24 20"
              className="animate-bm-wing-flap"
            >
              <path
                d="M11 10 C7 2, 1 2, 2 8 C2 11, 6 12, 11 11 Z"
                fill={colors.wing}
              />
              <path
                d="M11 11 C7 12, 3 15, 5 18 C7 19, 10 16, 11 12 Z"
                fill={colors.inner}
              />
              <path
                d="M13 10 C17 2, 23 2, 22 8 C22 11, 18 12, 13 11 Z"
                fill={colors.wing}
              />
              <path
                d="M13 11 C17 12, 21 15, 19 18 C17 19, 14 16, 13 12 Z"
                fill={colors.inner}
              />
              <rect x="11" y="5" width="2" height="10" rx="1" fill="#ffffff" />
            </svg>
          </div>
        );
      })}
    </div>
  );
});

const ZERO_PAIR: [number, number] = [0, 0];

export const GameBoard: React.FC<GameBoardProps> = React.memo(({
  boardRef,
  board,
  blockThemeId,
  bgThemeId,
  dragPreview,
  clearingEffect,
  smashBurst,
  placementBurst,
  activeHint,
  hintShape,
  hintColor,
  scorePopup,
  onBoardCellClick,
}) => {
  const palette = useMemo(() => getBlockPalette(blockThemeId), [blockThemeId]);
  const bgTheme = useMemo(() => getBackgroundTheme(bgThemeId), [bgThemeId]);
  const { fillGradients, smashGradients } = useMemo(() => {
    const fill = {} as Record<BlockColorId, string>;
    const smash = {} as Record<BlockColorId, string>;
    (Object.keys(palette) as BlockColorId[]).forEach((key) => {
      const tone = palette[key];
      fill[key] = `linear-gradient(160deg, ${tone.light} 0%, ${tone.main} 46%, ${tone.dark} 100%)`;
      smash[key] = `linear-gradient(160deg, #ffffff 0%, ${tone.light} 35%, ${tone.main} 100%)`;
    });
    return { fillGradients: fill, smashGradients: smash };
  }, [palette]);

  const handleGridClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!onBoardCellClick) return;
      const cellEl = (e.target as HTMLElement | null)?.closest('[data-row]');
      if (!cellEl) return;
      const r = Number(cellEl.getAttribute('data-row'));
      const c = Number(cellEl.getAttribute('data-col'));
      if (Number.isInteger(r) && Number.isInteger(c)) {
        onBoardCellClick(r, c);
      }
    },
    [onBoardCellClick]
  );

  const [previewLo, previewHi] = useMemo<[number, number]>(() => {
    if (!dragPreview) return ZERO_PAIR;
    let lo = 0;
    let hi = 0;
    const matrix = dragPreview.shape.matrix;
    for (let dr = 0; dr < matrix.length; dr++) {
      for (let dc = 0; dc < matrix[0].length; dc++) {
        if (matrix[dr][dc] === 1) {
          const rr = dragPreview.row + dr;
          const cc = dragPreview.col + dc;
          if (rr >= 0 && rr < BOARD_SIZE && cc >= 0 && cc < BOARD_SIZE) {
            const bit = rr * BOARD_SIZE + cc;
            if (bit < 32) lo |= 1 << bit;
            else hi |= 1 << (bit - 32);
          }
        }
      }
    }
    return lo === 0 && hi === 0 ? ZERO_PAIR : [lo, hi];
  }, [dragPreview]);

  const [hintLo, hintHi] = useMemo<[number, number]>(() => {
    if (!activeHint || !hintShape) return ZERO_PAIR;
    let lo = 0;
    let hi = 0;
    const matrix = hintShape.matrix;
    for (let dr = 0; dr < matrix.length; dr++) {
      for (let dc = 0; dc < matrix[0].length; dc++) {
        if (matrix[dr][dc] === 1) {
          const bit = (activeHint.row + dr) * BOARD_SIZE + (activeHint.col + dc);
          if (bit < 32) lo |= 1 << bit;
          else hi |= 1 << (bit - 32);
        }
      }
    }
    return lo === 0 && hi === 0 ? ZERO_PAIR : [lo, hi];
  }, [activeHint, hintShape]);

  let willClearRowMask = 0;
  let willClearColMask = 0;
  if (dragPreview && dragPreview.isValid) {
    const wRows = dragPreview.wouldClearRows;
    for (let i = 0; i < wRows.length; i++) willClearRowMask |= 1 << wRows[i];
    const wCols = dragPreview.wouldClearCols;
    for (let i = 0; i < wCols.length; i++) willClearColMask |= 1 << wCols[i];
  }

  let clearingRowMask = 0;
  let clearingColMask = 0;
  if (clearingEffect) {
    const cRows = clearingEffect.rows;
    for (let i = 0; i < cRows.length; i++) clearingRowMask |= 1 << cRows[i];
    const cCols = clearingEffect.cols;
    for (let i = 0; i < cCols.length; i++) clearingColMask |= 1 << cCols[i];
  }

  const emptyCellBg = bgTheme.emptyCellBg || '#192158';
  const previewValid = dragPreview?.isValid ?? false;
  const previewColor = dragPreview?.color ?? null;
  const clearingId = clearingEffect?.id ?? 0;

  return (
    <div
      className="relative z-10 w-full max-w-[400px] sm:max-w-[436px] aspect-square mx-auto p-1.5 sm:p-2 rounded-2xl select-none touch-none"
      style={{
        background: bgTheme.boardBg,
        border: `2px solid ${bgTheme.borderGlow}`,
      }}
    >
      <div
        ref={boardRef}
        onClick={handleGridClick}
        className="w-full h-full grid grid-cols-8 grid-rows-8 gap-[3px] sm:gap-[4px]"
        style={{ contain: 'layout paint' }}
        role="grid"
        aria-label="8 by 8 block puzzle board"
      >
        {board.map((row, rIdx) => {
          const inRowClear = (clearingRowMask & (1 << rIdx)) !== 0;
          const willRowClear = (willClearRowMask & (1 << rIdx)) !== 0;
          const rowOffset = rIdx * BOARD_SIZE;

          return row.map((cell, cIdx) => {
            const idx = rowOffset + cIdx;
            const isPreview =
              idx < 32
                ? (previewLo & (1 << idx)) !== 0
                : (previewHi & (1 << (idx - 32))) !== 0;
            const isHint =
              idx < 32
                ? (hintLo & (1 << idx)) !== 0
                : (hintHi & (1 << (idx - 32))) !== 0;
            const inColClear = (clearingColMask & (1 << cIdx)) !== 0;
            const clearingColor =
              !cell.filled && (inRowClear || inColClear)
                ? clearingEffect?.cellColors[idx] ?? null
                : null;
            const clearingDelayMs = clearingColor
              ? Math.min(24, (inRowClear ? cIdx : rIdx) * 2)
              : 0;
            const isWillClear =
              previewValid && (willRowClear || (willClearColMask & (1 << cIdx)) !== 0);

            return (
              <BoardCell
                key={`cell_${rIdx}_${cIdx}`}
                row={rIdx}
                col={cIdx}
                filled={cell.filled}
                color={cell.color}
                justPlaced={Boolean(cell.justPlaced)}
                clearingId={clearingColor ? clearingId : 0}
                clearingColor={clearingColor}
                clearingDelayMs={clearingDelayMs}
                isWillClear={isWillClear}
                isPreview={isPreview}
                previewValid={previewValid}
                previewColor={previewColor}
                isHint={isHint}
                hintColor={hintColor}
                emptyCellBg={emptyCellBg}
                fillBg={cell.filled && cell.color ? fillGradients[cell.color] : null}
                smashBg={clearingColor ? smashGradients[clearingColor] : null}
                palette={palette}
              />
            );
          });
        })}
      </div>

      {/* Subtle Placement Sparks */}
      {placementBurst && (
        <PlacementSparkOverlay key={`pb_${placementBurst.id}`} burst={placementBurst} palette={palette} />
      )}

      {/* Butterfly-only Animations on Line Smash */}
      {smashBurst && <SmashFlightOverlay key={`sb_${smashBurst.id}`} burst={smashBurst} />}

      {/* Floating Praise, +Score & COMBO N positioned right where the line smashed */}
      {scorePopup && (
        <div
          key={`sp_${scorePopup.id}`}
          className="pointer-events-none absolute z-50 animate-float-score text-center whitespace-nowrap"
          style={{
            left: `${scorePopup.anchorXPct ?? 50}%`,
            top: `${scorePopup.anchorYPct ?? 50}%`,
            transform: 'translate3d(-50%, -50%, 0)',
          }}
        >
          {scorePopup.praise && (
            <div
              className={`font-display font-black tracking-wider uppercase leading-none mb-0.5 ${
                scorePopup.praise === 'Perfect!'
                  ? 'text-3xl sm:text-4xl text-yellow-300'
                  : scorePopup.praise === 'Amazing!'
                  ? 'text-3xl sm:text-4xl text-pink-300'
                  : scorePopup.praise === 'Excellent!'
                  ? 'text-3xl sm:text-4xl text-cyan-200'
                  : scorePopup.praise === 'Superb!'
                  ? 'text-3xl sm:text-4xl text-purple-200'
                  : scorePopup.praise === 'Great!'
                  ? 'text-2xl sm:text-3xl text-emerald-300'
                  : scorePopup.praise === 'Well Done!'
                  ? 'text-2xl sm:text-3xl text-sky-200'
                  : 'text-2xl sm:text-3xl text-amber-200'
              }`}
              style={{
                textShadow:
                  '0 2px 0 rgba(10,12,34,0.96), 0 -1px 0 rgba(10,12,34,0.85), 1px 0 0 rgba(10,12,34,0.85), -1px 0 0 rgba(10,12,34,0.85), 0 5px 10px rgba(0,0,0,0.75)',
              }}
            >
              {scorePopup.praise}
            </div>
          )}

          <div
            className={`font-display font-black leading-tight ${
              scorePopup.highCombo
                ? 'text-4xl sm:text-5xl text-yellow-200'
                : 'text-3xl sm:text-4xl text-amber-300'
            }`}
            style={{
              textShadow:
                '0 3px 0 rgba(10,12,34,0.96), 0 -1px 0 rgba(10,12,34,0.8), 1px 0 0 rgba(10,12,34,0.8), -1px 0 0 rgba(10,12,34,0.8), 0 5px 10px rgba(0,0,0,0.7)',
            }}
          >
            {scorePopup.text}
          </div>

          {scorePopup.subtext && (
            <div
              className={`font-display font-extrabold tracking-wider uppercase mt-0.5 ${
                (scorePopup.comboLevel ?? 0) >= 4
                  ? 'text-sm sm:text-base text-yellow-200'
                  : scorePopup.highCombo
                  ? 'text-sm sm:text-base text-amber-300'
                  : 'text-xs sm:text-sm text-cyan-200'
              }`}
              style={{
                textShadow: scorePopup.highCombo
                  ? '0 0 12px rgba(251,191,36,0.75), 0 2px 4px rgba(0,0,0,0.95)'
                  : '0 2px 4px rgba(0,0,0,0.92)',
              }}
            >
              {scorePopup.subtext}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
