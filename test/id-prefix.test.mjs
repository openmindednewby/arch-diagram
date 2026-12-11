import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/render.js';
import { toHtml } from '../src/page.js';
import { autoModel } from './fixture.mjs';

const ids = (text) => [...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const refs = (text) => [...text.matchAll(/url\(#([^)]+)\)|aria-labelledby="([^"]+)"/g)].map((m) => m[1] ?? m[2]);

describe('render idPrefix', () => {
  it('with two prefixes on one page, returns svgs that share no id', () => {
    const model = autoModel();

    const [a, b] = [render(model, { idPrefix: 'one-' }), render(model, { idPrefix: 'two-' })];

    const shared = ids(a.svg).filter((id) => ids(b.svg).includes(id));
    assert.deepEqual(shared, []);
    assert.ok(ids(a.svg).length > 2);
  });

  it('with a prefix, points every marker and label reference at an id of the same svg', () => {
    const model = autoModel();

    const { svg } = render(model, { idPrefix: 'one-' });

    const own = new Set(ids(svg));
    assert.deepEqual(refs(svg).filter((r) => !own.has(r)), []);
  });

  it('with a prefix, scopes the isolation css to the prefixed svg id', () => {
    const model = autoModel();

    const { css } = render(model, { idPrefix: 'one-' });

    assert.match(css, /#one-map\[data-only="A"\]/);
    assert.doesNotMatch(css, /(^|[^-])#map\b/);
  });

  it('with no prefix, keeps the plain ids', () => {
    const model = autoModel();

    const { svg } = render(model);

    assert.ok(ids(svg).includes('map'));
    assert.ok(ids(svg).includes('mA'));
  });

  it('with a prefix that cannot start an id, throws', () => {
    const model = autoModel();

    const act = () => render(model, { idPrefix: '1x' });

    assert.throws(act, /bad idPrefix: 1x/);
  });
});

describe('toHtml idPrefix', () => {
  it('with a prefix, prefixes every id, selector and script lookup in the page', () => {
    const model = autoModel();

    const { html } = toHtml(model, { idPrefix: 'one-' });

    assert.deepEqual(ids(html).filter((id) => !id.startsWith('one-')), []);
    assert.doesNotMatch(html, /#map\b|getElementById\('(map|frame|anim)'\)/);
    assert.match(html, /getElementById\('one-map'\)/);
  });
});
