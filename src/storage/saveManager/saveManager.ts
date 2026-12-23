import { PersistedSaveData } from '../../types/game';
import { idbDelete, idbGet, idbSet } from '../database/indexedDb';

export const SAVE_SCHEMA_VERSION = 3;
const LS_BACKUP_KEY = 'block_master_backup_v1';

export function createDefaultSaveData(): PersistedSaveData {
  return {
    version: SAVE_SCHEMA_VERSION,
    coins: 250,
    xp: 0,
    unlockedThemes: ['cosmic_arcade', 'cosmic_indigo'],
    unlockedAchievements: [],
    claimedAchievements: [],
    highestUnlockedLevel: 1,
    levelProgress: {},
    dailyCompletedDates: {},
    stats: {
      gamesPlayed: 0,
      classicBestScore: 0,
      totalLinesCleared: 0,
      totalLevelsCompleted: 0,
      totalCoinsEarned: 250,
      totalPlaytimeSeconds: 0,
      totalCombos: 0,
      highestComboLines: 0,
      bestStreak: 0,
      dailyChallengesCompleted: 0,
    },
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      vibrationEnabled: true,
      reducedMotion: false,
      language: 'en',
      activeBlockThemeId: 'cosmic_arcade',
      activeBgThemeId: 'cosmic_indigo',
    },
    activeSession: null,
    lastSavedAt: Date.now(),
  };
}

/**
 * Validates and migrates loaded save objects so corrupted or older-schema data
 * recovers cleanly without losing valid player progress.
 */
export function validateAndMigrateSaveData(raw: unknown): PersistedSaveData {
  const fallback = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return fallback;

  const data = raw as Partial<PersistedSaveData>;
  const prevVersion = typeof data.version === 'number' ? data.version : 0;

  const safeNumber = (v: unknown, def: number, min = 0): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= min ? v : def;

  const safeString = (v: unknown, def: string): string =>
    typeof v === 'string' && v.trim().length > 0 ? v.slice(0, 32) : def;

  const safeStringArray = (v: unknown, required: string[]): string[] => {
    const base = Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    return Array.from(new Set([...required, ...base]));
  };

  const settings = (data.settings ?? {}) as Partial<PersistedSaveData['settings']>;
  const stats = (data.stats ?? {}) as Partial<PersistedSaveData['stats']>;

  // Safely validate activeSession grid shape for the 8x8 board upgrade.
  // Legacy 10x10 active boards are safely closed without touching scores, coins,
  // unlocked levels, levelProgress, achievements, or settings.
  let validSession = null;
  if (
    data.activeSession &&
    typeof data.activeSession === 'object' &&
    Array.isArray(data.activeSession.board) &&
    data.activeSession.board.length === 8 &&
    data.activeSession.board.every((row) => Array.isArray(row) && row.length === 8) &&
    Array.isArray(data.activeSession.tray)
  ) {
    validSession = data.activeSession;
  }

  return {
    version: SAVE_SCHEMA_VERSION,
    coins: safeNumber(data.coins, fallback.coins),
    xp: safeNumber(data.xp, fallback.xp),
    unlockedThemes: safeStringArray(data.unlockedThemes, ['cosmic_arcade', 'cosmic_indigo']),
    unlockedAchievements: safeStringArray(data.unlockedAchievements, []),
    claimedAchievements: safeStringArray(data.claimedAchievements, []),
    highestUnlockedLevel: Math.max(
      1,
      Math.min(6000, Math.floor(safeNumber(data.highestUnlockedLevel, 1, 1)))
    ),
    levelProgress:
      data.levelProgress && typeof data.levelProgress === 'object' ? data.levelProgress : {},
    dailyCompletedDates:
      data.dailyCompletedDates && typeof data.dailyCompletedDates === 'object'
        ? data.dailyCompletedDates
        : {},
    stats: {
      gamesPlayed: safeNumber(stats.gamesPlayed, 0),
      classicBestScore: safeNumber(stats.classicBestScore, 0),
      totalLinesCleared: safeNumber(stats.totalLinesCleared, 0),
      totalLevelsCompleted: safeNumber(stats.totalLevelsCompleted, 0),
      totalCoinsEarned: safeNumber(stats.totalCoinsEarned, 250),
      totalPlaytimeSeconds: safeNumber(stats.totalPlaytimeSeconds, 0),
      totalCombos: safeNumber(stats.totalCombos, 0),
      highestComboLines: safeNumber(stats.highestComboLines, 0),
      bestStreak: safeNumber(stats.bestStreak, 0),
      dailyChallengesCompleted: safeNumber(stats.dailyChallengesCompleted, 0),
    },
    settings: {
      soundEnabled:
        typeof settings.soundEnabled === 'boolean' ? settings.soundEnabled : true,
      musicEnabled:
        prevVersion < 2
          ? true
          : typeof settings.musicEnabled === 'boolean'
          ? settings.musicEnabled
          : true,
      vibrationEnabled:
        typeof settings.vibrationEnabled === 'boolean' ? settings.vibrationEnabled : true,
      reducedMotion:
        typeof settings.reducedMotion === 'boolean' ? settings.reducedMotion : false,
      language:
        settings.language === 'es' ||
        settings.language === 'fr' ||
        settings.language === 'de'
          ? settings.language
          : 'en',
      activeBlockThemeId: safeString(settings.activeBlockThemeId, 'cosmic_arcade'),
      activeBgThemeId: safeString(settings.activeBgThemeId, 'cosmic_indigo'),
    },
    activeSession: validSession,
    lastSavedAt: safeNumber(data.lastSavedAt, Date.now()),
  };
}

export async function loadSaveData(): Promise<PersistedSaveData> {
  try {
    const idbData = await idbGet<unknown>();
    if (idbData) {
      const migrated = validateAndMigrateSaveData(idbData);
      return migrated;
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const lsRaw = localStorage.getItem(LS_BACKUP_KEY);
    if (lsRaw) {
      const parsed = JSON.parse(lsRaw);
      return validateAndMigrateSaveData(parsed);
    }
  } catch {
    // Ignore parse error
  }

  return createDefaultSaveData();
}

export async function persistSaveData(
  data: PersistedSaveData,
  options?: { syncMirror?: boolean }
): Promise<void> {
  const stamped: PersistedSaveData = {
    ...data,
    version: SAVE_SCHEMA_VERSION,
    lastSavedAt: Date.now(),
  };
  const syncMirror = options?.syncMirror ?? true;

  let idbOk = false;
  try {
    await idbSet(stamped);
    idbOk = true;
  } catch {
    idbOk = false;
  }

  if (syncMirror || !idbOk) {
    try {
      localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(stamped));
    } catch {
      // Quota fallback
    }
  }
}

export async function resetAllSaveData(): Promise<PersistedSaveData> {
  const fresh = createDefaultSaveData();
  try {
    localStorage.removeItem(LS_BACKUP_KEY);
  } catch {
    // Ignore
  }
  try {
    await idbDelete();
  } catch {
    // Ignore
  }
  await persistSaveData(fresh);
  return fresh;
}
