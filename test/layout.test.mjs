import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { layoutModel } from '../src/layout.js';
import { autoModel } from './fixture.mjs';

const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (n, r) => n.x >= r.x && n.y >= r.y && n.x + n.w <= r.x + r.w && n.y + n.h <= r.y + r.h;

describe('layoutModel', () => {
  it('with nodes that carry only a region, places each inside its region without overlap', () => {
    const model = autoModel();

    const m = layoutModel(model);

    const region = new Map(m.regions.map((r) => [r.id, r]));
    assert.ok(m.nodes.every((n) => inside(n, region.get(n.region))));
    assert.ok(m.nodes.every((a, i) => m.nodes.every((b, j) => i === j || !overlap(a, b))));
    assert.ok(m.regions.every((a, i) => m.regions.every((b, j) => i === j || !overlap(a, b))));
    assert.ok(m.width >= Math.max(...m.regions.map((r) => r.x + r.w)));
  });

  it('with cols 2, puts the second node beside the first and the third below', () => {
    const model = autoModel();

    const m = layoutModel(model);

    const [web, api, db] = ['web', 'api', 'db'].map((id) => m.nodes.find((n) => n.id === id));
    assert.equal(web.y, api.y);
    assert.ok(api.x > web.x);
    assert.equal(db.x, web.x);
    assert.ok(db.y > web.y);
  });

  it('with absolute x/y/w/h given, keeps them unchanged and does not mutate the input', () => {
    const model = { width: 400, height: 300, regions: [{ id: 'r', label: 'R', x: 4, y: 4, w: 200, h: 200 }], nodes: [{ id: 'n', t: 'N', x: 24, y: 40, w: 100, h: 64 }], flows: [] };
    const before = JSON.stringify(model);

    const m = layoutModel(model);

    assert.deepEqual([m.nodes[0].x, m.nodes[0].y, m.regions[0].w, m.width], [24, 40, 200, 400]);
    assert.equal(JSON.stringify(model), before);
  });
});
