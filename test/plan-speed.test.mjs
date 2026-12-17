import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { drawPlan, planModel, renderPlan } from '../src/plan.js';
import { renderBest } from '../src/plan-route.js';
import { fullPlan, oneServer, twoRegions } from './plan-fixture.mjs';
import { allMixes, largePlan } from './plan-large-fixture.mjs';

const MAX_MS = 200;
const MAX_TRIES = 8;
const MAX_STEPS = 250000;
const SMALL_LIMIT = 1;

function timeOf(draw) {
  const start = performance.now();
  draw();
  return performance.now() - start;
}

function bestTime(draw) {
  let best = timeOf(draw);
  for (let n = 1; n < MAX_TRIES && best >= MAX_MS; n++) best = Math.min(best, timeOf(draw));
  return best;
}

const nameOf = (on) => Object.keys(on).filter((id) => on[id]).join(' ') || 'nothing';

describe('renderPlan', () => {
  for (const on of allMixes()) {
    it(`with 18 parts in two regions and ${nameOf(on)} switched on, draws both views in under ${MAX_MS} ms`, () => {
      const plan = largePlan();

      const ms = bestTime(() => renderPlan(plan, { on }));

      assert.ok(ms < MAX_MS, `${Math.round(ms)} ms`);
    });
  }
});

describe('drawPlan', () => {
  for (const view of ['wide', 'phone']) {
    it(`with 18 parts in two regions in the ${view} view, draws every arrow with every badge clear in all 32 mixes`, () => {
      const plan = largePlan();

      const stats = allMixes().map((on) => drawPlan(plan, { view, on }).stats);

      assert.deepEqual(stats.filter((s) => s.failures.length || s.badgeConflicts), []);
      assert.equal(stats.every((s) => s.arrows === plan.flows.flatMap((f) => f.steps).length), true);
    });
  }
});

describe('renderBest', () => {
  it('with a limit of one step, still draws every arrow and stops after the first order', () => {
    const plan = largePlan(), models = ['wide', 'phone'].map((view) => planModel(plan, { view }));

    const drawn = models.map((model) => renderBest(model, {}, SMALL_LIMIT));

    assert.deepEqual(drawn.map((d) => d.stats.failures), [[], []]);
    assert.deepEqual(drawn.map((d) => d.steps > SMALL_LIMIT && d.steps < MAX_STEPS), [true, true], drawn.map((d) => d.steps).join(' '));
  });
});

describe('callers of 0.6.0', () => {
  const plans = { oneServer, twoRegions, fullPlan };
  const expected = JSON.parse(readFileSync(new URL('./baseline-0-6.json', import.meta.url), 'utf8'));

  for (const [name, hash] of Object.entries(expected)) {
    it(`with ${name}, get the same bytes apart from the version`, () => {
      const [id, view, lines] = name.split(' '), plan = plans[id]();
      const on = Object.fromEntries(plan.details.map((d) => [d.id, lines === 'all']));

      const text = JSON.stringify(drawPlan(plan, { view, on }));

      const sameVersion = text.replace(/(data-arch-diagram=\\")\d+\.\d+\.\d+/g, '$10.6.0');
      assert.equal(createHash('sha256').update(sameVersion).digest('hex'), hash);
    });
  }
});
