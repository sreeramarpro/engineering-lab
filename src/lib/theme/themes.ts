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

export const DEFAULT_COLOR_THEME: ColorThemeId = 'midnight-observatory';
export const DEFAULT_APPEARANCE_MODE: ThemePreference = 'dark';
export const COLOR_THEME_STORAGE_KEY = 'engineering-lab-color-theme';
export const APPEARANCE_STORAGE_KEY = 'color-scheme';

export const THEME_IDS: readonly ColorThemeId[] = [
  'midnight-observatory',
  'nordic-earth',
  'kyoto-after-rain',
  'mediterranean-studio',
  'electric-blueprint',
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
};

const SHARED_STATUS_DARK = {
  statusSuccess: '#4ADE80',
  statusSuccessBg: 'rgba(74, 222, 128, 0.12)',
  statusWarning: '#FBBF24',
  statusWarningBg: 'rgba(251, 191, 36, 0.12)',
  statusError: '#F87171',
  statusErrorBg: 'rgba(248, 113, 113, 0.14)',
};

export const THEMES: Record<ColorThemeId, ThemeDefinition> = {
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

export const THEME_LIST: readonly ThemeDefinition[] = THEME_IDS.map((id) => THEMES[id]);
