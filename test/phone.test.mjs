import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { layoutModel } from '../src/layout.js';
import { stackModel, isAutoLayout } from '../src/stack.js';
import { textOverflows } from '../src/fit.js';
import { toHtml } from '../src/page.js';
import { autoModel } from './fixture.mjs';

describe('stackModel', () => {
  it('with an auto model at 360, puts every region in one column inside the phone width', () => {
    const model = autoModel();

    const m = layoutModel(stackModel(model));

    assert.equal(new Set(m.regions.map((r) => r.x)).size, 1);
    assert.ok(m.width <= 360, `width ${m.width}`);
  });

  it('with an auto model at 360, keeps every title, subtitle and region label inside its box', () => {
    const model = autoModel();

    const overflows = textOverflows(layoutModel(stackModel(model)));

    assert.deepEqual(overflows, []);
  });

  it('with an auto model at 1280, keeps the wide layout under 1280 with no text overflow', () => {
    const model = autoModel();

    const m = layoutModel(model);

    assert.ok(m.width <= 1280);
    assert.deepEqual(textOverflows(m), []);
  });
});

describe('textOverflows', () => {
  it('with a subtitle longer than its node, names the node', () => {
    const m = layoutModel({ regions: [{ id: 'r', label: 'R' }], nodes: [{ id: 'n', region: 'r', t: 'N', s: ['a subtitle far too long for a node box'] }], flows: [] });

    const overflows = textOverflows(m);

    assert.deepEqual(overflows, ['n']);
  });
});

describe('isAutoLayout', () => {
  it('with a fixed region, returns false so the page keeps one diagram', () => {
    const model = { ...autoModel(), regions: [{ id: 'x', label: 'X', x: 0, y: 0, w: 10, h: 10 }] };

    const auto = isAutoLayout(model);

    assert.equal(auto, false);
  });
});

describe('toHtml phone view', () => {
  it('with an auto model, adds a stacked phone diagram shown only below 720 px', () => {
    const model = autoModel();

    const { html } = toHtml(model);

    assert.match(html, /id="phmap"/);
    assert.match(html, /@media \(max-width:719px\)\{#frame,#tools\{display:none\}/);
  });

  it('with phone set to false, emits only the wide diagram', () => {
    const model = { ...autoModel(), phone: false };

    const { html } = toHtml(model);

    assert.doesNotMatch(html, /id="phmap"/);
  });
});
