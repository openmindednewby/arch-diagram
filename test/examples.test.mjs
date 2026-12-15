import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { render } from '../src/render.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'examples');
const read = (name) => readFileSync(join(dir, name), 'utf8');

describe('example models', () => {
  for (const name of ['architecture.json', 'components.json', 'flow.json']) {
    it(`with ${name}, fits in 25 lines and routes every step`, () => {
      const text = read(name);

      const out = render(JSON.parse(text));

      assert.ok(text.trimEnd().split('\n').length <= 25, `${name} has more than 25 lines`);
      assert.deepEqual(out.stats.failures, []);
    });
  }

  it('with the minimal example, has at least 5 nodes and 2 flows', () => {
    const model = JSON.parse(read('architecture.json'));

    const sizes = { nodes: model.nodes.length, flows: model.flows.length };

    assert.ok(sizes.nodes >= 5 && sizes.flows >= 2);
  });
});
