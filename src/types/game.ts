export type BlockColorId =
  | 'cyan'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'red'
  | 'amber'
  | 'green';

export interface CellData {
  filled: boolean;
  color: BlockColorId | null;
  justPlaced?: boolean;
  clearing?: boolean;
}

export type BoardGrid = CellData[][];

export interface BlockShape {
  id: string;
  name: string;
  matrix: number[][]; // 1 = occupied, 0 = empty
  weight: number;
  tier: 'basic' | 'standard' | 'advanced';
  cellCount: number;
}

export interface PieceInstance {
  uid: string;
  shape: BlockShape;
  color: BlockColorId;
  used: boolean;
}

export type GameMode = 'classic' | 'campaign' | 'daily';

export type ScreenId =
  | 'splash'
  | 'home'
  | 'classic'
  | 'campaign'
  | 'level'
  | 'daily'
  | 'shop'
  | 'achievements'
  | 'settings'
  | 'howtoplay'
  | 'privacy'
  | 'terms';

export type ObjectiveType = 'SCORE' | 'LINES' | 'COMBO' | 'CLEAR_PREFILLED';

export interface LevelObjective {
  type: ObjectiveType;
  targetScore: number;
  targetLines: number;
  targetCombos: number; // e.g., multi-line clears (2+ lines at once)
  description: string;
}

export interface CampaignLevelConfig {
  levelId: number; // 1..6000
  chapter: number; // 1..60
  levelInChapter: number; // 1..100
  title: string;
  lessonTag: string;
  difficultyScore: number; // Level 1 = 10.0, Level 100 >= 12.4
  objective: LevelObjective;
  moveLimit: number | null; // null = no move limit
  prefilledCells: Array<{ r: number; c: number; color: BlockColorId }>;
  rewardCoins: number;
  rewardXp: number;
  seed: number;
  signature: string;
}

export interface DailyChallengeConfig {
  dateKey: string; // YYYY-MM-DD local
  title: string;
  objective: LevelObjective;
  moveLimit: number | null;
  prefilledCells: Array<{ r: number; c: number; color: BlockColorId }>;
  rewardCoins: number;
  rewardXp: number;
  seed: number;
}

export interface HintRecommendation {
  pieceIndex: number;
  row: number;
  col: number;
  score: number;
  expectedLinesCleared: number;
  reason: string;
}

export interface MoveUndoSnapshot {
  board: BoardGrid;
  tray: PieceInstance[];
  score: number;
  linesCleared: number;
  combosAchieved: number;
  streak: number;
  movesUsed: number;
  prefilledRemaining: number;
}

export interface ActiveGameState {
  mode: GameMode;
  levelId?: number;
  dailyDateKey?: string;
  board: BoardGrid;
  tray: PieceInstance[];
  score: number;
  linesCleared: number;
  combosAchieved: number;
  streak: number;
  movesUsed: number;
  hintsRemaining: number;
  undoSnapshot: MoveUndoSnapshot | null;
  rngState: number;
  startedAt: number;
  startingBestScore?: number;
}

export interface LevelProgress {
  completed: boolean;
  stars: number; // 0..3
  bestScore: number;
}

export interface PlayerStats {
  gamesPlayed: number;
  classicBestScore: number;
  totalLinesCleared: number;
  totalLevelsCompleted: number;
  totalCoinsEarned: number;
  totalPlaytimeSeconds: number;
  totalCombos: number;
  highestComboLines: number;
  bestStreak?: number;
  dailyChallengesCompleted: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  reducedMotion: boolean;
  language: 'en' | 'es' | 'fr' | 'de';
  activeBlockThemeId: string;
  activeBgThemeId: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  icon: 'trophy' | 'star' | 'flame' | 'zap' | 'crown' | 'layers' | 'calendar' | 'award';
  target: number;
  getValue: (state: PersistedSaveData) => number;
}

export interface ThemeItem {
  id: string;
  category: 'blocks' | 'backgrounds';
  name: string;
  description: string;
  cost: number;
  previewColors: string[];
  bgGradient?: string;
  boardBg?: string;
  emptyCellBg?: string;
  borderGlow?: string;
  blockPalette?: Record<BlockColorId, { main: string; light: string; dark: string }>;
}

export interface PersistedSaveData {
  version: number;
  coins: number;
  xp: number;
  unlockedThemes: string[];
  unlockedAchievements: string[];
  claimedAchievements: string[];
  highestUnlockedLevel: number; // 1..6000
  levelProgress: Record<number, LevelProgress>;
  dailyCompletedDates: Record<string, { score: number; stars: number; completedAt: number }>;
  stats: PlayerStats;
  settings: GameSettings;
  activeSession: ActiveGameState | null;
  lastSavedAt: number;
}
