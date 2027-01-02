import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawDuct, laneD } from '../src/index.js';

const element = (name) => ({ name, attrs: {}, children: [], setAttribute(key, value) { this.attrs[key] = value; }, append(child) { this.children.push(child); } });
const arrow = () => {
  const parent = { added: [], insertBefore(node) { this.added.push(node); } };
  return { ownerDocument: { createElementNS: (_, name) => element(name) }, parentNode: parent, getTotalLength: () => 3, getPointAtLength: (at) => ({ x: at, y: 0 }) };
};

test('a lane runs beside the line, at its offset', () => {
  assert.equal(laneD([[0, 0], [10, 0]], 2), 'M0,2 L10,2');
  assert.equal(laneD([[0, 0], [0, 10]], 2), 'M-2,0 L-2,10');
});

test('two streams on one connection are one pipe with two lines', () => {
  const path = arrow(), group = drawDuct(path, ['public', 'private']);
  assert.deepEqual(path.parentNode.added, [group]);
  assert.deepEqual(group.children.map((c) => c.attrs['data-lane'] ?? c.attrs.class), ['ad-duct-wall', 'ad-duct-pipe', 'public', 'private']);
  assert.notEqual(group.children[2].attrs.d, group.children[3].attrs.d);
});

test('without the pipe only the lines are drawn', () => {
  assert.equal(drawDuct(arrow(), ['a', 'b'], { isPipe: false }).children.length, 2);
});
