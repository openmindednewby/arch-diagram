import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { safeCssValue, themeCss, resolveTheme } from '../src/theme.js';
import { toSvg } from '../src/svg-file.js';
import { mount } from '../src/mount.js';
import { autoModel } from './fixture.mjs';

const attack = '#000}</style><script>alert(1)</script>';

describe('safeCssValue', () => {
  for (const bad of ['red;x', 'a{b', 'a}b', 'a<b', 'a>b', 'a&b', 'a\\b', '</style']) {
    it(`with ${JSON.stringify(bad)}, throws naming the key`, () => {
      const act = () => safeCssValue('ink', bad);

      assert.throws(act, /unsafe theme value for ink/);
    });
  }

  it('with a font stack of quoted names and commas, returns it unchanged', () => {
    const font = "'Jost', \"Source Sans 3\", system-ui, -apple-system, sans-serif";

    const value = safeCssValue('sans', font);

    assert.equal(value, font);
  });
});

describe('themeCss', () => {
  it('with a malicious light colour, throws before any css is built', () => {
    const theme = resolveTheme({ light: { ink: attack } });

    const act = () => themeCss(theme, ['A']);

    assert.throws(act, /unsafe theme value for ink/);
  });

  it('with a malicious flow colour, throws', () => {
    const theme = resolveTheme({ flowsDark: [attack] });

    const act = () => themeCss(theme, ['A']);

    assert.throws(act, /unsafe theme value for flowsDark/);
  });
});

describe('toSvg', () => {
  it('with a malicious font in the model theme, rejects the model', () => {
    const model = { ...autoModel(), theme: { sans: attack } };

    const act = () => toSvg(model);

    assert.throws(act, /unsafe theme value for sans/);
  });
});

describe('mount with a model', () => {
  it('with a malicious colour, throws and writes nothing into the host', () => {
    const el = { innerHTML: '', clientWidth: 1280, ownerDocument: { defaultView: { innerWidth: 1280 } } };
    const model = { ...autoModel(), theme: { dark: { bg: attack } } };

    const act = () => mount(el, model, { mountFn: () => ({}) });

    assert.throws(act, /unsafe theme value for bg/);
    assert.equal(el.innerHTML, '');
  });
});
