import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { planModel } from '../src/plan.js';
import { validatePlan } from '../src/plan-validate.js';
import { renderBest } from '../src/plan-route.js';
import { textOverflows } from '../src/fit.js';
import { fullPlan, oneServer, twoRegions } from './plan-fixture.mjs';

const PLANS = { 'the full plan': fullPlan, 'one server': oneServer, 'two regions': twoRegions };
const VIEWS = ['wide', 'phone'];
const modelOf = (plan, view, on) => planModel(plan, { view, on });
const box = (model, id) => model.nodes.find((n) => n.id === id);
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const mixes = (plan) => Array.from({ length: 2 ** plan.details.length }, (_, bits) => Object.fromEntries(plan.details.map((d, i) => [d.id, Boolean(bits & (2 ** i))])));
const inside = ([a, b], n) => Math.max(a[0], b[0]) > n.x && Math.min(a[0], b[0]) < n.x + n.w && Math.max(a[1], b[1]) > n.y && Math.min(a[1], b[1]) < n.y + n.h;

describe('planModel', () => {
  for (const [name, make] of Object.entries(PLANS)) {
    it(`with ${name}, every request step points right when wide and down on a phone`, () => {
      const plan = make();

      const [wide, phone] = VIEWS.map((view) => modelOf(plan, view));

      for (const [from, to] of plan.flows[0].steps) {
        assert.ok(box(wide, to).x > box(wide, from).x, `${from} to ${to} wide`);
        assert.ok(box(phone, to).y > box(phone, from).y, `${from} to ${to} phone`);
      }
    });

    for (const view of VIEWS) {
      it(`with ${name} on ${view}, no two regions overlap and every part sits in its own region`, () => {
        const { nodes, regions } = modelOf(make(), view);

        regions.forEach((r, i) => regions.slice(i + 1).forEach((s) => assert.equal(overlap(r, s), false, `${r.id} over ${s.id}`)));
        nodes.forEach((n) => assert.deepEqual(regions.filter((r) => overlap(r, n)).map((r) => r.id), [n.region]));
      });

      it(`with ${name} on ${view}, text fits its box in every switch mix`, () => {
        const plan = make();

        const faults = mixes(plan).flatMap((on) => textOverflows(modelOf(plan, view, on)));

        assert.deepEqual(faults, []);
      });

      it(`with ${name} on ${view}, every step is routed, no badge is covered and no arrow crosses a box`, () => {
        const model = modelOf(make(), view);

        const { stats, routes } = renderBest(model, {});

        assert.deepEqual(stats.failures, []);
        assert.equal(stats.badgeConflicts, 0);
        routes.forEach((r) => r.pts.slice(1).forEach((p, i) => model.nodes.forEach((n) => assert.equal(inside([r.pts[i], p], n), false, `${r.flow}${r.idx + 1} over ${n.id}`))));
      });
    }
  }

  it('with side parts, a phone puts each beside the main part it belongs to', () => {
    const model = modelOf(fullPlan(), 'phone');

    const pairs = [['identity', 'lb'], ['broker', 'app1'], ['standby', 'db']];

    for (const [side, main] of pairs) {
      assert.equal(box(model, side).y, box(model, main).y, side);
      assert.ok(box(model, side).x > box(model, main).x, side);
    }
  });

  it('with a build row, wide keeps it left to right below and a phone puts it last', () => {
    const [wide, phone] = VIEWS.map((view) => modelOf(fullPlan(), view));

    const row = ['source', 'build', 'test', 'mon'];

    row.slice(1).forEach((id, i) => assert.ok(box(wide, id).x > box(wide, row[i]).x, id));
    assert.ok(row.every((id) => box(wide, id).y > box(wide, 'app1').y));
    assert.ok(row.every((id) => box(phone, id).y > box(phone, 'backup').y));
  });

  it('with a phone order whose regions would overlap, stacks every part in one column', () => {
    const plan = fullPlan();
    plan.parts.find((p) => p.id === 'identity').region = 'edge';
    plan.parts.find((p) => p.id === 'broker').region = 'edge';

    const { nodes, regions } = modelOf({ ...plan, parts: plan.parts.map((p) => (p.id === 'broker' ? { ...p, order: 1 } : p)) }, 'phone');

    regions.forEach((r, i) => regions.slice(i + 1).forEach((s) => assert.equal(overlap(r, s), false)));
    assert.equal(nodes.length, plan.parts.length);
  });

  it('with a short region name, uses it on a phone only', () => {
    const plan = oneServer();
    plan.regions[1].short = 'Server';

    const labels = VIEWS.map((view) => modelOf(plan, view).regions.find((r) => r.id === 'server').label);

    assert.deepEqual(labels, ['One server', 'Server']);
  });

  it('with a region name wider than its box, wraps it whole to fit', () => {
    const plan = oneServer();
    plan.regions[0].label = 'People who use the service every day';

    const models = VIEWS.map((view) => modelOf(plan, view));

    models.forEach((m) => assert.deepEqual(textOverflows(m), []));
    models.forEach((m) => assert.equal(m.regions[0].labelLines.join(' '), 'People who use the service every day'));
  });

  it('with a long title, wraps it inside the phone box', () => {
    const plan = oneServer();
    plan.parts[1].t = 'Web server with a very long name';

    const model = modelOf(plan, 'phone');

    assert.deepEqual(textOverflows(model), []);
    assert.equal(box(model, 'web').titleLines.join(' '), 'Web server with a very long name');
  });

  it('with a word longer than the box, breaks the word', () => {
    const plan = oneServer();
    plan.parts[1].details.size = 'x'.repeat(90);

    const model = modelOf(plan, 'phone');

    assert.deepEqual(textOverflows(model), []);
    assert.equal(box(model, 'web').s.join('').match(/x/g).length, 90);
  });
});

describe('validatePlan', () => {
  const broken = {
    'two parts in one cell': [(p) => { p.parts[1].order = 0; }, /same row and order/],
    'a region that encloses a foreign part': [(p) => { p.parts[3].region = 'people'; }, /overlap/],
    'a detail kind with no switch': [(p) => { p.parts[1].details.colour = 'red'; }, /unknown detail colour/],
    'a part without an order': [(p) => { delete p.parts[1].order; }, /row and order/],
    'a part in an unknown region': [(p) => { p.parts[1].region = 'moon'; }, /unknown region/],
    'a detail id that cannot be an attribute': [(p) => { p.details[0].id = 'a"b'; }, /bad detail id/],
    'a step to a missing part': [(p) => { p.flows[0].steps[0][1] = 'gone'; }, /unknown endpoint gone/],
    'totals without a value': [(p) => { delete p.totals[0].value; }, /totals/],
  };

  for (const [name, [spoil, message]] of Object.entries(broken)) {
    it(`with ${name}, names the problem`, () => {
      const plan = oneServer();
      spoil(plan);

      const errors = validatePlan(plan);

      assert.match(errors.join('\n'), message);
    });
  }

  it('with the example plans, finds nothing', () => {
    const errors = [oneServer(), twoRegions(), fullPlan()].map(validatePlan);

    assert.deepEqual(errors, [[], [], []]);
  });
});
