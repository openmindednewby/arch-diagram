import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../src/render.js';
import { embedCss } from '../src/embed.js';
import { findCrossings } from '../src/crossings.js';
import { autoModel } from './fixture.mjs';

const regulated = () => JSON.parse(readFileSync(new URL('./fixture-regulated.json', import.meta.url), 'utf8'));
const edge = (id, a, b, pts) => ({ flow: { id }, idx: 0, step: [a, b], pts });

describe('findCrossings overlap', () => {
  it('with two unrelated arrows running along the same line, returns one pair', () => {
    const routed = [edge('D', 'p', 'q', [[0, 488], [48, 488], [48, 504]]), edge('F', 'r', 's', [[48, 472], [48, 496], [16, 496]])];

    const pairs = findCrossings(routed);

    assert.equal(pairs.length, 1);
  });

  it('with two unrelated arrows meeting only at one point, returns no pair', () => {
    const routed = [edge('D', 'p', 'q', [[0, 50], [50, 50]]), edge('F', 'r', 's', [[50, 50], [50, 100]])];

    const pairs = findCrossings(routed);

    assert.deepEqual(pairs, []);
  });
});

describe('render regulated sizing model', () => {
  it('with stacked nodes whose port stubs share a cell, routes every step with 0 crossings and 0 badge conflicts', () => {
    const model = regulated();

    const { stats } = render(model);

    assert.deepEqual({ failures: stats.failures, badgeConflicts: stats.badgeConflicts, crossings: stats.crossings }, { failures: [], badgeConflicts: 0, crossings: [] });
  });
});

describe('flowIsolation', () => {
  it('with hide, writes display:none for the other flows and no opacity dim', () => {
    const model = autoModel();

    const { css } = render(model, { flowIsolation: 'hide' });

    assert.match(css, /#map\[data-only="A"\] \[data-f\]:not\(\[data-f="A"\]\)\{display:none\}/);
    assert.doesNotMatch(css, /opacity:\.07/);
  });

  it('with no option, keeps the opacity dim', () => {
    const model = autoModel();

    const css = embedCss(model, { idPrefix: 'x-' });

    assert.match(css, /#x-map\[data-only="A"\] \[data-f\]:not\(\[data-f="A"\]\)\{opacity:\.07;animation:none\}/);
  });

  it('with an unknown mode, throws', () => {
    const model = autoModel();

    const act = () => render(model, { flowIsolation: 'blur' });

    assert.throws(act, /bad flowIsolation: blur/);
  });
});
