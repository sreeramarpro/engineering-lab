import type { ColorThemeId, ThemePreference } from '@/types/curriculum';

export interface PaletteSwatch {
  name: string;
  hex: string;
}

export interface SemanticColorTokens {
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgCode: string;
  bgHover: string;
  bgSelected: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  btnPrimaryBg: string;
  btnPrimaryFg: string;
  accent: string;
  accentFg: string;
  accentSecondary: string;
  accentMuted: string;
  progressTrack: string;
  progressFill: string;
  chart1: string;
  chart2: string;
  chart3: string;
  chart4: string;
  focusRing: string;
  codeText: string;
  codeMuted: string;
  codeKeyword: string;
  codeString: string;
  codeNumber: string;
  codeBuiltin: string;
  codeComment: string;
  codeHighlightBg: string;
  statusSuccess: string;
  statusSuccessBg: string;
  statusWarning: string;
  statusWarningBg: string;
  statusError: string;
  statusErrorBg: string;
  statusInfo: string;
  statusInfoBg: string;
  scrollbarTrack: string;
  scrollbarThumb: string;
}

export interface ThemeDefinition {
  id: ColorThemeId;
  name: string;
  personality: string;
  palette: readonly [
    PaletteSwatch,
    PaletteSwatch,
    PaletteSwatch,
    PaletteSwatch,
    PaletteSwatch,
  ];
  light: SemanticColorTokens;
  dark: SemanticColorTokens;
}

export const DEFAULT_COLOR_THEME: ColorThemeId = 'black-and-white';
export const DEFAULT_APPEARANCE_MODE: ThemePreference = 'dark';
export const COLOR_THEME_STORAGE_KEY = 'engineering-lab-color-theme';
export const APPEARANCE_STORAGE_KEY = 'color-scheme';

export const THEME_IDS: readonly ColorThemeId[] = [
  'midnight-observatory',
  'nordic-earth',
  'kyoto-after-rain',
  'mediterranean-studio',
  'electric-blueprint',
  'tokyo-nights',
  'miami-vice',
  'obsidian-gold',
  'monochrome-pop',
  'volcanic-ember',
  'blue-hour',
  'alpine-frost',
  'terracotta-bloom',
  'acid-theory',
  'retro-future',
  'desert-mirage',
  'northern-forest',
  'black-and-white',
  'abomination',
] as const;

export function isValidColorTheme(value: unknown): value is ColorThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

export function resolveColorTheme(value: unknown): ColorThemeId {
  return isValidColorTheme(value) ? value : DEFAULT_COLOR_THEME;
}

export function isValidAppearanceMode(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'light dark';
}

export function resolveAppearanceMode(value: unknown): ThemePreference {
  return isValidAppearanceMode(value) ? value : DEFAULT_APPEARANCE_MODE;
}

export function applyThemeRootAttributes(
  root: { dataset: { colorTheme?: string; appearance?: string } },
  appearance: unknown,
  colorTheme: unknown
): void {
  const resolvedAppearance = resolveAppearanceMode(appearance);
  root.dataset.colorTheme = resolveColorTheme(colorTheme);
  root.dataset.appearance = resolvedAppearance === 'light dark' ? 'system' : resolvedAppearance;
}

const SHARED_CODE_SYNTAX_DARK = {
  codeText: '#EDF2F7',
  codeMuted: '#94A3B8',
  codeKeyword: '#F8FAFC',
  codeString: '#CBD5E1',
  codeNumber: '#FDE68A',
  codeBuiltin: '#93C5FD',
  codeComment: '#7C8BA1',
  codeHighlightBg: 'rgba(255, 255, 255, 0.09)',
};

const SHARED_STATUS_LIGHT = {
  statusSuccess: '#15803D',
  statusSuccessBg: 'rgba(21, 128, 61, 0.09)',
  statusWarning: '#A16207',
  statusWarningBg: 'rgba(161, 98, 7, 0.1)',
  statusError: '#B91C1C',
  statusErrorBg: 'rgba(185, 28, 28, 0.09)',
  statusInfo: '#1D4ED8',
  statusInfoBg: 'rgba(29, 78, 216, 0.09)',
};

const SHARED_STATUS_DARK = {
  statusSuccess: '#4ADE80',
  statusSuccessBg: 'rgba(74, 222, 128, 0.12)',
  statusWarning: '#FBBF24',
  statusWarningBg: 'rgba(251, 191, 36, 0.12)',
  statusError: '#F87171',
  statusErrorBg: 'rgba(248, 113, 113, 0.14)',
  statusInfo: '#60A5FA',
  statusInfoBg: 'rgba(96, 165, 250, 0.14)',
};

const EXISTING_THEMES: Record<
  | 'midnight-observatory'
  | 'nordic-earth'
  | 'kyoto-after-rain'
  | 'mediterranean-studio'
  | 'electric-blueprint',
  ThemeDefinition
> = {
  'midnight-observatory': {
    id: 'midnight-observatory',
    name: 'Midnight Observatory',
    personality: 'Technical, atmospheric, sophisticated',
    palette: [
      { name: 'Deep navy', hex: '#111827' },
      { name: 'Slate', hex: '#263449' },
      { name: 'Steel blue', hex: '#52677D' },
      { name: 'Mist', hex: '#A7B8C8' },
      { name: 'Warm gold', hex: '#E6B566' },
    ],
    light: {
      bgCanvas: '#F4F6F9',
      bgSurface: '#FFFFFF',
      bgElevated: '#EAEFF5',
      bgCode: '#111827',
      bgHover: '#E2E9F1',
      bgSelected: '#D7E2EE',
      borderSubtle: '#D2DCE6',
      borderStrong: '#52677D',
      textPrimary: '#111827',
      textSecondary: '#415368',
      textMuted: '#52677D',
      btnPrimaryBg: '#111827',
      btnPrimaryFg: '#F4F6F9',
      accent: '#9A6B1E',
      accentFg: '#FFFFFF',
      accentSecondary: '#263449',
      accentMuted: 'rgba(230, 181, 102, 0.18)',
      progressTrack: '#D2DCE6',
      progressFill: '#263449',
      chart1: '#263449',
      chart2: '#52677D',
      chart3: '#B8862D',
      chart4: '#A7B8C8',
      focusRing: '#263449',
      ...SHARED_CODE_SYNTAX_DARK,
      codeNumber: '#E6B566',
      codeBuiltin: '#A7B8C8',
      ...SHARED_STATUS_LIGHT,
      scrollbarTrack: '#EAEFF5',
      scrollbarThumb: '#52677D',
    },
    dark: {
      bgCanvas: '#0D1320',
      bgSurface: '#111827',
      bgElevated: '#1D283A',
      bgCode: '#0A0F1A',
      bgHover: '#1F2C40',
      bgSelected: '#263449',
      borderSubtle: '#263449',
      borderStrong: '#52677D',
      textPrimary: '#EDF2F7',
      textSecondary: '#A7B8C8',
      textMuted: '#8296AB',
      btnPrimaryBg: '#E6B566',
      btnPrimaryFg: '#111827',
      accent: '#E6B566',
      accentFg: '#111827',
      accentSecondary: '#A7B8C8',
      accentMuted: 'rgba(230, 181, 102, 0.15)',
      progressTrack: '#263449',
      progressFill: '#E6B566',
      chart1: '#E6B566',
      chart2: '#A7B8C8',
      chart3: '#52677D',
      chart4: '#263449',
      focusRing: '#E6B566',
      ...SHARED_CODE_SYNTAX_DARK,
      codeNumber: '#E6B566',
      codeBuiltin: '#A7B8C8',
      ...SHARED_STATUS_DARK,
      scrollbarTrack: '#111827',
      scrollbarThumb: '#52677D',
    },
  },
  'nordic-earth': {
    id: 'nordic-earth',
    name: 'Nordic Earth',
    personality: 'Natural, calm, understated',
    palette: [
      { name: 'Warm ivory', hex: '#F3F0E7' },
      { name: 'Sage mist', hex: '#D9DDCC' },
      { name: 'Soft sage', hex: '#A8B49A' },
      { name: 'Forest', hex: '#64745B' },
      { name: 'Deep green', hex: '#354638' },
    ],
    light: {
      bgCanvas: '#F3F0E7',
      bgSurface: '#FAF8F3',
      bgElevated: '#E8EAD9',
      bgCode: '#243127',
      bgHover: '#E1E5D5',
      bgSelected: '#D9DDCC',
      borderSubtle: '#D9DDCC',
      borderStrong: '#8A997E',
      textPrimary: '#222E24',
      textSecondary: '#4C5B46',
      textMuted: '#5D6D55',
      btnPrimaryBg: '#354638',
      btnPrimaryFg: '#F3F0E7',
      accent: '#354638',
      accentFg: '#F3F0E7',
      accentSecondary: '#64745B',
      accentMuted: 'rgba(100, 116, 91, 0.14)',
      progressTrack: '#D9DDCC',
      progressFill: '#354638',
      chart1: '#354638',
      chart2: '#64745B',
      chart3: '#88997B',
      chart4: '#A8B49A',
      focusRing: '#354638',
      ...SHARED_CODE_SYNTAX_DARK,
      codeText: '#F3F0E7',
      codeKeyword: '#FFFFFF',
      codeString: '#D9DDCC',
      codeNumber: '#C9D6B8',
      codeBuiltin: '#A8B49A',
      codeComment: '#8DA086',
      ...SHARED_STATUS_LIGHT,
      scrollbarTrack: '#E8EAD9',
      scrollbarThumb: '#8A997E',
    },
    dark: {
      bgCanvas: '#1A241C',
      bgSurface: '#233026',
      bgElevated: '#2E3E31',
      bgCode: '#131B15',
      bgHover: '#314235',
      bgSelected: '#354638',
      borderSubtle: '#354638',
      borderStrong: '#64745B',
      textPrimary: '#F3F0E7',
      textSecondary: '#C6CEBB',
      textMuted: '#A8B49A',
      btnPrimaryBg: '#D9DDCC',
      btnPrimaryFg: '#1A241C',
      accent: '#A8B49A',
      accentFg: '#1A241C',
      accentSecondary: '#D9DDCC',
      accentMuted: 'rgba(168, 180, 154, 0.16)',
      progressTrack: '#354638',
      progressFill: '#A8B49A',
      chart1: '#D9DDCC',
      chart2: '#A8B49A',
      chart3: '#64745B',
      chart4: '#475A4B',
      focusRing: '#D9DDCC',
      ...SHARED_CODE_SYNTAX_DARK,
      codeText: '#F3F0E7',
      codeKeyword: '#FFFFFF',
      codeString: '#D9DDCC',
      codeNumber: '#C9D6B8',
      codeBuiltin: '#A8B49A',
      codeComment: '#8DA086',
      ...SHARED_STATUS_DARK,
      scrollbarTrack: '#233026',
      scrollbarThumb: '#64745B',
    },
  },
  'kyoto-after-rain': {
    id: 'kyoto-after-rain',
    name: 'Kyoto After Rain',
    personality: 'Artistic, elegant, distinctive',
    palette: [
      { name: 'Charcoal plum', hex: '#24232B' },
      { name: 'Muted violet', hex: '#484354' },
      { name: 'Dusty lavender', hex: '#81748C' },
      { name: 'Muted rose', hex: '#C5A6A0' },
      { name: 'Parchment', hex: '#E8DCCB' },
    ],
    light: {
      bgCanvas: '#F5EFE7',
      bgSurface: '#FBF8F4',
      bgElevated: '#E8DCCB',
      bgCode: '#24232B',
      bgHover: '#EFE4D6',
      bgSelected: '#E4D5C4',
      borderSubtle: '#D8C9BB',
      borderStrong: '#81748C',
      textPrimary: '#24232B',
      textSecondary: '#484354',
      textMuted: '#665B70',
      btnPrimaryBg: '#24232B',
      btnPrimaryFg: '#E8DCCB',
      accent: '#6D5163',
      accentFg: '#FBF8F4',
      accentSecondary: '#484354',
      accentMuted: 'rgba(129, 116, 140, 0.14)',
      progressTrack: '#DFD2C3',
      progressFill: '#484354',
      chart1: '#484354',
      chart2: '#81748C',
      chart3: '#9F7B75',
      chart4: '#C5A6A0',
      focusRing: '#484354',
      ...SHARED_CODE_SYNTAX_DARK,
      codeText: '#E8DCCB',
      codeKeyword: '#FBF8F4',
      codeString: '#C5A6A0',
      codeNumber: '#E8DCCB',
      codeBuiltin: '#B8ABC4',
      codeComment: '#978BA2',
      ...SHARED_STATUS_LIGHT,
      scrollbarTrack: '#E8DCCB',
      scrollbarThumb: '#81748C',
    },
    dark: {
      bgCanvas: '#1C1B22',
      bgSurface: '#24232B',
      bgElevated: '#33303E',
      bgCode: '#16151B',
      bgHover: '#3A3646',
      bgSelected: '#484354',
      borderSubtle: '#484354',
      borderStrong: '#81748C',
      textPrimary: '#E8DCCB',
      textSecondary: '#C5A6A0',
      textMuted: '#A69BAE',
      btnPrimaryBg: '#E8DCCB',
      btnPrimaryFg: '#24232B',
      accent: '#C5A6A0',
      accentFg: '#24232B',
      accentSecondary: '#E8DCCB',
      accentMuted: 'rgba(197, 166, 160, 0.15)',
      progressTrack: '#484354',
      progressFill: '#C5A6A0',
      chart1: '#E8DCCB',
      chart2: '#C5A6A0',
      chart3: '#81748C',
      chart4: '#484354',
      focusRing: '#E8DCCB',
      ...SHARED_CODE_SYNTAX_DARK,
      codeText: '#E8DCCB',
      codeKeyword: '#FBF8F4',
      codeString: '#C5A6A0',
      codeNumber: '#E8DCCB',
      codeBuiltin: '#B8ABC4',
      codeComment: '#978BA2',
      ...SHARED_STATUS_DARK,
      scrollbarTrack: '#24232B',
      scrollbarThumb: '#81748C',
    },
  },
  'mediterranean-studio': {
    id: 'mediterranean-studio',
    name: 'Mediterranean Studio',
    personality: 'Warm, editorial, welcoming',
    palette: [
      { name: 'Cream', hex: '#F5EBDD' },
      { name: 'Sand', hex: '#D9BFA3' },
      { name: 'Terracotta', hex: '#C47B58' },
      { name: 'Eucalyptus', hex: '#718477' },
      { name: 'Deep teal', hex: '#344D50' },
    ],
    light: {
      bgCanvas: '#F5EBDD',
      bgSurface: '#FBF6EE',
      bgElevated: '#EDE0CE',
      bgCode: '#243638',
      bgHover: '#E7D7C2',
      bgSelected: '#DEC9B0',
      borderSubtle: '#D9BFA3',
      borderStrong: '#9C846B',
      textPrimary: '#223436',
      textSecondary: '#4A5D57',
      textMuted: '#5B6D63',
      btnPrimaryBg: '#344D50',
      btnPrimaryFg: '#F5EBDD',
      accent: '#A35735',
      accentFg: '#FBF6EE',
      accentSecondary: '#344D50',
      accentMuted: 'rgba(196, 123, 88, 0.16)',
      progressTrack: '#D9BFA3',
      progressFill: '#C47B58',
      chart1: '#344D50',
      chart2: '#C47B58',
      chart3: '#718477',
      chart4: '#D9BFA3',
      focusRing: '#344D50',
      ...SHARED_CODE_SYNTAX_DARK,
      codeText: '#F5EBDD',
      codeKeyword: '#FBF6EE',
      codeString: '#D9BFA3',
      codeNumber: '#E5A384',
      codeBuiltin: '#A6BCB0',
      codeComment: '#8DA19A',
      ...SHARED_STATUS_LIGHT,
      scrollbarTrack: '#EDE0CE',
      scrollbarThumb: '#9C846B',
    },
    dark: {
      bgCanvas: '#1A2729',
      bgSurface: '#233437',
      bgElevated: '#2E4447',
      bgCode: '#131E1F',
      bgHover: '#31494C',
      bgSelected: '#3A5458',
      borderSubtle: '#344D50',
      borderStrong: '#718477',
      textPrimary: '#F5EBDD',
      textSecondary: '#D9BFA3',
      textMuted: '#A7B8AE',
      btnPrimaryBg: '#F5EBDD',
      btnPrimaryFg: '#1A2729',
      accent: '#D68D6A',
      accentFg: '#1A2729',
      accentSecondary: '#D9BFA3',
      accentMuted: 'rgba(196, 123, 88, 0.18)',
      progressTrack: '#344D50',
      progressFill: '#C47B58',
      chart1: '#D68D6A',
      chart2: '#D9BFA3',
      chart3: '#718477',
      chart4: '#476468',
      focusRing: '#D9BFA3',
      ...SHARED_CODE_SYNTAX_DARK,
      codeText: '#F5EBDD',
      codeKeyword: '#FBF6EE',
      codeString: '#D9BFA3',
      codeNumber: '#E5A384',
      codeBuiltin: '#A6BCB0',
      codeComment: '#8DA19A',
      ...SHARED_STATUS_DARK,
      scrollbarTrack: '#233437',
      scrollbarThumb: '#718477',
    },
  },
  'electric-blueprint': {
    id: 'electric-blueprint',
    name: 'Electric Blueprint',
    personality: 'Bold, modern, engineering-oriented',
    palette: [
      { name: 'Near-black', hex: '#101820' },
      { name: 'Navy', hex: '#1D3545' },
      { name: 'Deep teal', hex: '#236477' },
      { name: 'Aqua', hex: '#36A6A0' },
      { name: 'Electric yellow', hex: '#E8C547' },
    ],
    light: {
      bgCanvas: '#F2F6F8',
      bgSurface: '#FFFFFF',
      bgElevated: '#E4EDF2',
      bgCode: '#101820',
      bgHover: '#DBE7EE',
      bgSelected: '#CEE0EA',
      borderSubtle: '#C7D8E2',
      borderStrong: '#236477',
      textPrimary: '#101820',
      textSecondary: '#1D3545',
      textMuted: '#3D5B6D',
      btnPrimaryBg: '#1D3545',
      btnPrimaryFg: '#FFFFFF',
      accent: '#1A5363',
      accentFg: '#FFFFFF',
      accentSecondary: '#236477',
      accentMuted: 'rgba(54, 166, 160, 0.14)',
      progressTrack: '#C7D8E2',
      progressFill: '#236477',
      chart1: '#236477',
      chart2: '#36A6A0',
      chart3: '#C49B1A',
      chart4: '#1D3545',
      focusRing: '#236477',
      ...SHARED_CODE_SYNTAX_DARK,
      codeText: '#EAF3F5',
      codeKeyword: '#FFFFFF',
      codeString: '#8FD6D1',
      codeNumber: '#E8C547',
      codeBuiltin: '#36A6A0',
      codeComment: '#7A96A8',
      ...SHARED_STATUS_LIGHT,
      scrollbarTrack: '#E4EDF2',
      scrollbarThumb: '#236477',
    },
    dark: {
      bgCanvas: '#0B1117',
      bgSurface: '#101820',
      bgElevated: '#182A37',
      bgCode: '#080D12',
      bgHover: '#1D3545',
      bgSelected: '#214556',
      borderSubtle: '#1D3545',
      borderStrong: '#236477',
      textPrimary: '#EAF3F5',
      textSecondary: '#9EC3C7',
      textMuted: '#7EA6AC',
      btnPrimaryBg: '#E8C547',
      btnPrimaryFg: '#101820',
      accent: '#36A6A0',
      accentFg: '#0B1117',
      accentSecondary: '#E8C547',
      accentMuted: 'rgba(54, 166, 160, 0.16)',
      progressTrack: '#1D3545',
      progressFill: '#36A6A0',
      chart1: '#36A6A0',
      chart2: '#E8C547',
      chart3: '#236477',
      chart4: '#1D3545',
      focusRing: '#E8C547',
      ...SHARED_CODE_SYNTAX_DARK,
      codeText: '#EAF3F5',
      codeKeyword: '#FFFFFF',
      codeString: '#8FD6D1',
      codeNumber: '#E8C547',
      codeBuiltin: '#36A6A0',
      codeComment: '#7A96A8',
      ...SHARED_STATUS_DARK,
      scrollbarTrack: '#101820',
      scrollbarThumb: '#236477',
    },
  },
};

type ThemeSeed = {
  id: ColorThemeId;
  name: string;
  personality: string;
  lightCanvas: string;
  darkCanvas: string;
  palette: readonly [
    readonly [string, string],
    readonly [string, string],
    readonly [string, string],
    readonly [string, string],
    readonly [string, string],
  ];
};

const NEW_THEME_SEEDS: readonly ThemeSeed[] = [
  {
    id: 'tokyo-nights',
    name: 'Tokyo Nights',
    personality: 'Neon-lit, expressive, nocturnal',
    lightCanvas: '#F7F1FA',
    darkCanvas: '#130F20',
    palette: [
      ['Night plum', '#17132D'],
      ['Indigo', '#39265C'],
      ['Amethyst', '#8154A8'],
      ['Neon rose', '#E15AAE'],
      ['Blush pink', '#FFB5D5'],
    ],
  },
  {
    id: 'miami-vice',
    name: 'Miami Vice',
    personality: 'Tropical, energetic, sunlit',
    lightCanvas: '#F0FAF8',
    darkCanvas: '#102529',
    palette: [
      ['Deep lagoon', '#123B46'],
      ['Ocean teal', '#087E8B'],
      ['Turquoise', '#38BDB2'],
      ['Coral', '#FF6B6B'],
      ['Sunset orange', '#FFB26B'],
    ],
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    personality: 'Refined, mineral, quietly luxurious',
    lightCanvas: '#F7F4EE',
    darkCanvas: '#1C1A18',
    palette: [
      ['Obsidian', '#171717'],
      ['Graphite', '#35302B'],
      ['Smoked bronze', '#74604B'],
      ['Antique gold', '#B99563'],
      ['Pale gold', '#EAD6A5'],
    ],
  },
  {
    id: 'monochrome-pop',
    name: 'Monochrome Pop',
    personality: 'Minimal, crisp, punctuated',
    lightCanvas: '#F4F5F7',
    darkCanvas: '#17191D',
    palette: [
      ['Ink', '#17191D'],
      ['Graphite', '#42464E'],
      ['Steel gray', '#9299A4'],
      ['Paper white', '#E7E9ED'],
      ['Signal red', '#FF4057'],
    ],
  },
  {
    id: 'volcanic-ember',
    name: 'Volcanic Ember',
    personality: 'Smouldering, earthy, kinetic',
    lightCanvas: '#FBF2EE',
    darkCanvas: '#201817',
    palette: [
      ['Basalt', '#191719'],
      ['Ash brown', '#49302F'],
      ['Lava red', '#A83D32'],
      ['Molten orange', '#F06B3C'],
      ['Ember glow', '#F4B183'],
    ],
  },
  {
    id: 'blue-hour',
    name: 'Blue Hour',
    personality: 'Atmospheric, composed, expansive',
    lightCanvas: '#F0F4FA',
    darkCanvas: '#151E2D',
    palette: [
      ['Night sky', '#17243B'],
      ['Twilight blue', '#344D75'],
      ['Slate blue', '#627FA8'],
      ['Horizon mist', '#A9BED8'],
      ['Moonlight', '#E3EBF4'],
    ],
  },
  {
    id: 'alpine-frost',
    name: 'Alpine Frost',
    personality: 'Fresh, crisp, quietly alpine',
    lightCanvas: '#EFF6F5',
    darkCanvas: '#15252A',
    palette: [
      ['Glacier shadow', '#172D35'],
      ['Mountain slate', '#42616B'],
      ['Glacial teal', '#83AAB2'],
      ['Ice blue', '#C3DDE0'],
      ['Snowfield', '#EDF5F1'],
    ],
  },
  {
    id: 'terracotta-bloom',
    name: 'Terracotta Bloom',
    personality: 'Handcrafted, warm, botanical',
    lightCanvas: '#FAF1ED',
    darkCanvas: '#241A18',
    palette: [
      ['Clay earth', '#49302B'],
      ['Burnt sienna', '#995743'],
      ['Terracotta', '#D17D5D'],
      ['Peach bloom', '#EAB89B'],
      ['Olive leaf', '#C1B78B'],
    ],
  },
  {
    id: 'acid-theory',
    name: 'Acid Theory',
    personality: 'Experimental, electric, precise',
    lightCanvas: '#F5F7EF',
    darkCanvas: '#171A16',
    palette: [
      ['Carbon', '#151719'],
      ['Deep moss', '#343A32'],
      ['Acid green', '#9BBE26'],
      ['Neon citron', '#D9F45B'],
      ['Cool gray', '#D8DADD'],
    ],
  },
  {
    id: 'retro-future',
    name: 'Retro Future',
    personality: 'Analog warmth, optimistic, adventurous',
    lightCanvas: '#F7F3E9',
    darkCanvas: '#192A2C',
    palette: [
      ['Deep petrol', '#233C42'],
      ['Patina teal', '#47736D'],
      ['Brushed brass', '#D0A344'],
      ['Signal coral', '#C65B45'],
      ['Vintage cream', '#F0E4C8'],
    ],
  },
  {
    id: 'desert-mirage',
    name: 'Desert Mirage',
    personality: 'Hazy, contemplative, sun-warmed',
    lightCanvas: '#F7F1EF',
    darkCanvas: '#211C25',
    palette: [
      ['Dune shadow', '#493A38'],
      ['Weathered clay', '#84645C'],
      ['Rose sandstone', '#BD907A'],
      ['Desert veil', '#C5A9A0'],
      ['Dusk violet', '#77718D'],
    ],
  },
  {
    id: 'northern-forest',
    name: 'Northern Forest',
    personality: 'Grounded, evergreen, quietly luminous',
    lightCanvas: '#F0F5EF',
    darkCanvas: '#15231C',
    palette: [
      ['Pine shadow', '#172B25'],
      ['Evergreen', '#315344'],
      ['Moss', '#587A56'],
      ['Lichen', '#91A96C'],
      ['Amber leaf', '#D4B86A'],
    ],
  },
  {
    id: 'black-and-white',
    name: 'B/W Monochrome',
    personality: 'Pure, stark, distraction-free',
    lightCanvas: '#F7F7F7',
    darkCanvas: '#121212',
    palette: [
      ['Black', '#171717'],
      ['Charcoal', '#404040'],
      ['Gray', '#777777'],
      ['Silver', '#BBBBBB'],
      ['White', '#F5F5F5'],
    ],
  },
  {
    id: 'abomination',
    name: 'Abomination',
    personality: 'Radioactive lime, hot magenta, swamp mustard, and pure regret',
    lightCanvas: '#E6FF00',
    darkCanvas: '#2B0033',
    palette: [
      ['Swamp Bruise', '#2B0033'],
      ['Hot Magenta', '#D100D1'],
      ['Radioactive Lime', '#39FF14'],
      ['Electric Cyan', '#00FFFF'],
      ['Mustard Vomit', '#C8B400'],
    ],
  },
];

function hexToRgb(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function mixHex(first: string, second: string, secondWeight: number): string {
  const a = hexToRgb(first);
  const b = hexToRgb(second);
  return `#${a
    .map((channel, index) =>
      Math.round(channel * (1 - secondWeight) + b[index] * secondWeight)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
}

function luminance(hex: string): number {
  const channels = hexToRgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrastRatio(first: string, second: string): number {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function accessibleText(background: string, darkText: string): string {
  return [darkText, '#000000', '#FFFFFF'].reduce((best, candidate) =>
    contrastRatio(background, candidate) > contrastRatio(background, best) ? candidate : best
  );
}

function ensureLightTextContrast(color: string, darkest: string, background: string): string {
  let candidate = color;
  for (let weight = 0.1; contrastRatio(candidate, background) < 4.5 && weight <= 1; weight += 0.1) {
    candidate = mixHex(color, darkest, weight);
  }
  return candidate;
}

function ensureContrast(
  color: string,
  adjustmentColor: string,
  background: string,
  minimum: number
): string {
  for (let weight = 0; weight <= 1; weight += 0.05) {
    const candidate = mixHex(color, adjustmentColor, weight);
    if (contrastRatio(candidate, background) >= minimum) return candidate;
  }
  return adjustmentColor;
}

function createTheme(seed: ThemeSeed): ThemeDefinition {
  const ink = seed.palette[0][1];
  const deep = seed.palette[1][1];
  const mid = seed.palette[2][1];
  const bright = seed.palette[3][1];
  const light = seed.palette[4][1];
  const lightSurface = mixHex(seed.lightCanvas, '#FFFFFF', 0.72);
  const lightElevated = mixHex(seed.lightCanvas, mid, 0.12);
  const lightAccentText = accessibleText(deep, ink);
  const darkAccentText = accessibleText(bright, ink);
  const darkButtonText = accessibleText(light, ink);
  const darkSurface = mixHex(seed.darkCanvas, deep, 0.3);
  const darkElevated = mixHex(seed.darkCanvas, deep, 0.48);
  const darkCode = mixHex(seed.darkCanvas, ink, 0.35);

  const lightTokens: SemanticColorTokens = {
    bgCanvas: seed.lightCanvas,
    bgSurface: lightSurface,
    bgElevated: lightElevated,
    bgCode: darkCode,
    bgHover: mixHex(seed.lightCanvas, mid, 0.1),
    bgSelected: mixHex(seed.lightCanvas, mid, 0.2),
    borderSubtle: mixHex(seed.lightCanvas, deep, 0.24),
    borderStrong: deep,
    textPrimary: ink,
    textSecondary: ensureLightTextContrast(mixHex(ink, deep, 0.35), ink, lightSurface),
    textMuted: ensureLightTextContrast(deep, ink, lightSurface),
    btnPrimaryBg: deep,
    btnPrimaryFg: lightAccentText,
    accent: deep,
    accentFg: lightAccentText,
    accentSecondary: mid,
    accentMuted: mixHex(seed.lightCanvas, bright, 0.16),
    progressTrack: mixHex(seed.lightCanvas, deep, 0.2),
    progressFill: deep,
    chart1: deep,
    chart2: ensureContrast(mid, ink, seed.lightCanvas, 3),
    chart3: ensureContrast(bright, ink, seed.lightCanvas, 3),
    chart4: ensureContrast(light, ink, seed.lightCanvas, 3),
    focusRing: deep,
    codeText: '#F2F4F5',
    codeMuted: '#AAB5BB',
    codeKeyword: light,
    codeString: mixHex(bright, '#FFFFFF', 0.22),
    codeNumber: light,
    codeBuiltin: mixHex(mid, '#FFFFFF', 0.3),
    codeComment: '#AAB5BB',
    codeHighlightBg: 'rgba(255, 255, 255, 0.12)',
    ...SHARED_STATUS_LIGHT,
    scrollbarTrack: lightElevated,
    scrollbarThumb: mid,
  };
  const darkTokens: SemanticColorTokens = {
    bgCanvas: seed.darkCanvas,
    bgSurface: darkSurface,
    bgElevated: darkElevated,
    bgCode: darkCode,
    bgHover: mixHex(seed.darkCanvas, deep, 0.48),
    bgSelected: mixHex(seed.darkCanvas, deep, 0.7),
    borderSubtle: mixHex(seed.darkCanvas, mid, 0.38),
    borderStrong: mid,
    textPrimary: '#F2F4F5',
    textSecondary: '#D5DEE0',
    textMuted: '#B4C0C2',
    btnPrimaryBg: light,
    btnPrimaryFg: darkButtonText,
    accent: bright,
    accentFg: darkAccentText,
    accentSecondary: light,
    accentMuted: mixHex(seed.darkCanvas, bright, 0.2),
    progressTrack: mixHex(seed.darkCanvas, deep, 0.55),
    progressFill: bright,
    chart1: bright,
    chart2: ensureContrast(light, '#FFFFFF', seed.darkCanvas, 3),
    chart3: ensureContrast(mid, '#FFFFFF', seed.darkCanvas, 3),
    chart4: ensureContrast(deep, '#FFFFFF', seed.darkCanvas, 3),
    focusRing: light,
    codeText: '#F2F4F5',
    codeMuted: '#AAB5BB',
    codeKeyword: light,
    codeString: mixHex(bright, '#FFFFFF', 0.22),
    codeNumber: light,
    codeBuiltin: mixHex(mid, '#FFFFFF', 0.3),
    codeComment: '#AAB5BB',
    codeHighlightBg: 'rgba(255, 255, 255, 0.09)',
    ...SHARED_STATUS_DARK,
    scrollbarTrack: darkSurface,
    scrollbarThumb: mid,
  };

  return {
    id: seed.id,
    name: seed.name,
    personality: seed.personality,
    palette: [
      { name: seed.palette[0][0], hex: seed.palette[0][1] },
      { name: seed.palette[1][0], hex: seed.palette[1][1] },
      { name: seed.palette[2][0], hex: seed.palette[2][1] },
      { name: seed.palette[3][0], hex: seed.palette[3][1] },
      { name: seed.palette[4][0], hex: seed.palette[4][1] },
    ],
    light: lightTokens,
    dark: darkTokens,
  };
}

export const THEMES: Record<ColorThemeId, ThemeDefinition> = {
  ...EXISTING_THEMES,
  ...Object.fromEntries(NEW_THEME_SEEDS.map((seed) => [seed.id, createTheme(seed)])),
} as Record<ColorThemeId, ThemeDefinition>;

export const THEME_LIST: readonly ThemeDefinition[] = THEME_IDS.map((id) => THEMES[id]);

function cssName(token: string): string {
  const chartToken = token.match(/^chart([1-4])$/);
  if (chartToken) return `chart-${chartToken[1]}`;
  return token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

export function generateThemeCss(): string {
  return NEW_THEME_SEEDS.map(({ id }) => THEMES[id]).map((theme) => {
    const declarations = (['light', 'dark'] as const).flatMap((mode) =>
      Object.entries(theme[mode]).map(
        ([token, value]) => `  --${cssName(token)}-${mode}: ${value};`
      )
    );
    return `:root[data-color-theme="${theme.id}"] {\n${declarations.join('\n')}\n}`;
  }).join('\n\n');
}
