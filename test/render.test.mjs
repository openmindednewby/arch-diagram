import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { render } from '../src/render.js';
import { toHtml } from '../src/page.js';
import { autoModel } from './fixture.mjs';

describe('render', () => {
  it('with the same model twice, returns byte-identical svg and legend', () => {
    const first = render(autoModel());

    const second = render(autoModel());

    assert.equal(second.svg, first.svg);
    assert.equal(second.legend, first.legend);
  });

  it('with a seed, returns byte-identical output on repeat and routes every step', () => {
    const model = { ...autoModel(), routing: { seed: 237 } };

    const [a, b] = [render(model), render(model)];

    assert.equal(a.svg, b.svg);
    assert.deepEqual(a.stats, { arrows: 5, failures: [], badgeConflicts: a.stats.badgeConflicts, crossings: [] });
  });

  it('with later, actor and count nodes, emits the dashed class, round corners and the x N mark', () => {
    const model = autoModel();

    const { svg, css } = render(model);

    assert.match(svg, /<g class="node later" data-node="queue" data-kind="node" data-in="B">/);
    assert.match(svg, /rx="16"\/><text class="nt"[^>]*>User</);
    assert.match(svg, /<text class="nc"[^>]*>×3<\/text>/);
    assert.match(css, /#map \.nc\{/);
  });

  it('with two flows, returns a legend with an all chip plus one chip per flow', () => {
    const model = autoModel();

    const { legend } = render(model);

    assert.deepEqual(legend.match(/data-pick="[^"]+"/g), ['data-pick="all"', 'data-pick="A"', 'data-pick="B"']);
  });

  it('with an invalid model, throws instead of drawing', () => {
    const model = { ...autoModel(), flows: [{ id: 'A', name: 'x', steps: [['user', 'nope', 'x']] }] };

    const act = () => render(model);

    assert.throws(act, /unknown endpoint nope/);
  });
});

describe('toHtml', () => {
  it('with label overrides, uses them and stays self-contained', () => {
    const model = { ...autoModel(), labels: { allFlows: 'Alle' } };

    const { html } = toHtml(model);

    assert.match(html, />Alle<\/button>/);
    assert.doesNotMatch(html, /<script src=|<link /);
  });
});

describe('browser entry', () => {
  it('with every src file except node.js, imports no node: module', () => {
    const dir = new URL('../src/', import.meta.url);
    const files = readdirSync(dir).filter((f) => f !== 'node.js');

    const offenders = files.filter((f) => /from 'node:/.test(readFileSync(new URL(f, dir), 'utf8')));

    assert.deepEqual(offenders, []);
  });
});
