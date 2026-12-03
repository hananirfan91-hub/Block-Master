import React from 'react';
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

interface GameBoardProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  board: BoardGrid;
  blockThemeId: string;
  bgThemeId: string;
  dragPreview: DragPreviewState | null;
  clearingRows: number[];
  clearingCols: number[];
  activeHint: HintRecommendation | null;
  hintShape: BlockShape | null;
  hintColor: BlockColorId | null;
  scorePopup: ScorePopup | null;
  onBoardCellClick?: (row: number, col: number) => void;
}

export const GameBoard: React.FC<GameBoardProps> = React.memo(({
  boardRef,
  board,
  blockThemeId,
  bgThemeId,
  dragPreview,
  clearingRows,
  clearingCols,
  activeHint,
  hintShape,
  hintColor,
  scorePopup,
  onBoardCellClick,
}) => {
  const palette = getBlockPalette(blockThemeId);
  const bgTheme = getBackgroundTheme(bgThemeId);

  const previewSet = new Set<string>();
  if (dragPreview) {
    for (let dr = 0; dr < dragPreview.shape.matrix.length; dr++) {
      for (let dc = 0; dc < dragPreview.shape.matrix[0].length; dc++) {
        if (dragPreview.shape.matrix[dr][dc] === 1) {
          const rr = dragPreview.row + dr;
          const cc = dragPreview.col + dc;
          if (rr >= 0 && rr < BOARD_SIZE && cc >= 0 && cc < BOARD_SIZE) {
            previewSet.add(`${rr},${cc}`);
          }
        }
      }
    }
  }

  const hintSet = new Set<string>();
  if (activeHint && hintShape) {
    for (let dr = 0; dr < hintShape.matrix.length; dr++) {
      for (let dc = 0; dc < hintShape.matrix[0].length; dc++) {
        if (hintShape.matrix[dr][dc] === 1) {
          hintSet.add(`${activeHint.row + dr},${activeHint.col + dc}`);
        }
      }
    }
  }

  const willClearRowSet = new Set(dragPreview?.wouldClearRows ?? []);
  const willClearColSet = new Set(dragPreview?.wouldClearCols ?? []);
  const clearingRowSet = new Set(clearingRows);
  const clearingColSet = new Set(clearingCols);

  return (
    <div
      className="relative w-full max-w-[380px] sm:max-w-[410px] aspect-square mx-auto p-2 sm:p-2.5 rounded-2xl select-none touch-none"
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
            const key = `${rIdx},${cIdx}`;
            const isPreview = previewSet.has(key);
            const isHint = hintSet.has(key);
            const isClearing = clearingRowSet.has(rIdx) || clearingColSet.has(cIdx);
            const isWillClear =
              dragPreview?.isValid &&
              (willClearRowSet.has(rIdx) || willClearColSet.has(cIdx));

            let bgStyle: string = bgTheme.emptyCellBg || '#192158';
            let extraClass = '';

            if (cell.filled && cell.color) {
              const tone = palette[cell.color];
              bgStyle = `linear-gradient(145deg, ${tone.light} 0%, ${tone.main} 45%, ${tone.dark} 100%)`;
              extraClass = 'bm-block-bevel';
              if (cell.justPlaced) extraClass += ' animate-place-pop';
              if (isClearing) extraClass += ' animate-clear-flash';
              if (isWillClear) extraClass += ' ring-2 ring-amber-300 brightness-125';
            } else if (isPreview && dragPreview) {
              if (dragPreview.isValid) {
                const tone = palette[dragPreview.color];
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

            return (
              <button
                key={key}
                type="button"
                onClick={() => onBoardCellClick?.(rIdx, cIdx)}
                className={`relative w-full h-full rounded-[5px] sm:rounded-[6px] focus:outline-none ${extraClass}`}
                style={{
                  background: bgStyle,
                  boxShadow:
                    cell.filled || isPreview
                      ? undefined
                      : 'inset 0 1px 2px rgba(0,0,0,0.45), inset 0 -1px 0 rgba(255,255,255,0.06)',
                }}
                aria-label={`Row ${rIdx + 1} Column ${cIdx + 1}${cell.filled ? ' occupied' : ' empty'}`}
              >
                {cell.filled && (
                  <span className="absolute top-[2px] left-[2px] right-[2px] h-[26%] rounded-t-[3px] bg-white/30 pointer-events-none" />
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Golden Line Clear Starburst Beams */}
      {clearingRows.map((r) => (
        <div
          key={`beam_r_${r}`}
          className="pointer-events-none absolute left-2 right-2 h-[8%] rounded-full bg-gradient-to-r from-amber-300/20 via-yellow-200/90 to-amber-300/20 blur-[2px]"
          style={{ top: `calc(${r * 10}% + 1%)` }}
        />
      ))}
      {clearingCols.map((c) => (
        <div
          key={`beam_c_${c}`}
          className="pointer-events-none absolute top-2 bottom-2 w-[8%] rounded-full bg-gradient-to-b from-amber-300/20 via-yellow-200/90 to-amber-300/20 blur-[2px]"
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
