import React, { useEffect } from 'react';
import { BlockMasterLogo } from '../../components/Branding/BlockMasterLogo';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onFinish();
    }, 1150);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="animate-place-pop">
        <BlockMasterLogo showTagline />
      </div>

      <div className="mt-10 w-48 h-2 rounded-full bg-indigo-950/90 border border-indigo-400/30 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 via-purple-400 to-amber-400 rounded-full transition-all duration-1000 ease-out"
          style={{ width: '100%' }}
        />
      </div>
    </div>
  );
};
