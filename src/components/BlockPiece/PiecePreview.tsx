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

  return (
    <div
      className={`inline-grid select-none ${dimmed ? 'opacity-30' : 'opacity-100'}`}
      style={{
        gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
        gap: `${gap}px`,
      }}
    >
      {shape.matrix.map((row, rIdx) =>
        row.map((val, cIdx) =>
          val === 1 ? (
            <div
              key={`${rIdx}_${cIdx}`}
              className="rounded-[5px] bm-block-bevel relative overflow-hidden"
              style={{
                width: `${cellSize}px`,
                height: `${cellSize}px`,
                background: `linear-gradient(145deg, ${tone.light} 0%, ${tone.main} 45%, ${tone.dark} 100%)`,
              }}
            >
              <div className="absolute top-[2px] left-[2px] right-[2px] h-[25%] rounded-t-[3px] bg-white/30 pointer-events-none" />
            </div>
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
