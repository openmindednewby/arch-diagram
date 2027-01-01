import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/render.js';
import { renderPlan } from '../src/plan.js';

const SAME = { same: true };
const planOf = (steps) => ({
  title: 'Two servers', regions: [{ id: 'r', label: 'Servers' }],
  parts: ['in', 'one', 'two', 'out'].map((id, i) => ({ id, region: 'r', row: i >> 1, order: i % 2, t: id })),
  flows: [{ id: 'A', name: 'Both hear it', steps }],
});
const BOTH = [['in', 'one', 'The event'], ['in', 'two', 'The same event', SAME], ['one', 'out', 'Saved']];
const numbersOn = (svg) => [...svg.matchAll(/<g class="badge"[^>]*><title>([^:]+):/g)].map((m) => m[1]).sort();

describe('steps that happen at the same time', () => {
  it('share one number on their arrows, and the next step goes on from it', () => {
    assert.deepEqual(numbersOn(renderPlan(planOf(BOTH)).svg.wide), ['A1', 'A1', 'A2']);
  });

  it('keep an edge name of their own, so a page can still find each arrow', () => {
    const edges = [...renderPlan(planOf(BOTH)).svg.wide.matchAll(/data-edge="([^"]+)"/g)].map((m) => m[1]).sort();

    assert.deepEqual(edges, ['A1', 'A2', 'A3']);
  });

  it('share one number in the step list', () => {
    const model = { regions: [], nodes: ['in', 'one', 'two', 'out'].map((id, i) => ({ id, t: id, s: [], x: 40 + (i % 2) * 300, y: 40 + (i >> 1) * 200, w: 150, h: 60 })), flows: planOf(BOTH).flows, width: 560, height: 400 };

    assert.deepEqual([...render(model).cards.matchAll(/<span class="sn">([^<]+)</g)].map((m) => m[1]), ['A1', 'A1', 'A2']);
  });

  for (const [name, steps, problem] of [
    ['the first step', [['in', 'one', 'The event', SAME]], /flow A1: the first step has no step before it to share a number with/],
    ['a step with another mark', [['in', 'one', 'The event'], ['in', 'two', 'The same event', { same: 'yes' }]], /flow A2: the mark of a step can only be \{ same: true \}/],
  ]) it(`${name} that asks for it is refused`, () => assert.throws(() => renderPlan(planOf(steps)), problem));
});
