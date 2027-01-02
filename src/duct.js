const NS = 'http://www.w3.org/2000/svg', STEP = 1.5, GAP = 5, WALL = 4;
const round = (n) => Math.round(n * 100) / 100;

/** The path that runs beside `points` ([[x, y], …]) at `offset` units to their side. */
export function laneD(points, offset) {
  const beside = points.map(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)], [bx, by] = points[Math.min(points.length - 1, i + 1)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    return `${round(x - ((by - ay) / length) * offset)},${round(y + ((bx - ax) / length) * offset)}`;
  });
  return `M${beside.join(' L')}`;
}

function pointsOf(path) {
  const total = path.getTotalLength(), count = Math.max(1, Math.round(total / STEP));
  return Array.from({ length: count + 1 }, (_, i) => { const { x, y } = path.getPointAtLength((total * i) / count); return [x, y]; });
}

/** Draws several streams on one connection: a pipe along the arrow, with one line inside for each name in `lanes`. */
export function drawDuct(path, lanes, { prefix = 'ad-', isPipe = true } = {}) {
  const points = pointsOf(path), group = path.ownerDocument.createElementNS(NS, 'g'), width = GAP * lanes.length + WALL;
  const line = (name, d, wide, lane) => {
    const p = path.ownerDocument.createElementNS(NS, 'path');
    for (const [key, value] of Object.entries({ class: `${prefix}duct-${name}`, d, fill: 'none', 'stroke-width': wide })) p.setAttribute(key, value);
    if (lane) p.setAttribute('data-lane', lane);
    group.append(p);
  };
  group.setAttribute('class', `${prefix}duct`);
  if (isPipe) { line('wall', laneD(points, 0), width + 2); line('pipe', laneD(points, 0), width); }
  lanes.forEach((lane, i) => line('lane', laneD(points, (i - (lanes.length - 1) / 2) * GAP), GAP / 2, lane));
  path.parentNode.insertBefore(group, path);
  return group;
}
