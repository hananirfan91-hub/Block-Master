import { BlockColorId, ThemeItem } from '../../types/game';

export const BLOCK_THEMES: ThemeItem[] = [
  {
    id: 'cosmic_arcade',
    category: 'blocks',
    name: 'Cosmic Arcade',
    description: 'Default glossy 3D jewel blocks from BLOCK MASTER.',
    cost: 0,
    previewColors: ['#14b8a6', '#2f7cf6', '#9b4dff', '#f97316', '#f43f5e', '#facc15', '#22c55e'],
    blockPalette: {
      cyan: { main: '#18b9a6', light: '#6ef0dd', dark: '#0c7c71' },
      blue: { main: '#2f7cf6', light: '#8ec5ff', dark: '#1746b3' },
      purple: { main: '#9b4dff', light: '#ddb6ff', dark: '#6219b8' },
      pink: { main: '#f97316', light: '#fdba74', dark: '#c2410c' },
      red: { main: '#f43f5e', light: '#fda4af', dark: '#be123c' },
      amber: { main: '#facc15', light: '#fef08a', dark: '#b45309' },
      green: { main: '#22c55e', light: '#86efac', dark: '#15803d' },
    },
  },
  {
    id: 'prism_candy',
    category: 'blocks',
    name: 'Prism Candy',
    description: 'Vibrant pastel neon tones with crisp highlights.',
    cost: 500,
    previewColors: ['#38bdf8', '#c084fc', '#fb7185', '#fbbf24', '#34d399', '#818cf8'],
    blockPalette: {
      cyan: { main: '#38bdf8', light: '#bae6fd', dark: '#0284c7' },
      blue: { main: '#818cf8', light: '#c7d2fe', dark: '#4f46e5' },
      purple: { main: '#c084fc', light: '#e9d5ff', dark: '#9333ea' },
      pink: { main: '#fb7185', light: '#fecdd3', dark: '#e11d48' },
      red: { main: '#f97316', light: '#fed7aa', dark: '#c2410c' },
      amber: { main: '#fbbf24', light: '#fef08a', dark: '#d97706' },
      green: { main: '#34d399', light: '#a7f3d0', dark: '#059669' },
    },
  },
  {
    id: 'royal_gold',
    category: 'blocks',
    name: 'Royal Gemstones',
    description: 'Deep jewel tones inspired by royal crowns.',
    cost: 800,
    previewColors: ['#0ea5e9', '#6366f1', '#d946ef', '#eab308', '#10b981', '#dc2626'],
    blockPalette: {
      cyan: { main: '#0284c7', light: '#7dd3fc', dark: '#075985' },
      blue: { main: '#4f46e5', light: '#a5b4fc', dark: '#312e81' },
      purple: { main: '#a21caf', light: '#f0abfc', dark: '#701a75' },
      pink: { main: '#db2777', light: '#f472b6', dark: '#9d174d' },
      red: { main: '#dc2626', light: '#f87171', dark: '#991b1b' },
      amber: { main: '#eab308', light: '#fef08a', dark: '#a16207' },
      green: { main: '#10b981', light: '#6ee7b7', dark: '#047857' },
    },
  },
  {
    id: 'sunset_ember',
    category: 'blocks',
    name: 'Sunset Ember',
    description: 'Warm amber, coral, and twilight violet blocks.',
    cost: 1000,
    previewColors: ['#fb923c', '#f43f5e', '#a855f7', '#facc15', '#14b8a6', '#3b82f6'],
    blockPalette: {
      cyan: { main: '#14b8a6', light: '#99f6e4', dark: '#0f766e' },
      blue: { main: '#6366f1', light: '#a5b4fc', dark: '#3730a3' },
      purple: { main: '#9333ea', light: '#d8b4fe', dark: '#581c87' },
      pink: { main: '#f43f5e', light: '#fda4af', dark: '#be123c' },
      red: { main: '#ea580c', light: '#fdba74', dark: '#9a3412' },
      amber: { main: '#facc15', light: '#fef9c3', dark: '#ca8a04' },
      green: { main: '#84cc16', light: '#d9f99d', dark: '#4d7c0f' },
    },
  },
];

export const BACKGROUND_THEMES: ThemeItem[] = [
  {
    id: 'cosmic_indigo',
    category: 'backgrounds',
    name: 'Cosmic Indigo',
    description: 'Signature deep navy and royal violet arena.',
    cost: 0,
    previewColors: ['#0b0e2e', '#1a1654', '#4f6ef7'],
    bgGradient: 'linear-gradient(165deg, #090c2b 0%, #15144a 45%, #1e185f 80%, #0d1038 100%)',
    boardBg: '#140f33',
    emptyCellBg: '#271e50',
    borderGlow: 'rgba(136, 118, 224, 0.34)',
  },
  {
    id: 'midnight_aurora',
    category: 'backgrounds',
    name: 'Midnight Aurora',
    description: 'Deep teal-indigo sky with crisp cyan grid glow.',
    cost: 600,
    previewColors: ['#07192f', '#0d2c4b', '#22d3ee'],
    bgGradient: 'linear-gradient(165deg, #061326 0%, #0b2442 50%, #103254 85%, #07192f 100%)',
    boardBg: '#07172b',
    emptyCellBg: '#122c4c',
    borderGlow: 'rgba(56, 189, 248, 0.45)',
  },
  {
    id: 'velvet_nebula',
    category: 'backgrounds',
    name: 'Velvet Nebula',
    description: 'Rich plum-violet backdrop with warm gold rim.',
    cost: 900,
    previewColors: ['#1b0a33', '#2e1054', '#c084fc'],
    bgGradient: 'linear-gradient(165deg, #16092b 0%, #2a114f 50%, #3a1769 85%, #190b30 100%)',
    boardBg: '#140829',
    emptyCellBg: '#27154a',
    borderGlow: 'rgba(192, 132, 252, 0.45)',
  },
  {
    id: 'obsidian_vault',
    category: 'backgrounds',
    name: 'Obsidian Vault',
    description: 'Sleek dark slate arena with amber accents.',
    cost: 1200,
    previewColors: ['#0c101c', '#181f33', '#f59e0b'],
    bgGradient: 'linear-gradient(165deg, #090d16 0%, #151c2e 50%, #1d253b 85%, #0b0f1a 100%)',
    boardBg: '#0b0f1b',
    emptyCellBg: '#1b243b',
    borderGlow: 'rgba(245, 158, 11, 0.4)',
  },
];

export const ALL_THEMES: ThemeItem[] = [...BLOCK_THEMES, ...BACKGROUND_THEMES];

export function getBlockPalette(themeId: string): Record<BlockColorId, { main: string; light: string; dark: string }> {
  const found = BLOCK_THEMES.find((t) => t.id === themeId) ?? BLOCK_THEMES[0];
  return found.blockPalette!;
}

export function getBackgroundTheme(themeId: string): ThemeItem {
  return BACKGROUND_THEMES.find((t) => t.id === themeId) ?? BACKGROUND_THEMES[0];
}
