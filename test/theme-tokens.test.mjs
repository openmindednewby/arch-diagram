import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { themeFromTokens, defaultTheme } from '../src/theme.js';

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');

describe('themeFromTokens', () => {
  it('with design tokens, maps surfaces, ink, accent and font onto the diagram theme', () => {
    const tokens = { primary: '#111111', light: { background: '#222222', text: '#333333', focusRing: '#444444' }, dark: { background: '#555555', brandFill: '#666666' }, typography: { fontFamily: 'Face' } };

    const theme = themeFromTokens(tokens);

    assert.deepEqual([theme.light.bg, theme.light.ink, theme.light.accent, theme.light.focus, theme.dark.bg, theme.dark.accent, theme.sans], ['#222222', '#333333', '#111111', '#444444', '#555555', '#666666', 'Face']);
  });

  it('with a missing token, leaves that key out so the default fills it', () => {
    const tokens = { light: {}, dark: {} };

    const theme = themeFromTokens(tokens);

    assert.equal('bg' in theme.light, false);
  });
});

describe('package source', () => {
  it('with every src file, names no brand preset', () => {
    const files = readdirSync(src).map((f) => readFileSync(join(src, f), 'utf8'));

    const branded = files.filter((t) => /mooncube|finora|kefi|erevna/i.test(t));

    assert.deepEqual(branded, []);
  });

  it('with the default theme, keeps only the neutral palette', () => {
    const accent = defaultTheme.light.accent;

    assert.equal(accent, '#3b5b7a');
  });
});
