import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { layoutModel } from '../src/layout.js';
import { validateModel } from '../src/validate.js';

const layered = () => ({
  layout: 'layers',
  regions: [{ id: 'l1', label: 'Clients' }, { id: 'l2', label: 'Edge' }, { id: 'l3', label: 'Services' }, { id: 'l4', label: 'Data' }],
  nodes: [
    { id: 'web', region: 'l1', t: 'Web' }, { id: 'app', region: 'l1', t: 'App' },
    { id: 'gw', region: 'l2', t: 'Gateway' },
    { id: 'api', region: 'l3', t: 'API' }, { id: 'jobs', region: 'l3', t: 'Jobs' }, { id: 'auth', region: 'l3', t: 'Auth' },
    { id: 'pg', region: 'l4', t: 'Postgres' },
  ],
  flows: [{ id: 'A', name: 'Request', steps: [['web', 'gw', 'calls'], ['gw', 'api', 'routes'], ['api', 'pg', 'reads']] }],
});

describe('layoutModel with layout layers', () => {
  it('with 4 layers, stacks them top to bottom in list order at one shared width', () => {
    const model = layered();

    const m = layoutModel(model);

    const ys = m.regions.map((r) => r.y);
    assert.deepEqual([...ys].sort((a, b) => a - b), ys);
    assert.equal(new Set(m.regions.map((r) => r.x)).size, 1);
    assert.equal(new Set(m.regions.map((r) => r.w)).size, 1);
  });

  it('with 3 nodes in one layer, puts them side by side on one row', () => {
    const model = layered();

    const m = layoutModel(model);

    const row = m.nodes.filter((n) => n.region === 'l3');
    assert.equal(new Set(row.map((n) => n.y)).size, 1);
    assert.equal(new Set(row.map((n) => n.x)).size, 3);
  });
});

describe('validateModel layout', () => {
  it('with an unknown layout name, reports it', () => {
    const model = { ...layered(), layout: 'grid' };

    const errors = validateModel(model);

    assert.deepEqual(errors, ['layout must be "layers" when set']);
  });
});
