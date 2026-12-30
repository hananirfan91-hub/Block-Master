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

const CHRISTMAS_TREE_SRC = '/assets/christmas_tree.webp';

const SNOWFLAKES: ReadonlyArray<{
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  drift: string;
  desktopOnly?: boolean;
}> = [
  { left: '3%', size: 3.5, opacity: 0.58, duration: '11s', delay: '-1s', drift: '16px' },
  { left: '9%', size: 2.5, opacity: 0.42, duration: '14.5s', delay: '-6s', drift: '-12px' },
  { left: '15%', size: 4, opacity: 0.62, duration: '9.8s', delay: '-3s', drift: '18px' },
  { left: '21%', size: 2.5, opacity: 0.38, duration: '15.2s', delay: '-9s', drift: '-16px' },
  { left: '28%', size: 3, opacity: 0.5, duration: '12.4s', delay: '-4s', drift: '14px' },
  { left: '35%', size: 2.5, opacity: 0.44, duration: '13.8s', delay: '-11s', drift: '-14px' },
  { left: '43%', size: 4, opacity: 0.56, duration: '10.8s', delay: '-2s', drift: '18px' },
  { left: '50%', size: 2.5, opacity: 0.4, duration: '14.8s', delay: '-7s', drift: '-10px' },
  { left: '57%', size: 3.5, opacity: 0.55, duration: '11.8s', delay: '-5s', drift: '15px' },
  { left: '64%', size: 2.5, opacity: 0.44, duration: '13.2s', delay: '-10s', drift: '-16px' },
  { left: '72%', size: 4, opacity: 0.6, duration: '10.2s', delay: '-1.5s', drift: '14px' },
  { left: '79%', size: 2.5, opacity: 0.38, duration: '16s', delay: '-8s', drift: '-12px' },
  { left: '85%', size: 3.5, opacity: 0.54, duration: '12.6s', delay: '-4.5s', drift: '16px' },
  { left: '91%', size: 2.5, opacity: 0.46, duration: '14s', delay: '-12s', drift: '-14px' },
  { left: '96%', size: 3, opacity: 0.5, duration: '11.4s', delay: '-3.5s', drift: '-12px' },
  { left: '6%', size: 2, opacity: 0.34, duration: '16.5s', delay: '-13s', drift: '10px' },
  { left: '38%', size: 2, opacity: 0.35, duration: '17s', delay: '-6.5s', drift: '-12px' },
  { left: '68%', size: 2, opacity: 0.38, duration: '15.5s', delay: '-2.5s', drift: '12px' },
  { left: '12%', size: 3, opacity: 0.45, duration: '13.4s', delay: '-8.5s', drift: '14px', desktopOnly: true },
  { left: '24%', size: 3.5, opacity: 0.48, duration: '12.2s', delay: '-7.5s', drift: '18px', desktopOnly: true },
  { left: '47%', size: 3, opacity: 0.42, duration: '14.2s', delay: '-5.5s', drift: '-12px', desktopOnly: true },
  { left: '61%', size: 4, opacity: 0.52, duration: '11.2s', delay: '-3.8s', drift: '-16px', desktopOnly: true },
  { left: '76%', size: 3.5, opacity: 0.46, duration: '13.2s', delay: '-11.5s', drift: '14px', desktopOnly: true },
  { left: '88%', size: 3, opacity: 0.42, duration: '15s', delay: '-9.5s', drift: '-14px', desktopOnly: true },
];

export const FloatingBlocksBackdrop: React.FC<{ paused?: boolean }> = React.memo(({ paused = false }) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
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

      {/* Lightweight pure-CSS GPU-composited snowfall strictly behind the opaque 8x8 grid */}
      <div className="absolute inset-0 overflow-hidden">
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className={`absolute -top-3 rounded-full bg-white animate-bm-snow ${
              flake.desktopOnly ? 'hidden sm:block' : ''
            }`}
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              ['--snow-drift' as string]: flake.drift,
            }}
          />
        ))}
      </div>

      {/* Subtle soft winter ground glow along the bottom behind the realistic Christmas trees */}
      <div
        className="absolute inset-x-0 bottom-0 h-20 sm:h-28"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(226,238,255,0.06) 62%, rgba(226,238,255,0.14) 100%)',
        }}
      />

      {/* Realistic snow-dusted pine Christmas trees framing the theme backdrop */}
      <img
        src={CHRISTMAS_TREE_SRC}
        alt=""
        decoding="async"
        draggable={false}
        className={`absolute -bottom-2 -left-6 sm:left-1 lg:left-6 h-[185px] sm:h-[250px] lg:h-[315px] w-auto select-none pointer-events-none transition-opacity duration-300 ${
          paused ? 'opacity-50' : 'opacity-85'
        }`}
      />
      <img
        src={CHRISTMAS_TREE_SRC}
        alt=""
        decoding="async"
        draggable={false}
        className={`absolute -bottom-2 -right-6 sm:right-1 lg:right-6 h-[170px] sm:h-[235px] lg:h-[295px] w-auto select-none pointer-events-none scale-x-[-1] transition-opacity duration-300 ${
          paused ? 'opacity-45' : 'opacity-80'
        }`}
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
          {/* Occasional subtle winter sparkles (GPU opacity/transform only, strictly behind UI) */}
          <span
            className="absolute top-[16%] left-[31%] w-1.5 h-1.5 rotate-45 bg-sky-100/70 animate-bm-twinkle"
            style={{ animationDuration: '4.6s', animationDelay: '-1.9s' }}
          />
          <span
            className="absolute top-[29%] right-[12%] w-2 h-2 rotate-45 bg-white/65 animate-bm-twinkle"
            style={{ animationDuration: '5.2s', animationDelay: '-3.1s' }}
          />
          <span
            className="absolute top-[56%] left-[9%] w-1.5 h-1.5 rotate-45 bg-sky-200/60 animate-bm-twinkle"
            style={{ animationDuration: '4.9s', animationDelay: '-0.6s' }}
          />
          <span
            className="absolute bottom-[24%] right-[14%] w-1.5 h-1.5 rotate-45 bg-amber-200/65 animate-bm-twinkle"
            style={{ animationDuration: '5.4s', animationDelay: '-2.7s' }}
          />
        </>
      )}
    </div>
  );
});
