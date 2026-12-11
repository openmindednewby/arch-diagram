import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeGrid, route, pathD } from '../src/router.js';

const box = (x, y) => ({ x, y, w: 64, h: 48 });
const insideAny = (pt, rects) => rects.some((r) => pt[0] > r.x && pt[0] < r.x + r.w && pt[1] > r.y && pt[1] < r.y + r.h);

describe('route', () => {
  it('with a wall between two boxes, returns an orthogonal path that never enters the wall', () => {
    const a = box(16, 96), b = box(320, 96), wall = { x: 160, y: 40, w: 32, h: 200 };
    const grid = makeGrid(400, 320, [a, b, wall].map((r) => ({ ...r, pad: 8 })));

    const pts = route(grid, a, b);

    assert.ok(pts.every((p, i) => i === 0 || p[0] === pts[i - 1][0] || p[1] === pts[i - 1][1]));
    assert.ok(pts.slice(1, -1).every((p) => !insideAny(p, [wall])));
  });

  it('with the target walled in, returns null', () => {
    const a = box(16, 16), b = box(200, 200);
    const grid = makeGrid(400, 400, [{ ...a, pad: 8 }, { x: 160, y: 160, w: 160, h: 160, pad: 8 }]);

    const pts = route(grid, a, b);

    assert.equal(pts, null);
  });
});

describe('pathD', () => {
  it('with one corner, returns a move, a line and a rounded corner', () => {
    const pts = [[0, 0], [40, 0], [40, 40]];

    const d = pathD(pts);

    assert.equal(d, 'M0,0 L34,0 Q40,0 40,6 L40,40');
  });
});
