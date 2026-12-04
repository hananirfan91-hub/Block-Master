import React, { useMemo } from 'react';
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

interface GameBoardProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  board: BoardGrid;
  blockThemeId: string;
  bgThemeId: string;
  dragPreview: DragPreviewState | null;
  clearingEffect: ClearingEffectState | null;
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
  onCellClick?: (row: number, col: number) => void;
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
  onCellClick,
}) => {
  let bgStyle: string = emptyCellBg;
  let extraClass = '';

  if (filled && color) {
    const tone = palette[color];
    bgStyle = `linear-gradient(145deg, ${tone.light} 0%, ${tone.main} 45%, ${tone.dark} 100%)`;
    extraClass = 'bm-block-bevel';
    if (justPlaced) extraClass += ' animate-place-pop';
    if (isWillClear) extraClass += ' ring-2 ring-amber-300 brightness-125';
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
  }

  const smashTone = !filled && clearingColor ? palette[clearingColor] : null;

  return (
    <button
      type="button"
      onClick={onCellClick ? () => onCellClick(row, col) : undefined}
      className={`relative w-full h-full rounded-[5px] sm:rounded-[6px] focus:outline-none ${extraClass}`}
      style={{
        background: bgStyle,
        boxShadow:
          filled || isPreview
            ? undefined
            : 'inset 0 1px 2px rgba(0,0,0,0.45), inset 0 -1px 0 rgba(255,255,255,0.06)',
      }}
      aria-label={`Row ${row + 1} Column ${col + 1}${filled ? ' occupied' : ' empty'}`}
    >
      {filled && (
        <span className="absolute top-[2px] left-[2px] right-[2px] h-[26%] rounded-t-[3px] bg-white/30 pointer-events-none" />
      )}

      {smashTone && (
        <span
          key={`smash_${clearingId}`}
          className="pointer-events-none absolute inset-0 z-10 overflow-visible"
        >
          <span
            className="absolute inset-0 rounded-[5px] sm:rounded-[6px] bm-block-bevel animate-clear-flash"
            style={{
              background: `linear-gradient(145deg, ${smashTone.light} 0%, ${smashTone.main} 45%, ${smashTone.dark} 100%)`,
              animationDelay: `${clearingDelayMs}ms`,
            }}
          >
            <span
              className="absolute inset-0 rounded-[5px] sm:rounded-[6px] bg-white animate-smash-overlay"
              style={{ animationDelay: `${clearingDelayMs}ms` }}
            />
          </span>
          <span
            className="absolute left-1/4 top-1/4 w-1.5 h-1.5 rounded-[2px] animate-bm-shard-a"
            style={{
              backgroundColor: smashTone.light,
              animationDelay: `${clearingDelayMs}ms`,
            }}
          />
          <span
            className="absolute right-1/4 bottom-1/4 w-1.5 h-1.5 rounded-[2px] animate-bm-shard-b"
            style={{
              backgroundColor: '#fef08a',
              animationDelay: `${clearingDelayMs}ms`,
            }}
          />
        </span>
      )}
    </button>
  );
});

export const GameBoard: React.FC<GameBoardProps> = React.memo(({
  boardRef,
  board,
  blockThemeId,
  bgThemeId,
  dragPreview,
  clearingEffect,
  activeHint,
  hintShape,
  hintColor,
  scorePopup,
  onBoardCellClick,
}) => {
  const palette = useMemo(() => getBlockPalette(blockThemeId), [blockThemeId]);
  const bgTheme = useMemo(() => getBackgroundTheme(bgThemeId), [bgThemeId]);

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
      className={`relative w-full max-w-[380px] sm:max-w-[410px] aspect-square mx-auto p-2 sm:p-2.5 rounded-2xl select-none touch-none ${
        clearingEffect ? 'animate-bm-board-smash' : ''
      }`}
      style={{
        background: bgTheme.boardBg,
        border: `2px solid ${bgTheme.borderGlow}`,
        boxShadow: `0 0 28px ${bgTheme.borderGlow}, inset 0 2px 12px rgba(0,0,0,0.6)`,
      }}
    >
      <div
        ref={boardRef}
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
              ? Math.min(32, (inRowClear ? cIdx : rIdx) * 3)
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
                onCellClick={onBoardCellClick}
              />
            );
          })
        )}
      </div>

      {/* Fast Golden Line Smash Starburst Beams */}
      {clearingRows.map((r) => (
        <div
          key={`beam_r_${clearingId}_${r}`}
          className="pointer-events-none absolute left-2 right-2 h-[8%] rounded-full bg-gradient-to-r from-amber-300/30 via-white to-amber-300/30 blur-[1.5px] animate-bm-beam-row"
          style={{ top: `calc(${r * 10}% + 1%)` }}
        />
      ))}
      {clearingCols.map((c) => (
        <div
          key={`beam_c_${clearingId}_${c}`}
          className="pointer-events-none absolute top-2 bottom-2 w-[8%] rounded-full bg-gradient-to-b from-amber-300/30 via-white to-amber-300/30 blur-[1.5px] animate-bm-beam-col"
          style={{ left: `calc(${c * 10}% + 1%)` }}
        />
      ))}

      {/* Floating +Score Popup matching reference */}
      {scorePopup && (
        <div
          key={scorePopup.id}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 animate-float-score text-center"
        >
          <div className="font-display font-black text-3xl sm:text-4xl text-amber-300 drop-shadow-[0_3px_6px_rgba(0,0,0,0.85)]">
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
