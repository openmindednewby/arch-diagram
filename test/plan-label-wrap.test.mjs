import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { planModel, renderPlan } from '../src/plan.js';
import { textOverflows } from '../src/fit.js';
import { regionOverlaps } from '../src/plan-layout.js';
import { oneServer } from './plan-fixture.mjs';

const LONG = 'Nuremberg and Falkenstein data centres';
const longLabelPlan = () => {
  const plan = oneServer();
  plan.regions = plan.regions.map((r) => (r.id === 'away' ? { ...r, label: LONG } : r));
  return plan;
};
const regionText = (svg) => [...svg.matchAll(/data-region="away"><rect[^>]*\/><text[^>]*>(.*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

describe('planModel', () => {
  for (const view of ['wide', 'phone']) {
    it(`with a region label wider than its frame on ${view}, wraps it whole onto more lines`, () => {
      const plan = longLabelPlan();

      const model = planModel(plan, { view });

      const away = model.regions.find((r) => r.id === 'away');
      assert.equal(away.labelLines.join(' '), LONG);
      assert.ok(away.labelLines.length > 1);
      assert.deepEqual(textOverflows(model), []);
      assert.deepEqual(regionOverlaps(model.regions), []);
      model.nodes.filter((n) => n.region === 'away').forEach((n) => assert.ok(n.y >= away.y + 32 + 15 * (away.labelLines.length - 1), n.id));
    });
  }
});

describe('renderPlan', () => {
  it('with a region label wider than its frame, draws the full label and no ellipsis', () => {
    const plan = longLabelPlan();

    const out = renderPlan(plan);

    for (const view of ['wide', 'phone']) {
      assert.deepEqual(regionText(out.svg[view]), [LONG], view);
      assert.equal(out.svg[view].includes('…'), false, view);
    }
  });
});
