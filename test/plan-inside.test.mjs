import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawPlan, planModel, renderPlan } from '../src/plan.js';
import { validatePlan } from '../src/plan-validate.js';
import { render } from '../src/render.js';
import { textOverflows } from '../src/fit.js';

const VIEWS = ['wide', 'phone'];

/** A service that holds its timer, and a connection that holds two private fields. */
function classPlan() {
  const part = (id, row, order, more = {}) => ({ id, region: 'app', row, order, t: id, details: { now: ['one line', 'two lines'] }, ...more });
  return {
    title: 'Classes and what is inside them',
    details: [{ id: 'now', label: 'Now' }],
    regions: [{ id: 'app', label: 'Our server' }, { id: 'out', label: 'Partner' }],
    parts: [
      part('loop', 0, 0), part('connection', 0, 1), { ...part('login', 0, 2), region: 'out' }, { ...part('orders', 1, 2), region: 'out' }, part('reader', 1, 1),
      { id: 'timer', inside: 'loop', t: 'timer', details: { now: ['rings at 13:55'] } }, { id: 'token', inside: 'connection', t: 'token keeper', details: { now: ['token 1'] } }, { id: 'session', inside: 'connection', t: 'open session' },
    ],
    flows: [
      { id: 'A', name: 'Main', steps: [['loop', 'connection', 'open'], ['connection', 'login', 'ask'], ['connection', 'token', 'keep'], ['connection', 'session', 'note']] },
      { id: 'B', name: 'Timer', steps: [['loop', 'timer', 'set'], ['timer', 'loop', 'ring']] },
      { id: 'C', name: 'Read', steps: [['reader', 'connection', 'token?'], ['reader', 'orders', 'read']] },
    ],
  };
}
const boxesOf = (model) => new Map([...model.nodes, ...model.inner].map((n) => [n.id, n]));
const holds = (out, one) => one.x > out.x && one.y > out.y && one.x + one.w < out.x + out.w && one.y + one.h < out.y + out.h;
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const pointsOf = (svg, edge) => [...new RegExp(`data-edge="${edge}"[^>]* d="([^"]+)"`).exec(svg)[1].matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);

describe('a part inside another part', () => {
  for (const view of VIEWS) {
    it(`on ${view}, is drawn within the box of the part that holds it, apart from its neighbours`, () => {
      const model = planModel(classPlan(), { view }), box = boxesOf(model);

      for (const [inner, outer] of [['timer', 'loop'], ['token', 'connection'], ['session', 'connection']]) assert.ok(holds(box.get(outer), box.get(inner)), `${inner} in ${outer}`);
      assert.equal(overlap(box.get('token'), box.get('session')), false);
      model.nodes.forEach((a, i) => model.nodes.slice(i + 1).forEach((b) => assert.equal(overlap(a, b), false, `${a.id} over ${b.id}`)));
      assert.deepEqual(textOverflows(model), []);
    });

    it(`on ${view}, its arrows stay inside the holder and every other arrow stays outside`, () => {
      const plan = classPlan(), box = boxesOf(planModel(plan, { view })), { svg, stats } = drawPlan(plan, { view });
      const isIn = ([x, y], n) => x > n.x && x < n.x + n.w && y > n.y && y < n.y + n.h;

      for (const [edge, outer] of [['A3', 'connection'], ['A4', 'connection'], ['B1', 'loop'], ['B2', 'loop']]) assert.ok(pointsOf(svg, edge).every((p) => isIn(p, box.get(outer)) ), `${edge} in ${outer}`);
      for (const edge of ['A1', 'A2', 'C1', 'C2']) assert.ok(pointsOf(svg, edge).every((p) => !isIn(p, box.get('loop')) && !isIn(p, box.get('connection'))), `${edge} outside`);
      assert.equal(stats.arrows, 8);
      assert.deepEqual([stats.failures, stats.crossings, stats.backward], [[], [], []]);
    });
  }

  it('names its holder in the drawing', () => {
    const { svg, css } = renderPlan(classPlan());

    assert.match(svg.wide, /data-node="timer"[^>]* data-inside="loop"/);
    assert.match(css, /\[data-inside\]/);
  });

  it('can only be linked with the part that holds it', () => {
    const plan = classPlan();
    plan.flows[2].steps.push(['reader', 'token', 'read a private field']);

    assert.deepEqual(validatePlan(plan), ['flow C3: token is inside connection, so only connection can use it: draw the arrow to connection']);
  });

  it('needs a holder that exists and is not inside another part', () => {
    const plan = classPlan();
    plan.parts.find((p) => p.id === 'timer').inside = 'nobody';
    plan.parts.find((p) => p.id === 'session').inside = 'token';

    assert.deepEqual(validatePlan(plan), ['part timer: inside names an unknown part nobody', 'part session: token is itself inside another part']);
  });

  for (const [name, change, problem] of [
    ['a holder name that is markup', { inside: 'loop"><script>' }, /part timer: inside must name a node/],
    ['a count that is markup', { count: '2<script>' }, /node timer: count must be an integer above 1/],
    ['a badge that is markup', { badge: '2<script>' }, /node timer: badge must be an integer from 0 to 999/],
    ['a place that is markup', { x: '1"><script>' }, /part timer: needs x, y, w and h as numbers/],
  ]) {
    it(`with ${name} in a model given to render, is refused`, () => {
      const model = planModel(classPlan());
      Object.assign(model.inner.find((n) => n.id === 'timer'), change);

      assert.throws(() => render(model), problem);
    });
  }

  it('with a holder text height that is markup in a model given to render, is refused', () => {
    const model = planModel(classPlan());
    model.nodes.find((n) => n.id === 'loop').own = '1"><script>';

    assert.throws(() => render(model), /node loop: own must be a number/);
  });
});
