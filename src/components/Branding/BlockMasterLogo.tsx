import React from 'react';

interface BlockMasterLogoProps {
  compact?: boolean;
  showTagline?: boolean;
}

export const BlockMasterLogo: React.FC<BlockMasterLogoProps> = ({
  compact = false,
  showTagline = false,
}) => {
  return (
    <div className="flex flex-col items-center select-none">
      {/* Stacked 3D Cube Emblem matching reference */}
      <svg
        viewBox="0 0 96 84"
        className={compact ? 'w-12 h-11 mb-1' : 'w-20 h-18 mb-1.5 drop-shadow-[0_6px_14px_rgba(34,211,238,0.3)]'}
        aria-hidden="true"
      >
        {/* Bottom-left cyan cube */}
        <g transform="translate(10, 32)">
          <polygon points="22,0 44,11 22,22 0,11" fill="#67e8f9" />
          <polygon points="0,11 22,22 22,44 0,33" fill="#06b6d4" />
          <polygon points="22,22 44,11 44,33 22,44" fill="#0e7490" />
        </g>
        {/* Bottom-right amber cube */}
        <g transform="translate(42, 32)">
          <polygon points="22,0 44,11 22,22 0,11" fill="#fde047" />
          <polygon points="0,11 22,22 22,44 0,33" fill="#f59e0b" />
          <polygon points="22,22 44,11 44,33 22,44" fill="#b45309" />
        </g>
        {/* Top-center purple cube */}
        <g transform="translate(26, 6)">
          <polygon points="22,0 44,11 22,22 0,11" fill="#d8b4fe" />
          <polygon points="0,11 22,22 22,44 0,33" fill="#9333ea" />
          <polygon points="22,22 44,11 44,33 22,44" fill="#6b21a8" />
        </g>
      </svg>

      <div className="flex flex-col items-center leading-none">
        <span
          className={`font-display font-black tracking-tight text-white drop-shadow-[0_3px_0_#1e1b4b] ${
            compact ? 'text-2xl' : 'text-4xl sm:text-[42px]'
          }`}
        >
          BLOCK
        </span>
        <span
          className={`font-display font-black tracking-tight bg-gradient-to-b from-[#fff176] via-[#fbbf24] to-[#f59e0b] bg-clip-text text-transparent drop-shadow-[0_3px_0_rgba(30,19,56,0.95)] ${
            compact ? 'text-2xl -mt-1' : 'text-4xl sm:text-[42px] -mt-1.5'
          }`}
        >
          MASTER
        </span>
      </div>

      {showTagline && (
        <p className="mt-2 text-xs sm:text-sm font-medium text-indigo-100/90 text-center tracking-wide">
          Fit the Blocks. Clear the Board.{' '}
          <span className="font-bold text-amber-300">Beat Your Best!</span>
        </p>
      )}
    </div>
  );
};

export const FloatingBlocksBackdrop: React.FC<{ paused?: boolean }> = React.memo(({ paused = false }) => {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {/* Lightweight radial nebula glows (no expensive Gaussian blur filter on Android) */}
      <div
        className="absolute -top-24 -left-20 w-72 h-72 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-1/3 -right-24 w-80 h-80 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.2) 0%, transparent 70%)' }}
      />
      <div
        className="absolute -bottom-24 left-1/4 w-72 h-72 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.16) 0%, transparent 70%)' }}
      />

      {!paused && (
        <>
          {/* Moving translucent block silhouettes */}
          <div className="absolute top-[14%] left-[6%] opacity-20 grid grid-cols-2 gap-1 animate-bm-drift-a">
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-cyan-400 bm-block-bevel" />
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-cyan-400 bm-block-bevel" />
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-cyan-400 bm-block-bevel" />
            <div className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div
            className="absolute top-[20%] right-[7%] opacity-20 grid grid-cols-3 gap-1 animate-bm-drift-b"
            style={{ animationDelay: '-3s' }}
          >
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-purple-500 bm-block-bevel" />
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-purple-500 bm-block-bevel" />
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-purple-500 bm-block-bevel" />
          </div>
          <div
            className="absolute bottom-[18%] left-[8%] opacity-15 hidden sm:grid grid-cols-2 gap-1 animate-bm-drift-b"
            style={{ animationDelay: '-6s' }}
          >
            <div className="w-5 h-5 rounded bg-amber-400 bm-block-bevel" />
            <div className="w-5 h-5 rounded bg-amber-400 bm-block-bevel" />
            <div className="w-5 h-5 rounded bg-amber-400 bm-block-bevel" />
            <div className="w-5 h-5 rounded bg-amber-400 bm-block-bevel" />
          </div>
          <div
            className="absolute bottom-[15%] right-[9%] opacity-20 grid grid-cols-1 gap-1 animate-bm-drift-a"
            style={{ animationDelay: '-4s' }}
          >
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-emerald-400 bm-block-bevel" />
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-emerald-400 bm-block-bevel" />
          </div>

          {/* Subtle twinkling cosmic motes & mini tiles */}
          <div className="absolute top-[10%] left-[42%] w-2 h-2 rounded-full bg-cyan-300/60 animate-bm-twinkle" />
          <div
            className="absolute top-[32%] left-[22%] w-2.5 h-2.5 rounded-sm bg-amber-300/45 rotate-12 animate-bm-drift-a"
            style={{ animationDelay: '-2s' }}
          />
          <div
            className="absolute top-[46%] right-[16%] w-2 h-2 rounded-full bg-purple-300/55 animate-bm-twinkle"
            style={{ animationDelay: '-1.4s' }}
          />
          <div
            className="absolute top-[64%] left-[15%] w-2 h-2 rounded-full bg-sky-300/50 animate-bm-twinkle"
            style={{ animationDelay: '-2.6s' }}
          />
          <div
            className="absolute bottom-[28%] right-[24%] w-2.5 h-2.5 rounded-sm bg-pink-400/40 -rotate-12 animate-bm-drift-b"
            style={{ animationDelay: '-5s' }}
          />
          <div
            className="absolute bottom-[10%] left-[48%] w-1.5 h-1.5 rounded-full bg-amber-200/60 animate-bm-twinkle"
            style={{ animationDelay: '-0.8s' }}
          />
        </>
      )}
    </div>
  );
});
