/** Returns the distinct numbers of a list, smallest first. */
export function uniqueSorted(list) {
  return [...new Set(list)].sort((a, b) => a - b);
}

/** Returns the wide grid cell of every part: order is the column, row is the row. */
export function wideCells(parts) {
  return new Map(parts.map((p) => [p.id, { col: p.order, row: p.row }]));
}

const sends = (steps, a, b) => steps.some(([from, to]) => from === a.id && to === b.id);

function mainRowOf(parts, flows) {
  const ids = new Set(flows.length ? flows[0].steps.flatMap(([a, b]) => [a, b]) : parts.map((p) => p.id));
  const hits = (row) => parts.filter((p) => p.row === row && ids.has(p.id)).length;
  return uniqueSorted(parts.map((p) => p.row)).reduce((best, row) => (hits(row) > hits(best) ? row : best));
}

function rowBeside(part, spine, steps, taken) {
  const linked = spine.filter((s) => sends(steps, part, s) || sends(steps, s, part)).map((s) => s.order);
  const order = linked.length ? Math.min(Math.max(part.order, Math.min(...linked)), Math.max(...linked)) : part.order;
  let row = Math.max(0, spine.findLastIndex((s) => s.order <= order));
  while (taken.has(row)) row += 1;
  return row;
}

function sideCells(side, spine, steps) {
  const taken = new Set();
  return side.map((p) => {
    const row = rowBeside(p, spine, steps, taken);
    taken.add(row);
    return [p.id, { col: 1, row }];
  });
}

function ownRowCells(parts, start) {
  const keyOf = (p) => `${p.row} ${p.region}`;
  let next = start;
  return [...new Set(parts.map(keyOf))].flatMap((key) => {
    const list = parts.filter((p) => keyOf(p) === key), first = next;
    next += Math.ceil(list.length / 2);
    return list.map((p, i) => {
      const line = Math.floor(i / 2), reversed = line % 2 === 1;
      return [p.id, { row: first + line, col: reversed ? 1 - (i % 2) : i % 2 }];
    });
  });
}

/** Returns the phone cells: the first flow's row runs down, parts above it sit beside it, other rows follow in pairs. */
export function phoneCells(parts, flows) {
  const main = mainRowOf(parts, flows), steps = flows.flatMap((f) => f.steps);
  const mainRegions = new Set(parts.filter((p) => p.row === main).map((p) => p.region));
  const isOwnRow = (p) => p.row > main && !mainRegions.has(p.region);
  const spine = parts.filter((p) => p.row >= main && !isOwnRow(p)).sort((a, b) => a.order - b.order || sends(steps, b, a) - sends(steps, a, b) || a.row - b.row);
  const side = sideCells(parts.filter((p) => p.row < main).sort((a, b) => a.order - b.order || b.row - a.row), spine, steps);
  const ownRows = parts.filter(isOwnRow).sort((a, b) => a.row - b.row || a.order - b.order);
  const start = Math.max(spine.length, ...side.map(([, cell]) => cell.row + 1));
  return new Map([...spine.map((p, row) => [p.id, { col: 0, row }]), ...side, ...ownRowCells(ownRows, start)]);
}

/** Returns one-column cells with the parts of each region together. */
export function stackCells(parts, flows) {
  const cells = phoneCells(parts, flows);
  const ranked = [...parts].sort((a, b) => cells.get(a.id).row - cells.get(b.id).row || cells.get(a.id).col - cells.get(b.id).col);
  const regions = [...new Set(ranked.map((p) => p.region))];
  return new Map(regions.flatMap((id) => ranked.filter((p) => p.region === id)).map((p, row) => [p.id, { col: 0, row }]));
}
