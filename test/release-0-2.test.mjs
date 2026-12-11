import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { render } from '../src/render.js';
import { embedCss } from '../src/embed.js';
import { findCrossings } from '../src/crossings.js';
import { autoModel } from './fixture.mjs';
import { wallModel } from './fixture-wall.mjs';

const edge = (id, a, b, pts) => ({ flow: { id }, idx: 0, step: [a, b], pts });
const median = (list) => [...list].sort((x, y) => x - y)[Math.floor(list.length / 2)];

describe('findCrossings', () => {
  it('with two unrelated arrows forming a plus, returns one pair', () => {
    const routed = [edge('A', 'p', 'q', [[0, 50], [100, 50]]), edge('B', 'r', 's', [[50, 0], [50, 100]])];

    const pairs = findCrossings(routed);

    assert.equal(pairs.length, 1);
  });

  it('with crossing arrows that share an end node, returns no pair', () => {
    const routed = [edge('A', 'p', 'q', [[0, 50], [100, 50]]), edge('B', 'p', 's', [[50, 0], [50, 100]])];

    const pairs = findCrossings(routed);

    assert.deepEqual(pairs, []);
  });
});

describe('render routing', () => {
  it('with a column-long arrow walling other arrows in, routes all 11 steps with 0 crossings', () => {
    const model = wallModel();

    const { stats } = render(model);

    assert.deepEqual({ arrows: stats.arrows, failures: stats.failures, crossings: stats.crossings }, { arrows: 11, failures: [], crossings: [] });
  });

  it('with 20 nodes, renders in under 150 ms (median of 5)', () => {
    const model = wallModel();
    render(model);
    const times = [];

    for (let k = 0; k < 5; k++) { const t = performance.now(); render(model); times.push(performance.now() - t); }

    assert.equal(model.nodes.length, 20);
    assert.ok(median(times) < 150, `median ${median(times).toFixed(0)} ms`);
  });
});

describe('render data hooks', () => {
  it('with any model, tags regions, nodes, arrows and badges with data attributes and sets xmlns', () => {
    const model = { ...autoModel(), nodes: autoModel().nodes.map((n) => (n.id === 'db' ? { ...n, kind: 'store' } : n)) };

    const { svg } = render(model);

    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /);
    assert.match(svg, /<g class="region" data-region="core">/);
    assert.match(svg, /data-node="db" data-kind="store"/);
    assert.match(svg, /<g data-f="A" data-flow="A"><path class="fp" data-edge="A1" data-from="user" data-to="web" /);
    assert.match(svg, /<g class="badge" data-f="B" data-flow="B">/);
  });
});

describe('embedCss', () => {
  it('with a prefix, scopes every rule and variable to the prefixed svg and writes nothing on :root, body or *', () => {
    const model = autoModel();

    const css = embedCss(model, { idPrefix: 'one-' });

    const selectors = css.replace(/@keyframes[^{]+\{[^{}]*\{[^{}]*\}\}/g, '').replace(/@media[^{]+\{/g, '').match(/(^|\})[^{}]+\{/g).map((s) => s.replace(/^\}|\{$/g, '').trim()).filter(Boolean);
    assert.deepEqual(selectors.filter((s) => !s.includes('#one-map')), []);
    assert.match(css, /#one-map\{--bg:/);
    assert.match(css, /@keyframes one-run/);
  });
});

describe('browser entry', () => {
  it('with every src file except node.js, imports no json and no node: module', () => {
    const dir = new URL('../src/', import.meta.url);
    const files = readdirSync(dir).filter((f) => f !== 'node.js');

    const offenders = files.filter((f) => /from '[^']+\.json'|from 'node:/.test(readFileSync(new URL(f, dir), 'utf8')));

    assert.deepEqual(offenders, []);
  });
});
