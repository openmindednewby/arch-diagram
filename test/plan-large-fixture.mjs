const DETAILS = ['size', 'cost', 'data', 'ports', 'notes'];
const LINES = { size: ['4 CPUs, 16 GB', '200 GB disk'], cost: ['EUR 120 a month'], data: ['Keeps 30 days of records in two copies'], ports: ['443, 8443'], notes: ['Restarts by itself when a check fails', 'Updated once a week'] };
const LAYOUT = [
  ['users', 'people', 1, 0], ['names', 'edge', 1, 1], ['lb', 'edge', 1, 2], ['web', 'first', 1, 3], ['api', 'first', 1, 4], ['db', 'first', 1, 5], ['backup', 'first', 1, 6],
  ['identity', 'hosted', 0, 2], ['queue', 'hosted', 0, 3], ['mail', 'hosted', 0, 4],
  ['lb2', 'second', 2, 2], ['web2', 'second', 2, 3], ['api2', 'second', 2, 4], ['db2', 'second', 2, 5],
  ['source', 'ops', 3, 0], ['build', 'ops', 3, 1], ['images', 'ops', 3, 2], ['watch', 'ops', 3, 3],
];
const FLOWS = {
  A: ['users names', 'names lb', 'lb web', 'web api', 'api db'],
  B: ['users identity', 'identity web'],
  C: ['names lb2', 'lb2 web2', 'web2 api2', 'api2 db2'],
  D: ['api queue', 'queue mail'],
  E: ['db db2'],
  F: ['db backup'],
  G: ['source build', 'build images'],
  H: ['images web', 'images web2'],
  I: ['api watch', 'api2 watch'],
  J: ['users lb2'],
};

/** A neutral system of 18 parts in two regions with 10 flows, some from the first main-row parts to the second region. */
export function largePlan() {
  return {
    title: 'Two regions',
    details: DETAILS.map((id) => ({ id, label: id })),
    regions: ['people', 'edge', 'first', 'hosted', 'second', 'ops'].map((id) => ({ id, label: id })),
    parts: LAYOUT.map(([id, region, row, order]) => ({ id, region, row, order, t: id, details: LINES })),
    flows: Object.entries(FLOWS).map(([id, steps]) => ({ id, name: `Flow ${id}`, steps: steps.map((s) => [...s.split(' '), s.replace(' ', ' to ')]) })),
  };
}

/** Every on / off choice of the plan's five switches. */
export const allMixes = () => Array.from({ length: 2 ** DETAILS.length }, (_, n) => Object.fromEntries(DETAILS.map((id, i) => [id, Boolean(n & (1 << i))])));
