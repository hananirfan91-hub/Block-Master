import React, { useMemo } from 'react';
import { BlockColorId, BlockShape } from '../../types/game';
import { getBlockPalette } from '../../game/themes/themesCatalog';

interface PiecePreviewProps {
  shape: BlockShape;
  color: BlockColorId;
  blockThemeId: string;
  cellSize: number;
  gap?: number;
  dimmed?: boolean;
}

export const PiecePreview: React.FC<PiecePreviewProps> = React.memo(({
  shape,
  color,
  blockThemeId,
  cellSize,
  gap = 2,
  dimmed = false,
}) => {
  const palette = useMemo(() => getBlockPalette(blockThemeId), [blockThemeId]);
  const tone = palette[color];
  const rows = shape.matrix.length;
  const cols = shape.matrix[0].length;

  const cornerClass =
    cellSize >= 28 ? 'rounded-[7px]' : cellSize >= 18 ? 'rounded-[6px]' : 'rounded-[5px]';

  return (
    <div
      className={`inline-grid select-none ${dimmed ? 'opacity-30' : 'opacity-100'}`}
      style={{
        gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
        gap: `${gap}px`,
        contain: 'layout style',
      }}
    >
      {shape.matrix.map((row, rIdx) =>
        row.map((val, cIdx) =>
          val === 1 ? (
            <div
              key={`${rIdx}_${cIdx}`}
              className={`${cornerClass} bm-block-bevel`}
              style={{
                width: `${cellSize}px`,
                height: `${cellSize}px`,
                background: `linear-gradient(160deg, ${tone.light} 0%, ${tone.main} 46%, ${tone.dark} 100%)`,
              }}
            />
          ) : (
            <div
              key={`${rIdx}_${cIdx}`}
              style={{ width: `${cellSize}px`, height: `${cellSize}px` }}
            />
          )
        )
      )}
    </div>
  );
});
