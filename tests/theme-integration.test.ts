import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  applyThemeRootAttributes,
  DEFAULT_COLOR_THEME,
  resolveAppearanceMode,
  resolveColorTheme,
  THEMES,
  THEME_IDS,
} from '../src/lib/theme/themes';
import { CURRENT_SCHEMA_VERSION, migrateLearnerState } from '../src/lib/storage/learnerStore';

const globalCss = fs.readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf8');

function cssName(token: string): string {
  const chartToken = token.match(/^chart([1-4])$/);
  if (chartToken) return `chart-${chartToken[1]}`;
  return token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function cssBlock(themeId: string): string {
  const selector = `:root[data-color-theme="${themeId}"] {`;
  const start = globalCss.indexOf(selector);
  if (start < 0) return '';
  const end = globalCss.indexOf('\n}', start);
  return globalCss.slice(start, end);
}

function declaration(block: string, name: string): string | undefined {
  const match = block.match(new RegExp(`--${name}:\\s*([^;]+);`));
  return match?.[1].replace(/\s+/g, '').toLowerCase();
}

test('all ten palettes expose CSS tokens matching the TypeScript theme definitions', () => {
  const baseBlock = globalCss.slice(0, globalCss.indexOf('/* Theme 2: Nordic Earth */'));

  for (const id of THEME_IDS) {
    const theme = THEMES[id];
    const themeBlock = cssBlock(id);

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

test('theme preferences persist valid system/light/dark modes and safely sanitize invalid values', () => {
  const saved = migrateLearnerState({
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: { theme: 'light dark', colorTheme: 'kyoto-after-rain' },
  }).state.preferences;

  assert.deepEqual(saved, { theme: 'light dark', colorTheme: 'kyoto-after-rain' });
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
