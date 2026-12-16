import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTheme } from '../src/theme.js';
import { embedCss, embedHtml } from '../src/embed.js';
import { toHtml } from '../src/page.js';
import { toSvg } from '../src/svg-file.js';
import { autoModel } from './fixture.mjs';

const light = { region: '#eef2f7', 'region-line': '#b8c4d4', 'region-ink': '#1c2b45' };
const dark = { region: '#0c1a2e', 'region-line': '#31486a', 'region-ink': '#d5deea' };
const themed = (theme) => ({ ...autoModel(), theme });
const outputs = {
  toHtml: (model) => toHtml(model).html,
  embedHtml: (model) => embedHtml(model, { idPrefix: 'x-' }).css,
  toSvg: (model) => toSvg(model).svg,
};

describe('group colours', () => {
  for (const [name, build] of Object.entries(outputs)) {
    it(`with group fill, border and text per mode, ${name} carries all six and draws groups with them`, () => {
      const css = build(themed({ light, dark }));

      for (const mode of [light, dark]) for (const [key, value] of Object.entries(mode)) assert.ok(css.includes(`--${key}:${value};`), `${key} ${value}`);
      assert.match(css, /map \.region rect\{stroke:var\(--region-line,var\(--line\)\)\}/);
      assert.match(css, /map \.region\.later rect\{stroke:var\(--region-line,var\(--node-line\)\)\}/);
      assert.match(css, /map \.region text\{fill:var\(--region-ink,var\(--muted\)\)\}/);
    });

    it(`with no group border or text colour, ${name} adds no group rule`, () => {
      const css = build(themed({ light: { region: '#eef2f7' } }));

      assert.doesNotMatch(css, /region-line|region-ink/);
    });
  }

  it('with a group border in light only, resets it in dark so the dark border stays the default', () => {
    const theme = resolveTheme({ light: { 'region-line': '#b8c4d4' } });

    assert.equal(theme.dark['region-line'], 'initial');
  });

  it('with a group text colour in dark only, resets it in light', () => {
    const theme = resolveTheme({ dark: { 'region-ink': '#d5deea' } });

    assert.equal(theme.light['region-ink'], 'initial');
  });

  it('with a malicious group border, throws naming the key', () => {
    const act = () => embedCss(themed({ light: { 'region-line': 'red}</style>' } }));

    assert.throws(act, /unsafe theme value for region-line/);
  });
});
