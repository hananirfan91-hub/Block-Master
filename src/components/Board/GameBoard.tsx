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
}

interface GameBoardProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  board: BoardGrid;
  blockThemeId: string;
  bgThemeId: string;
  dragPreview: DragPreviewState | null;
  clearingEffect: ClearingEffectState | null;
  smashBurst: SmashBurstState | null;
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
  palette,
}) => {
  let bgStyle: string = emptyCellBg;
  let extraClass = '';

  if (filled && color) {
    const tone = palette[color];
    bgStyle = `linear-gradient(145deg, ${tone.light} 0%, ${tone.main} 45%, ${tone.dark} 100%)`;
    extraClass = 'bm-block-bevel';
    if (justPlaced) extraClass += ' animate-place-pop';
    if (isWillClear) extraClass += ' ring-2 ring-amber-300';
  } else if (isPreview && previewColor) {
    if (previewValid) {
      const tone = palette[previewColor];
      bgStyle = `${tone.main}88`;
      extraClass = 'ring-1 ring-white/70';
    } else {
      bgStyle = 'rgba(239, 68, 68, 0.35)';
      extraClass = 'ring-1 ring-red-400/80';
    }
  } else if (isHint && hintColor) {
    const tone = palette[hintColor];
    bgStyle = `${tone.main}66`;
    extraClass = 'ring-2 ring-amber-300 animate-hint-pulse';
  } else {
    extraClass = 'bm-empty-cell';
  }

  const smashTone = !filled && clearingColor ? palette[clearingColor] : null;

  return (
    <button
      type="button"
      data-row={row}
      data-col={col}
      className={`relative w-full h-full rounded-[5px] sm:rounded-[6px] focus:outline-none ${extraClass}`}
      style={{ background: bgStyle }}
      aria-label={`Row ${row + 1} Column ${col + 1}${filled ? ' occupied' : ' empty'}`}
    >
      {smashTone && (
        <span
          key={`smash_${clearingId}`}
          className="pointer-events-none absolute inset-0 z-10 rounded-[5px] sm:rounded-[6px] bm-block-bevel animate-clear-flash"
          style={{
            background: `linear-gradient(145deg, #ffffff 0%, ${smashTone.light} 35%, ${smashTone.main} 100%)`,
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

const SmashFlightOverlay: React.FC<{ burst: SmashBurstState }> = React.memo(({ burst }) => {
  const particles = useMemo(() => {
    const butterflies: Array<{
      leftPct: number;
      topPct: number;
      flyX: number;
      flyY: number;
      flyRot: number;
      delayMs: number;
      paletteIdx: number;
      scale: number;
    }> = [];
    const motes: Array<{
      leftPct: number;
      topPct: number;
      flyX: number;
      flyY: number;
      delayMs: number;
      color: string;
      round: boolean;
    }> = [];

    const maxButterflies = 8;
    const maxMotes = 8;
    let seed = (Math.floor(Math.abs(burst.id)) % 97) + 1;

    burst.rows.forEach((r, rOrder) => {
      const anchors = [18, 50, 82];
      anchors.forEach((xPct, idx) => {
        if (butterflies.length < maxButterflies && (idx < 2 || burst.rows.length === 1)) {
          const dir = (idx + rOrder) % 2 === 0 ? -1 : 1;
          const pIdx = Math.abs(seed + r + idx) % BUTTERFLY_PALETTES.length;
          butterflies.push({
            leftPct: xPct,
            topPct: r * 10 + 5,
            flyX: dir * (24 + ((seed + idx * 17) % 30)),
            flyY: -(38 + ((seed + idx * 23) % 40)),
            flyRot: dir * (14 + ((seed + idx * 11) % 20)),
            delayMs: idx * 20,
            paletteIdx: pIdx,
            scale: 0.92 + ((idx + r) % 2) * 0.14,
          });
        }
        if (motes.length < maxMotes) {
          const dir = (idx + rOrder + 1) % 2 === 0 ? -1 : 1;
          const pIdx = Math.abs(seed + idx + rOrder) % BUTTERFLY_PALETTES.length;
          motes.push({
            leftPct: Math.min(94, xPct + 5),
            topPct: r * 10 + 5,
            flyX: dir * (18 + ((seed + idx * 19) % 34)),
            flyY: (idx % 2 === 0 ? -1 : 1) * (20 + ((seed + idx * 13) % 28)),
            delayMs: idx * 16,
            color: BUTTERFLY_PALETTES[pIdx].wing,
            round: idx % 2 === 0,
          });
        }
        seed += 7;
      });
    });

    burst.cols.forEach((c, cOrder) => {
      const anchors = [20, 52, 82];
      anchors.forEach((yPct, idx) => {
        if (butterflies.length < maxButterflies && (idx < 2 || burst.cols.length === 1)) {
          const dir = (idx + cOrder) % 2 === 0 ? -1 : 1;
          const pIdx = Math.abs(seed + c + idx) % BUTTERFLY_PALETTES.length;
          butterflies.push({
            leftPct: c * 10 + 5,
            topPct: yPct,
            flyX: dir * (30 + ((seed + idx * 19) % 34)),
            flyY: -(30 + ((seed + idx * 21) % 36)),
            flyRot: dir * (16 + ((seed + idx * 9) % 22)),
            delayMs: idx * 20,
            paletteIdx: pIdx,
            scale: 0.92 + ((idx + c) % 2) * 0.14,
          });
        }
        if (motes.length < maxMotes) {
          const dir = (idx + cOrder + 1) % 2 === 0 ? -1 : 1;
          const pIdx = Math.abs(seed + idx + cOrder) % BUTTERFLY_PALETTES.length;
          motes.push({
            leftPct: c * 10 + 5,
            topPct: Math.min(94, yPct + 4),
            flyX: dir * (20 + ((seed + idx * 17) % 32)),
            flyY: -(18 + ((seed + idx * 15) % 32)),
            delayMs: idx * 16,
            color: BUTTERFLY_PALETTES[pIdx].inner,
            round: idx % 2 === 1,
          });
        }
        seed += 11;
      });
    });

    return { butterflies, motes };
  }, [burst]);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 overflow-visible"
      style={{ contain: 'layout style' }}
      aria-hidden="true"
    >
      {particles.motes.map((m, idx) => (
        <span
          key={`mote_${burst.id}_${idx}`}
          className={`absolute w-2 h-2 animate-bm-fly-mote ${
            m.round ? 'rounded-full' : 'rounded-[2px]'
          }`}
          style={{
            left: `${m.leftPct}%`,
            top: `${m.topPct}%`,
            backgroundColor: m.color,
            animationDelay: `${m.delayMs}ms`,
            ['--fly-x' as string]: `${m.flyX}px`,
            ['--fly-y' as string]: `${m.flyY}px`,
          }}
        />
      ))}

      {particles.butterflies.map((b, idx) => {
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
              width={Math.round(20 * b.scale)}
              height={Math.round(16 * b.scale)}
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

export const GameBoard: React.FC<GameBoardProps> = React.memo(({
  boardRef,
  board,
  blockThemeId,
  bgThemeId,
  dragPreview,
  clearingEffect,
  smashBurst,
  activeHint,
  hintShape,
  hintColor,
  scorePopup,
  onBoardCellClick,
}) => {
  const palette = useMemo(() => getBlockPalette(blockThemeId), [blockThemeId]);
  const bgTheme = useMemo(() => getBackgroundTheme(bgThemeId), [bgThemeId]);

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

  const previewSet = useMemo(() => {
    const set = new Set<number>();
    if (dragPreview) {
      const matrix = dragPreview.shape.matrix;
      for (let dr = 0; dr < matrix.length; dr++) {
        for (let dc = 0; dc < matrix[0].length; dc++) {
          if (matrix[dr][dc] === 1) {
            const rr = dragPreview.row + dr;
            const cc = dragPreview.col + dc;
            if (rr >= 0 && rr < BOARD_SIZE && cc >= 0 && cc < BOARD_SIZE) {
              set.add(rr * BOARD_SIZE + cc);
            }
          }
        }
      }
    }
    return set;
  }, [dragPreview]);

  const hintSet = useMemo(() => {
    const set = new Set<number>();
    if (activeHint && hintShape) {
      const matrix = hintShape.matrix;
      for (let dr = 0; dr < matrix.length; dr++) {
        for (let dc = 0; dc < matrix[0].length; dc++) {
          if (matrix[dr][dc] === 1) {
            set.add((activeHint.row + dr) * BOARD_SIZE + (activeHint.col + dc));
          }
        }
      }
    }
    return set;
  }, [activeHint, hintShape]);

  const willClearRowSet = useMemo(
    () => new Set(dragPreview?.wouldClearRows ?? []),
    [dragPreview?.wouldClearRows]
  );
  const willClearColSet = useMemo(
    () => new Set(dragPreview?.wouldClearCols ?? []),
    [dragPreview?.wouldClearCols]
  );
  const clearingRowSet = useMemo(
    () => new Set(clearingEffect?.rows ?? []),
    [clearingEffect]
  );
  const clearingColSet = useMemo(
    () => new Set(clearingEffect?.cols ?? []),
    [clearingEffect]
  );

  const emptyCellBg = bgTheme.emptyCellBg || '#192158';
  const previewValid = dragPreview?.isValid ?? false;
  const previewColor = dragPreview?.color ?? null;
  const clearingRows = clearingEffect?.rows ?? [];
  const clearingCols = clearingEffect?.cols ?? [];
  const clearingId = clearingEffect?.id ?? 0;

  return (
    <div
      className="relative w-full max-w-[380px] sm:max-w-[410px] aspect-square mx-auto p-2 sm:p-2.5 rounded-2xl select-none touch-none"
      style={{
        background: bgTheme.boardBg,
        border: `2px solid ${bgTheme.borderGlow}`,
        boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
      }}
    >
      <div
        ref={boardRef}
        onClick={handleGridClick}
        className="w-full h-full grid grid-cols-10 grid-rows-10 gap-[3px] sm:gap-[4px]"
        style={{ contain: 'layout paint' }}
        role="grid"
        aria-label="10 by 10 block puzzle board"
      >
        {board.map((row, rIdx) =>
          row.map((cell, cIdx) => {
            const idx = rIdx * BOARD_SIZE + cIdx;
            const isPreview = previewSet.has(idx);
            const isHint = hintSet.has(idx);
            const inRowClear = clearingRowSet.has(rIdx);
            const inColClear = clearingColSet.has(cIdx);
            const clearingColor =
              !cell.filled && (inRowClear || inColClear)
                ? clearingEffect?.cellColors[idx] ?? null
                : null;
            const clearingDelayMs = clearingColor
              ? Math.min(24, (inRowClear ? cIdx : rIdx) * 2)
              : 0;
            const isWillClear =
              previewValid &&
              (willClearRowSet.has(rIdx) || willClearColSet.has(cIdx));

            return (
              <BoardCell
                key={idx}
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
                palette={palette}
              />
            );
          })
        )}
      </div>

      {/* Fast Golden Line Smash Starburst Beams (no blur filter for smooth Android rendering) */}
      {clearingRows.map((r) => (
        <div
          key={`beam_r_${clearingId}_${r}`}
          className="pointer-events-none absolute left-2 right-2 h-[8%] rounded-full bg-gradient-to-r from-amber-300/20 via-white/95 to-amber-300/20 animate-bm-beam-row"
          style={{ top: `calc(${r * 10}% + 1%)` }}
        />
      ))}
      {clearingCols.map((c) => (
        <div
          key={`beam_c_${clearingId}_${c}`}
          className="pointer-events-none absolute top-2 bottom-2 w-[8%] rounded-full bg-gradient-to-b from-amber-300/20 via-white/95 to-amber-300/20 animate-bm-beam-col"
          style={{ left: `calc(${c * 10}% + 1%)` }}
        />
      ))}

      {/* Colorful Flying Butterflies & Sparkles on Line Smash */}
      {smashBurst && <SmashFlightOverlay key={smashBurst.id} burst={smashBurst} />}

      {/* Floating +Score Popup matching reference */}
      {scorePopup && (
        <div
          key={scorePopup.id}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 animate-float-score text-center"
        >
          <div className="font-display font-black text-3xl sm:text-4xl text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
            {scorePopup.text}
          </div>
          {scorePopup.subtext && (
            <div className="font-display font-extrabold text-xs sm:text-sm text-cyan-200 tracking-wide uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              {scorePopup.subtext}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
