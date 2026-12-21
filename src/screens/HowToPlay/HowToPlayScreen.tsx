import React from 'react';
import { ArrowLeft, Trophy } from 'lucide-react';
import { PiecePreview } from '../../components/BlockPiece/PiecePreview';
import { BLOCK_SHAPES } from '../../game/pieces/blockShapes';

interface HowToPlayScreenProps {
  blockThemeId: string;
  onBack: () => void;
}

export const HowToPlayScreen: React.FC<HowToPlayScreenProps> = ({
  blockThemeId,
  onBack,
}) => {
  const sampleL = BLOCK_SHAPES.find((s) => s.id === 'corner_3_tl') ?? BLOCK_SHAPES[0];
  const sampleSq = BLOCK_SHAPES.find((s) => s.id === 'sq_2') ?? BLOCK_SHAPES[0];

  return (
    <div className="h-full w-full flex flex-col items-center px-4 py-4 overflow-hidden">
      <header className="w-full max-w-[440px] flex items-center justify-between mb-4 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="bm-btn-indigo min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="font-display font-black text-xl text-white">
          How to Play
        </h1>

        <div className="w-[44px]" />
      </header>

      <div className="w-full max-w-[440px] flex-1 bm-scroll flex flex-col gap-3.5 pb-6">
        {/* Step 1 matching Reference #9 */}
        <div className="bm-card-panel rounded-3xl p-4 flex items-center gap-4">
          <div className="w-8 h-8 rounded-full bg-purple-600 text-white font-display font-black text-sm flex items-center justify-center shrink-0">
            1
          </div>
          <div className="w-16 h-16 rounded-2xl bg-[#0b1035] border border-indigo-400/25 flex items-center justify-center shrink-0">
            <PiecePreview
              shape={sampleL}
              color="cyan"
              blockThemeId={blockThemeId}
              cellSize={18}
            />
          </div>
          <p className="text-sm font-semibold text-indigo-100 leading-snug">
            Drag and drop any of the three blocks onto empty spaces on the 8×8 board with live snap previews.
          </p>
        </div>

        {/* Step 2 matching Reference #9 */}
        <div className="bm-card-panel rounded-3xl p-4 flex items-center gap-4">
          <div className="w-8 h-8 rounded-full bg-purple-600 text-white font-display font-black text-sm flex items-center justify-center shrink-0">
            2
          </div>
          <div className="w-16 h-16 rounded-2xl bg-[#0b1035] border border-indigo-400/25 flex items-center justify-center shrink-0">
            <PiecePreview
              shape={sampleSq}
              color="amber"
              blockThemeId={blockThemeId}
              cellSize={18}
            />
          </div>
          <p className="text-sm font-semibold text-indigo-100 leading-snug">
            Complete full horizontal rows or vertical columns to clear them and create space.
          </p>
        </div>

        {/* Step 3 matching Reference #9 */}
        <div className="bm-card-panel rounded-3xl p-4 flex items-center gap-4">
          <div className="w-8 h-8 rounded-full bg-purple-600 text-white font-display font-black text-sm flex items-center justify-center shrink-0">
            3
          </div>
          <div className="w-16 h-16 rounded-2xl bg-[#0b1035] border border-indigo-400/25 flex items-center justify-center shrink-0">
            <Trophy className="w-9 h-9 text-amber-400" />
          </div>
          <p className="text-sm font-semibold text-indigo-100 leading-snug">
            Clear multiple lines at once for combo multipliers, earn coins, and beat your best score!
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="bm-btn-purple w-full min-h-[52px] rounded-2xl font-display font-black text-base mt-2"
        >
          Got It!
        </button>
      </div>
    </div>
  );
};
