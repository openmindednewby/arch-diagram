import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateModel, assertValid } from '../src/validate.js';
import { autoModel } from './fixture.mjs';

describe('validateModel', () => {
  it('with a valid auto-layout model, returns no errors', () => {
    const model = autoModel();

    const errors = validateModel(model);

    assert.deepEqual(errors, []);
  });

  it('with a flow step to an unknown id, names the step and the id', () => {
    const model = autoModel();
    model.flows[0].steps.push(['api', 'ghost', 'x']);

    const errors = validateModel(model);

    assert.deepEqual(errors, ['flow A4: unknown endpoint ghost']);
  });

  it('with a duplicate id and a node without region or x/y, returns both errors', () => {
    const model = autoModel();
    model.nodes.push({ id: 'web', t: 'Copy' });

    const errors = validateModel(model);

    assert.deepEqual(errors, ['duplicate id: web', 'node web: needs x/y or a known region']);
  });

  it('with a count of 1 and a zero seed, rejects both', () => {
    const model = { ...autoModel(), routing: { seed: 0 } };
    model.nodes[1].count = 1;

    const errors = validateModel(model);

    assert.deepEqual(errors, ['node web: count must be an integer above 1', 'routing.seed must be a positive integer']);
  });
});

describe('assertValid', () => {
  it('with missing arrays, throws', () => {
    const model = { nodes: [] };

    const act = () => assertValid(model);

    assert.throws(act, /regions, nodes and flows/);
  });
});
