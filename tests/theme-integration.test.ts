import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  applyThemeRootAttributes,
  DEFAULT_COLOR_THEME,
  generateThemeCss,
  resolveAppearanceMode,
  resolveColorTheme,
  THEME_LIST,
  THEMES,
  THEME_IDS,
} from '../src/lib/theme/themes';
import { CURRENT_SCHEMA_VERSION, migrateLearnerState } from '../src/lib/storage/learnerStore';

const globalCss = fs.readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf8');
const themeSelector = fs.readFileSync(
  path.join(process.cwd(), 'src/components/settings/ThemeSelector.tsx'),
  'utf8'
);
const generatedThemeCss = generateThemeCss();

function cssName(token: string): string {
  const chartToken = token.match(/^chart([1-4])$/);
  if (chartToken) return `chart-${chartToken[1]}`;
  return token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function cssBlock(themeId: string, css = globalCss): string {
  const selector = `:root[data-color-theme="${themeId}"] {`;
  const start = css.indexOf(selector);
  if (start < 0) return '';
  const end = css.indexOf('\n}', start);
  return css.slice(start, end);
}

function declaration(block: string, name: string): string | undefined {
  const match = block.match(new RegExp(`--${name}:\\s*([^;]+);`));
  return match?.[1].replace(/\s+/g, '').toLowerCase();
}

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrastRatio(foreground: string, background: string): number {
  const values = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a
  );
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('all 19 palettes expose CSS tokens matching the TypeScript theme definitions', () => {
  const baseBlock = globalCss.slice(0, globalCss.indexOf('/* Theme 2: Nordic Earth */'));

  for (const id of THEME_IDS) {
    const theme = THEMES[id];
    const themeBlock = cssBlock(id, generatedThemeCss) || cssBlock(id);

    for (const mode of ['light', 'dark'] as const) {
      const tokens = theme[mode];
      for (const [token, value] of Object.entries(tokens)) {
        const name = `${cssName(token)}-${mode}`;
        const cssValue =
          declaration(themeBlock, name) ?? declaration(baseBlock, name);
        assert.equal(
          cssValue,
          value.replace(/\s+/g, '').toLowerCase(),
          `${theme.name} ${mode} --${name}`
        );
      }
    }
  }
});

test('all colourways have complete, valid Light and Dark semantic token sets', () => {
  const tokenNames = Object.keys(THEMES[DEFAULT_COLOR_THEME].light).sort();
  assert.equal(THEME_IDS.length, 19);
  assert.equal(new Set(THEME_IDS).size, 19);

  for (const id of THEME_IDS) {
    const theme = THEMES[id];
    assert.deepEqual(Object.keys(theme.light).sort(), tokenNames, `${theme.name} light tokens`);
    assert.deepEqual(Object.keys(theme.dark).sort(), tokenNames, `${theme.name} dark tokens`);
    assert.equal(theme.palette.length, 5, `${theme.name} palette size`);

    for (const mode of ['light', 'dark'] as const) {
      for (const [token, value] of Object.entries(theme[mode])) {
        assert.match(
          value,
          /^(#[0-9a-f]{6}|rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*(?:0|1|0?\.\d+)\s*\))$/i,
          `${theme.name} ${mode} ${token} must be a valid hex or rgba color`
        );
      }
    }
  }
});

test('new colourways retain the supplied palette source colours in their specified order', () => {
  const palettes: Record<string, string[]> = {
    'tokyo-nights': ['#17132D', '#39265C', '#8154A8', '#E15AAE', '#FFB5D5'],
    'miami-vice': ['#123B46', '#087E8B', '#38BDB2', '#FF6B6B', '#FFB26B'],
    'obsidian-gold': ['#171717', '#35302B', '#74604B', '#B99563', '#EAD6A5'],
    'monochrome-pop': ['#17191D', '#42464E', '#9299A4', '#E7E9ED', '#FF4057'],
    'volcanic-ember': ['#191719', '#49302F', '#A83D32', '#F06B3C', '#F4B183'],
    'blue-hour': ['#17243B', '#344D75', '#627FA8', '#A9BED8', '#E3EBF4'],
    'alpine-frost': ['#172D35', '#42616B', '#83AAB2', '#C3DDE0', '#EDF5F1'],
    'terracotta-bloom': ['#49302B', '#995743', '#D17D5D', '#EAB89B', '#C1B78B'],
    'acid-theory': ['#151719', '#343A32', '#9BBE26', '#D9F45B', '#D8DADD'],
    'retro-future': ['#233C42', '#47736D', '#D0A344', '#C65B45', '#F0E4C8'],
    'desert-mirage': ['#493A38', '#84645C', '#BD907A', '#C5A9A0', '#77718D'],
    'northern-forest': ['#172B25', '#315344', '#587A56', '#91A96C', '#D4B86A'],
    'black-and-white': ['#171717', '#404040', '#777777', '#BBBBBB', '#F5F5F5'],
    abomination: ['#2B0033', '#D100D1', '#39FF14', '#00FFFF', '#C8B400'],
  };
  for (const [id, colors] of Object.entries(palettes)) {
    assert.deepEqual(THEMES[id as keyof typeof THEMES].palette.map(({ hex }) => hex), colors, id);
  }
});

test('new colourways maintain WCAG contrast for text, controls, focus and chart marks', () => {
  for (const id of THEME_IDS.slice(5)) {
    const theme = THEMES[id];
    for (const mode of ['light', 'dark'] as const) {
      const tokens = theme[mode];
      for (const foreground of ['textPrimary', 'textSecondary', 'textMuted'] as const) {
        for (const background of ['bgCanvas', 'bgSurface'] as const) {
          assert.ok(
            contrastRatio(tokens[foreground], tokens[background]) >= 4.5,
            `${theme.name} ${mode} ${foreground} on ${background}`
          );
        }
      }

      assert.ok(
        contrastRatio(tokens.btnPrimaryFg, tokens.btnPrimaryBg) >= 4.5,
        `${theme.name} ${mode} primary button`
      );
      assert.ok(contrastRatio(tokens.accentFg, tokens.accent) >= 4.5, `${theme.name} ${mode} accent`);
      assert.ok(
        contrastRatio(tokens.focusRing, tokens.bgCanvas) >= 3,
        `${theme.name} ${mode} focus ring`
      );

      for (const chart of ['chart1', 'chart2', 'chart3', 'chart4'] as const) {
        assert.ok(
          contrastRatio(tokens[chart], tokens.bgCanvas) >= 3,
          `${theme.name} ${mode} ${chart}`
        );
      }
    }
  }
});

test('theme selector renders the complete responsive theme list', () => {
  assert.equal(THEME_LIST.length, 19);
  assert.match(themeSelector, /THEME_LIST\.map/);
  assert.match(themeSelector, /sm:grid-cols-2/);
  assert.match(themeSelector, /lg:grid-cols-3/);
});

test('existing five colourways retain their original identifiers and palette source colours', () => {
  assert.deepEqual(THEME_IDS.slice(0, 5), [
    'midnight-observatory',
    'nordic-earth',
    'kyoto-after-rain',
    'mediterranean-studio',
    'electric-blueprint',
  ]);
  assert.deepEqual(
    THEME_IDS.slice(0, 5).map((id) => THEMES[id].palette.map(({ hex }) => hex)),
    [
      ['#111827', '#263449', '#52677D', '#A7B8C8', '#E6B566'],
      ['#F3F0E7', '#D9DDCC', '#A8B49A', '#64745B', '#354638'],
      ['#24232B', '#484354', '#81748C', '#C5A6A0', '#E8DCCB'],
      ['#F5EBDD', '#D9BFA3', '#C47B58', '#718477', '#344D50'],
      ['#101820', '#1D3545', '#236477', '#36A6A0', '#E8C547'],
    ]
  );
});

test('theme preferences persist valid system/light/dark modes and safely sanitize invalid values', () => {
  const saved = migrateLearnerState({
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: { theme: 'light dark', colorTheme: 'tokyo-nights' },
  }).state.preferences;

  assert.deepEqual(saved, { theme: 'light dark', colorTheme: 'tokyo-nights' });
  for (const colorTheme of THEME_IDS) {
    assert.equal(
      migrateLearnerState({
        schemaVersion: CURRENT_SCHEMA_VERSION,
        preferences: { theme: 'dark', colorTheme },
      }).state.preferences.colorTheme,
      colorTheme
    );
  }
  assert.equal(resolveAppearanceMode('light'), 'light');
  assert.equal(resolveAppearanceMode('dark'), 'dark');
  assert.equal(resolveAppearanceMode('light dark'), 'light dark');
  assert.equal(resolveAppearanceMode('invalid'), 'dark');
  assert.equal(resolveColorTheme('invalid'), DEFAULT_COLOR_THEME);

  const invalid = migrateLearnerState({
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: { theme: 'invalid', colorTheme: 'invalid' },
  }).state.preferences;
  assert.deepEqual(invalid, { theme: 'dark', colorTheme: DEFAULT_COLOR_THEME });
});

test('root theme attributes update immediately and map system mode to OS-aware appearance', () => {
  const root = { dataset: {} as { colorTheme?: string; appearance?: string } };

  applyThemeRootAttributes(root, 'light', 'nordic-earth');
  assert.deepEqual(root.dataset, { colorTheme: 'nordic-earth', appearance: 'light' });

  applyThemeRootAttributes(root, 'dark', 'electric-blueprint');
  assert.deepEqual(root.dataset, { colorTheme: 'electric-blueprint', appearance: 'dark' });

  applyThemeRootAttributes(root, 'light dark', 'kyoto-after-rain');
  assert.deepEqual(root.dataset, { colorTheme: 'kyoto-after-rain', appearance: 'system' });

  applyThemeRootAttributes(root, 'dark', 'northern-forest');
  assert.deepEqual(root.dataset, { colorTheme: 'northern-forest', appearance: 'dark' });

  applyThemeRootAttributes(root, 'invalid', 'invalid');
  assert.deepEqual(root.dataset, {
    colorTheme: DEFAULT_COLOR_THEME,
    appearance: 'dark',
  });
});

test('root CSS applies explicit appearance modes without relying on :has()', () => {
  assert.match(globalCss, /:root\[data-appearance="light"\]/);
  assert.match(globalCss, /:root\[data-appearance="dark"\]/);
  assert.doesNotMatch(globalCss, /:root:has\(/);
  assert.match(globalCss, /@media \(prefers-color-scheme: light\)/);
});
