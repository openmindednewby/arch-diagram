import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../examples/${name}.json`, import.meta.url), 'utf8'));

export const oneServer = () => read('plan-one-server');
export const twoRegions = () => read('plan-two-regions');

/** A plan with a side row, a standby beside the database and its own build row: the shape of a full system. */
export function fullPlan() {
  const part = (id, region, row, order, details = {}) => ({ id, region, row, order, t: id, details: { size: ['2 CPUs, 4 GB'], ...details } });
  const flow = (id, ...steps) => ({ id, name: `Flow ${id}`, steps: steps.map(([a, b]) => [a, b, `${a} to ${b}`]) });
  return {
    title: 'Full system',
    details: [{ id: 'size', label: 'Size' }, { id: 'cost', label: 'Cost' }],
    regions: ['people', 'edge', 'app', 'data', 'second', 'hosted', 'ops'].map((id) => ({ id, label: id })),
    parts: [
      part('users', 'people', 1, 0), part('dns', 'edge', 1, 1), part('lb', 'edge', 1, 2), part('app1', 'app', 1, 3), part('db', 'data', 1, 4), part('backup', 'data', 1, 5),
      part('identity', 'hosted', 0, 2), part('broker', 'hosted', 0, 3), part('standby', 'second', 0, 5), part('files', 'data', 2, 5),
      part('source', 'ops', 2, 0), part('build', 'ops', 2, 1), part('test', 'ops', 2, 2), part('mon', 'ops', 2, 3),
    ],
    flows: [
      flow('A', ['users', 'dns'], ['dns', 'lb'], ['lb', 'app1'], ['app1', 'db']), flow('B', ['users', 'identity'], ['identity', 'app1']), flow('C', ['app1', 'files']), flow('D', ['app1', 'broker']),
      flow('F', ['source', 'build'], ['build', 'test'], ['build', 'app1']), flow('G', ['db', 'backup'], ['files', 'backup']), flow('H', ['db', 'standby']), flow('I', ['app1', 'mon']),
    ],
  };
}
