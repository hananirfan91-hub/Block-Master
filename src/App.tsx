import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen as CapSplash } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  Award,
  Calendar,
  Map,
  Palette,
  Play,
  Settings,
  Trophy,
} from 'lucide-react';
import {
  BlockMasterLogo,
  FloatingBlocksBackdrop,
} from './components/Branding/BlockMasterLogo';
import { ConfirmModal } from './components/Modals/ConfirmModal';
import {
  markNewYear2027PopupSeen,
  NewYear2027Modal,
  shouldShowNewYear2027Popup,
} from './components/Modals/NewYear2027Modal';
import { createEmptyBoard } from './game/board/boardLogic';
import { createInitialDailySession, getLocalDateKey } from './game/levels/dailyChallenge';
import { createInitialCampaignSession } from './game/levels/levelGenerator';
import { generateBalancedTray } from './game/pieces/blockShapes';
import { evaluateNewAchievements } from './game/rewards/rewardsSystem';
import { getBackgroundTheme } from './game/themes/themesCatalog';
import { AchievementsScreen } from './screens/Achievements/AchievementsScreen';
import { CampaignScreen } from './screens/CampaignScreen/CampaignScreen';
import { DailyChallengeScreen } from './screens/DailyChallenge/DailyChallengeScreen';
import { GamePlayScreen } from './screens/GameScreen/GamePlayScreen';
import { HomeScreen } from './screens/HomeScreen/HomeScreen';
import { HowToPlayScreen } from './screens/HowToPlay/HowToPlayScreen';
import { LegalScreen } from './screens/Legal/LegalScreen';
import { SettingsScreen } from './screens/Settings/SettingsScreen';
import { SplashScreen } from './screens/SplashScreen/SplashScreen';
import { ThemeShopScreen } from './screens/ThemeShop/ThemeShopScreen';
import {
  createDefaultSaveData,
  loadSaveData,
  persistSaveData,
  resetAllSaveData,
} from './storage/saveManager/saveManager';
import {
  ActiveGameState,
  GameSettings,
  PersistedSaveData,
  ScreenId,
  ThemeItem,
} from './types/game';
import { soundEngine } from './utils/audio';
import { hapticsManager } from './utils/haptics';

function createClassicSession(startingBestScore = 0): ActiveGameState {
  const board = createEmptyBoard();
  const seed = (Date.now() ^ 0x9e3779b9) >>> 0 || 12345;
  const { tray, nextRngState } = generateBalancedTray(board, seed, {
    moveIndex: 0,
  });
  return {
    mode: 'classic',
    board,
    tray,
    score: 0,
    linesCleared: 0,
    combosAchieved: 0,
    streak: 0,
    movesUsed: 0,
    hintsRemaining: 3,
    undoSnapshot: null,
    rngState: nextRngState,
    startedAt: Date.now(),
    startingBestScore,
  };
}

export default function App() {
  const [save, setSave] = useState<PersistedSaveData>(() =>
    createDefaultSaveData()
  );
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [prevScreen, setPrevScreen] = useState<ScreenId>('home');
  const [activeSession, setActiveSession] = useState<ActiveGameState | null>(
    null
  );
  const [isPaused, setIsPaused] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [newYearOpen, setNewYearOpen] = useState(false);
  const [achievementToast, setAchievementToast] = useState<string | null>(null);

  // Hydrate persistent state from IndexedDB / localStorage on startup
  useEffect(() => {
    let mounted = true;
    loadSaveData().then((loaded) => {
      if (!mounted) return;
      setSave(loaded);
      setActiveSession(loaded.activeSession);
      setHydrated(true);
    });

    // Configure Capacitor Android status bar & splash screen gracefully
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#0b0e2e' }).catch(() => {});
    CapSplash.hide().catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  // Keep audio, haptics, and reduced-motion preferences synced
  useEffect(() => {
    soundEngine.setSoundEnabled(save.settings.soundEnabled);
    soundEngine.setMusicEnabled(save.settings.musicEnabled);
    hapticsManager.setEnabled(save.settings.vibrationEnabled);
    document.documentElement.classList.toggle(
      'reduced-motion',
      save.settings.reducedMotion
    );
  }, [save.settings]);

  const latestSaveRef = useRef(save);
  latestSaveRef.current = save;
  const saveTimerRef = useRef<number | null>(null);

  // Auto-persist save data after hydration (async IDB debounced during active play; full mirror on run finish/clear)
  useEffect(() => {
    if (!hydrated) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    if (!save.activeSession) {
      persistSaveData(save, { syncMirror: true });
      return;
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      persistSaveData(latestSaveRef.current, { syncMirror: false });
    }, 1200);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [save, hydrated]);

  // Flush save immediately (with localStorage mirror) on app interruption / backgrounding
  useEffect(() => {
    if (!hydrated) return;
    const handleBackground = () => {
      if (document.visibilityState === 'hidden') {
        if (saveTimerRef.current !== null) {
          window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        persistSaveData(latestSaveRef.current, { syncMirror: true });
      }
    };
    document.addEventListener('visibilitychange', handleBackground);
    window.addEventListener('pagehide', handleBackground);
    return () => {
      document.removeEventListener('visibilitychange', handleBackground);
      window.removeEventListener('pagehide', handleBackground);
    };
  }, [hydrated]);

  const navigateTo = useCallback(
    (next: ScreenId) => {
      soundEngine.playClick();
      setPrevScreen(screen);
      setScreen(next);
    },
    [screen]
  );

  // Android Hardware Back Button handling
  useEffect(() => {
    const listenerPromise = CapApp.addListener('backButton', () => {
      if (screen === 'splash') return;

      if (newYearOpen) {
        markNewYear2027PopupSeen();
        setNewYearOpen(false);
        return;
      }

      if (screen === 'classic' || screen === 'level') {
        setIsPaused((prev) => !prev);
        return;
      }

      if (screen === 'achievements') {
        setScreen('home');
        return;
      }

      if (screen === 'howtoplay' || screen === 'privacy' || screen === 'terms') {
        setScreen(prevScreen === 'settings' ? 'settings' : 'home');
        return;
      }

      if (screen !== 'home') {
        setScreen('home');
        return;
      }

      setExitConfirmOpen(true);
    });

    return () => {
      listenerPromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, [screen, prevScreen, newYearOpen]);

  const commitSaveWithAchievements = useCallback((next: PersistedSaveData) => {
    const { newlyUnlockedIds, bonusCoins } = evaluateNewAchievements(next);
    if (newlyUnlockedIds.length > 0) {
      const updated: PersistedSaveData = {
        ...next,
        coins: next.coins + bonusCoins,
        unlockedAchievements: Array.from(
          new Set([...next.unlockedAchievements, ...newlyUnlockedIds])
        ),
        stats: {
          ...next.stats,
          totalCoinsEarned: next.stats.totalCoinsEarned + bonusCoins,
        },
      };
      setAchievementToast(
        `Achievement Unlocked! +${bonusCoins} Coins`
      );
      window.setTimeout(() => setAchievementToast(null), 3200);
      setSave(updated);
    } else {
      setSave(next);
    }
  }, []);

  const handleStartClassic = () => {
    soundEngine.playClick();
    const fresh = createClassicSession(save.stats.classicBestScore);
    setActiveSession(fresh);
    setIsPaused(false);
    setSave((prev) => ({ ...prev, activeSession: fresh }));
    setScreen('classic');
  };

  const handleResumeActive = () => {
    if (!save.activeSession) {
      handleStartClassic();
      return;
    }
    soundEngine.playClick();
    setActiveSession(save.activeSession);
    setIsPaused(false);
    setScreen(save.activeSession.mode === 'campaign' ? 'level' : 'classic');
  };

  const handleStartCampaignLevel = (levelId: number) => {
    soundEngine.playClick();
    const fresh = createInitialCampaignSession(levelId);
    setActiveSession(fresh);
    setIsPaused(false);
    setSave((prev) => ({ ...prev, activeSession: fresh }));
    setScreen('level');
  };

  const handleStartDailyChallenge = (dateKey: string) => {
    soundEngine.playClick();
    const fresh = createInitialDailySession(dateKey);
    setActiveSession(fresh);
    setIsPaused(false);
    setSave((prev) => ({ ...prev, activeSession: fresh }));
    setScreen('level');
  };

  const handleUpdateSession = useCallback((next: ActiveGameState | null) => {
    setActiveSession(next);
    setSave((prev) => {
      if (!next) {
        return { ...prev, activeSession: null };
      }

      // Dynamically remember & persist live Best Score mid-game
      let nextStats = prev.stats;
      if (next.mode === 'classic' && next.score > prev.stats.classicBestScore) {
        nextStats = {
          ...prev.stats,
          classicBestScore: next.score,
        };
      }

      let nextLevelProgress = prev.levelProgress;
      if (next.mode === 'campaign' && next.levelId) {
        const existingLevel = prev.levelProgress[next.levelId];
        if (next.score > (existingLevel?.bestScore ?? 0)) {
          nextLevelProgress = {
            ...prev.levelProgress,
            [next.levelId]: {
              completed: existingLevel?.completed ?? false,
              stars: existingLevel?.stars ?? 0,
              bestScore: next.score,
            },
          };
        }
      }

      let nextDailyCompleted = prev.dailyCompletedDates;
      if (next.mode === 'daily' && next.dailyDateKey) {
        const existingDaily = prev.dailyCompletedDates[next.dailyDateKey];
        if (existingDaily && next.score > existingDaily.score) {
          nextDailyCompleted = {
            ...prev.dailyCompletedDates,
            [next.dailyDateKey]: {
              ...existingDaily,
              score: next.score,
            },
          };
        }
      }

      return {
        ...prev,
        stats: nextStats,
        levelProgress: nextLevelProgress,
        dailyCompletedDates: nextDailyCompleted,
        activeSession: next,
      };
    });
  }, []);

  const handleRecordRunCompletion = useCallback(
    (payload: {
      mode: ActiveGameState['mode'];
      score: number;
      linesCleared: number;
      combosAchieved: number;
      highestComboLines: number;
      bestStreak: number;
      playtimeSeconds: number;
      coinsEarned: number;
      xpEarned: number;
      levelId?: number;
      stars?: number;
      dailyDateKey?: string;
      won: boolean;
    }) => {
      setSave((prev) => {
        const nextLevelProgress = { ...prev.levelProgress };
        let nextHighestUnlocked = prev.highestUnlockedLevel;
        let nextLevelsCompletedCount = prev.stats.totalLevelsCompleted;

        if (payload.mode === 'campaign' && payload.won && payload.levelId) {
          const existing = nextLevelProgress[payload.levelId];
          if (!existing?.completed) {
            nextLevelsCompletedCount++;
          }
          nextLevelProgress[payload.levelId] = {
            completed: true,
            stars: Math.max(existing?.stars ?? 0, payload.stars ?? 1),
            bestScore: Math.max(existing?.bestScore ?? 0, payload.score),
          };
          if (payload.levelId >= nextHighestUnlocked && payload.levelId < 6000) {
            nextHighestUnlocked = payload.levelId + 1;
          }
        }

        const nextDailyCompleted = { ...prev.dailyCompletedDates };
        let nextDailyCount = prev.stats.dailyChallengesCompleted;
        if (payload.mode === 'daily' && payload.won && payload.dailyDateKey) {
          if (!nextDailyCompleted[payload.dailyDateKey]) {
            nextDailyCount++;
          }
          nextDailyCompleted[payload.dailyDateKey] = {
            score: Math.max(
              nextDailyCompleted[payload.dailyDateKey]?.score ?? 0,
              payload.score
            ),
            stars: 3,
            completedAt: Date.now(),
          };
        }

        const draft: PersistedSaveData = {
          ...prev,
          coins: prev.coins + payload.coinsEarned,
          xp: prev.xp + payload.xpEarned,
          highestUnlockedLevel: nextHighestUnlocked,
          levelProgress: nextLevelProgress,
          dailyCompletedDates: nextDailyCompleted,
          activeSession: null,
          stats: {
            ...prev.stats,
            gamesPlayed: prev.stats.gamesPlayed + 1,
            classicBestScore:
              payload.mode === 'classic'
                ? Math.max(prev.stats.classicBestScore, payload.score)
                : prev.stats.classicBestScore,
            totalLinesCleared:
              prev.stats.totalLinesCleared + payload.linesCleared,
            totalLevelsCompleted: nextLevelsCompletedCount,
            totalCoinsEarned: prev.stats.totalCoinsEarned + payload.coinsEarned,
            totalPlaytimeSeconds:
              prev.stats.totalPlaytimeSeconds + payload.playtimeSeconds,
            totalCombos: prev.stats.totalCombos + payload.combosAchieved,
            highestComboLines: Math.max(
              prev.stats.highestComboLines,
              payload.highestComboLines
            ),
            bestStreak: Math.max(
              prev.stats.bestStreak ?? 0,
              payload.bestStreak
            ),
            dailyChallengesCompleted: nextDailyCount,
          },
        };

        const { newlyUnlockedIds, bonusCoins } = evaluateNewAchievements(draft);
        if (newlyUnlockedIds.length > 0) {
          setAchievementToast(`Achievement Unlocked! +${bonusCoins} Coins`);
          window.setTimeout(() => setAchievementToast(null), 3200);
          return {
            ...draft,
            coins: draft.coins + bonusCoins,
            unlockedAchievements: Array.from(
              new Set([...draft.unlockedAchievements, ...newlyUnlockedIds])
            ),
            stats: {
              ...draft.stats,
              totalCoinsEarned: draft.stats.totalCoinsEarned + bonusCoins,
            },
          };
        }
        return draft;
      });
    },
    []
  );

  const handleRestartSession = useCallback(() => {
    if (!activeSession) {
      handleStartClassic();
      return;
    }
    if (activeSession.mode === 'campaign' && activeSession.levelId) {
      handleStartCampaignLevel(activeSession.levelId);
    } else if (activeSession.mode === 'daily') {
      handleStartDailyChallenge(
        activeSession.dailyDateKey ?? getLocalDateKey()
      );
    } else {
      handleStartClassic();
    }
  }, [activeSession]);

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    soundEngine.playClick();
    setSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleUnlockTheme = (theme: ThemeItem) => {
    if (save.coins < theme.cost || save.unlockedThemes.includes(theme.id)) {
      soundEngine.playInvalid();
      return;
    }
    soundEngine.playWin();
    hapticsManager.success();
    const nextSettings =
      theme.category === 'blocks'
        ? { ...save.settings, activeBlockThemeId: theme.id }
        : { ...save.settings, activeBgThemeId: theme.id };
    commitSaveWithAchievements({
      ...save,
      coins: save.coins - theme.cost,
      unlockedThemes: [...save.unlockedThemes, theme.id],
      settings: nextSettings,
    });
  };

  const handleApplyTheme = (theme: ThemeItem) => {
    soundEngine.playClick();
    handleUpdateSettings(
      theme.category === 'blocks'
        ? { activeBlockThemeId: theme.id }
        : { activeBgThemeId: theme.id }
    );
  };

  const handleResetAllData = async () => {
    soundEngine.playClick();
    const fresh = await resetAllSaveData();
    setSave(fresh);
    setActiveSession(null);
    setScreen('home');
  };

  const handleSplashFinish = useCallback(() => {
    setScreen('home');
    if (shouldShowNewYear2027Popup()) {
      setNewYearOpen(true);
    }
  }, []);

  const handleNewYearPlay = useCallback(() => {
    markNewYear2027PopupSeen();
    setNewYearOpen(false);
    const currentSave = latestSaveRef.current;
    if (currentSave.activeSession) {
      setActiveSession(currentSave.activeSession);
      setIsPaused(false);
      setScreen(currentSave.activeSession.mode === 'campaign' ? 'level' : 'classic');
      return;
    }
    const fresh = createClassicSession(currentSave.stats.classicBestScore);
    setActiveSession(fresh);
    setIsPaused(false);
    setSave((prev) => ({ ...prev, activeSession: fresh }));
    setScreen('classic');
  }, []);

  const handleExitToHome = useCallback(() => {
    setIsPaused(false);
    setActiveSession(latestSaveRef.current.activeSession);
    persistSaveData(latestSaveRef.current, { syncMirror: true });
    setScreen('home');
  }, []);

  const handleToggleSound = useCallback(() => {
    soundEngine.playClick();
    setSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
    }));
  }, []);

  const bgTheme = getBackgroundTheme(save.settings.activeBgThemeId);

  const showDesktopSidebar = screen !== 'splash';

  return (
    <div
      className="h-full w-full relative overflow-hidden flex"
      style={{
        background: bgTheme.bgGradient,
        paddingTop: 'var(--safe-top)',
        paddingBottom: 'var(--safe-bottom)',
      }}
    >
      <FloatingBlocksBackdrop paused={screen === 'classic' || screen === 'level'} />

      {/* Desktop Layout Sidebar matching Reference "Desktop Layout Preview" (hidden on Android mobile) */}
      {showDesktopSidebar && (
        <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between p-5 border-r border-indigo-400/20 bg-[#0b0e2e]/65 backdrop-blur-md z-10">
          <div className="flex flex-col gap-6">
            <BlockMasterLogo compact />

            <nav className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleStartClassic}
                className="bm-btn-gold min-h-[46px] rounded-xl px-4 font-display font-black text-sm flex items-center gap-2.5"
              >
                <Play className="w-4 h-4 fill-[#1e1338]" />
                <span>Play Classic</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('home')}
                className={`min-h-[44px] rounded-xl px-3.5 font-display font-bold text-sm flex items-center gap-2.5 transition-colors ${
                  screen === 'home'
                    ? 'bg-purple-600 text-white'
                    : 'text-indigo-100/85 hover:bg-white/10'
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>Home</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('campaign')}
                className={`min-h-[44px] rounded-xl px-3.5 font-display font-bold text-sm flex items-center gap-2.5 transition-colors ${
                  screen === 'campaign' || (screen === 'level' && activeSession?.mode === 'campaign')
                    ? 'bg-purple-600 text-white'
                    : 'text-indigo-100/85 hover:bg-white/10'
                }`}
              >
                <Map className="w-4 h-4 text-cyan-300" />
                <span>Campaign (6,000)</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('daily')}
                className={`min-h-[44px] rounded-xl px-3.5 font-display font-bold text-sm flex items-center gap-2.5 transition-colors ${
                  screen === 'daily'
                    ? 'bg-purple-600 text-white'
                    : 'text-indigo-100/85 hover:bg-white/10'
                }`}
              >
                <Calendar className="w-4 h-4 text-sky-300" />
                <span>Daily Challenge</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('shop')}
                className={`min-h-[44px] rounded-xl px-3.5 font-display font-bold text-sm flex items-center gap-2.5 transition-colors ${
                  screen === 'shop'
                    ? 'bg-purple-600 text-white'
                    : 'text-indigo-100/85 hover:bg-white/10'
                }`}
              >
                <Palette className="w-4 h-4 text-pink-300" />
                <span>Theme Shop</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('achievements')}
                className={`min-h-[44px] rounded-xl px-3.5 font-display font-bold text-sm flex items-center gap-2.5 transition-colors ${
                  screen === 'achievements'
                    ? 'bg-purple-600 text-white'
                    : 'text-indigo-100/85 hover:bg-white/10'
                }`}
              >
                <Award className="w-4 h-4 text-amber-300" />
                <span>Stats &amp; Badges</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('settings')}
                className={`min-h-[44px] rounded-xl px-3.5 font-display font-bold text-sm flex items-center gap-2.5 transition-colors ${
                  screen === 'settings' ||
                  screen === 'howtoplay' ||
                  screen === 'privacy' ||
                  screen === 'terms'
                    ? 'bg-purple-600 text-white'
                    : 'text-indigo-100/85 hover:bg-white/10'
                }`}
              >
                <Settings className="w-4 h-4 text-indigo-300" />
                <span>Settings</span>
              </button>
            </nav>
          </div>

          <div className="rounded-2xl bg-[#14194a]/90 border border-indigo-400/25 p-3 text-xs text-indigo-200/85 flex items-center justify-between">
            <span>Coins</span>
            <span className="font-display font-black text-amber-300 text-base tabular-nums">
              {save.coins.toLocaleString()}
            </span>
          </div>
        </aside>
      )}

      {/* Main Active Viewport */}
      <main className="relative z-10 flex-1 h-full overflow-hidden">
        {screen === 'splash' && (
          <SplashScreen onFinish={handleSplashFinish} />
        )}

        {screen === 'home' && (
          <HomeScreen
            save={save}
            onNavigate={navigateTo}
            onStartClassic={handleStartClassic}
            onResumeActive={handleResumeActive}
            onQuickPlayCampaign={() =>
              handleStartCampaignLevel(save.highestUnlockedLevel)
            }
          />
        )}

        {(screen === 'classic' || screen === 'level') && activeSession && (
          <GamePlayScreen
            session={activeSession}
            save={save}
            isPaused={isPaused}
            onSetPaused={setIsPaused}
            onUpdateSession={handleUpdateSession}
            onRecordRunCompletion={handleRecordRunCompletion}
            onRestartSession={handleRestartSession}
            onNextLevel={handleStartCampaignLevel}
            onExitToHome={handleExitToHome}
            onToggleSound={handleToggleSound}
          />
        )}

        {screen === 'campaign' && (
          <CampaignScreen
            save={save}
            onBack={() => navigateTo('home')}
            onStartLevel={handleStartCampaignLevel}
          />
        )}

        {screen === 'daily' && (
          <DailyChallengeScreen
            save={save}
            onClose={() => navigateTo('home')}
            onStartDaily={handleStartDailyChallenge}
          />
        )}

        {screen === 'shop' && (
          <ThemeShopScreen
            save={save}
            onBack={() => navigateTo('home')}
            onUnlockTheme={handleUnlockTheme}
            onApplyTheme={handleApplyTheme}
          />
        )}

        {screen === 'achievements' && (
          <AchievementsScreen
            save={save}
            onBack={() => navigateTo('home')}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            save={save}
            onBack={() => navigateTo('home')}
            onUpdateSettings={handleUpdateSettings}
            onOpenThemeShop={() => navigateTo('shop')}
            onOpenHowToPlay={() => navigateTo('howtoplay')}
            onOpenPrivacyPolicy={() => navigateTo('privacy')}
            onOpenTerms={() => navigateTo('terms')}
            onResetGameData={handleResetAllData}
          />
        )}

        {screen === 'howtoplay' && (
          <HowToPlayScreen
            blockThemeId={save.settings.activeBlockThemeId}
            onBack={() =>
              navigateTo(prevScreen === 'settings' ? 'settings' : 'home')
            }
          />
        )}

        {(screen === 'privacy' || screen === 'terms') && (
          <LegalScreen
            key={screen}
            initialTab={screen}
            onBack={() => navigateTo('settings')}
          />
        )}
      </main>

      {/* Achievement Unlocked Banner */}
      {achievementToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#1e1338] font-display font-black text-sm shadow-xl flex items-center gap-2">
          <Award className="w-4 h-4 shrink-0" />
          <span>{achievementToast}</span>
        </div>
      )}

      {/* Seasonal New Year 2027 Celebration Popup (shows when game opens through Jan 7, 2027) */}
      {newYearOpen && (
        <NewYear2027Modal
          open={newYearOpen}
          onPlay={handleNewYearPlay}
          onClose={() => setNewYearOpen(false)}
        />
      )}

      {/* Android Exit Confirmation */}
      <ConfirmModal
        open={exitConfirmOpen}
        title="Exit BLOCK MASTER?"
        message="Your progress is saved locally on this device."
        confirmLabel="Exit App"
        onConfirm={() => {
          setExitConfirmOpen(false);
          CapApp.exitApp().catch(() => {});
        }}
        onCancel={() => setExitConfirmOpen(false)}
      />
    </div>
  );
}
