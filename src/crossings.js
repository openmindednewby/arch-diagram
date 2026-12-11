const segsOf = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);

function crosses([p, q], [r, s]) {
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
  if (!d) return false;
  const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d;
  const u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
  return t > 0 && t < 1 && u > 0 && u < 1;
}

function overlaps([p, q], [r, s]) {
  const axis = p[0] === q[0] && r[0] === s[0] && p[0] === r[0] ? 1 : p[1] === q[1] && r[1] === s[1] && p[1] === r[1] ? 0 : -1;
  if (axis < 0) return false;
  const lo = Math.max(Math.min(p[axis], q[axis]), Math.min(r[axis], s[axis])), hi = Math.min(Math.max(p[axis], q[axis]), Math.max(r[axis], s[axis]));
  return hi > lo;
}

const meets = (s, t) => crosses(s, t) || overlaps(s, t);

const shareEnd = (a, b) => a.step[0] === b.step[0] || a.step[0] === b.step[1] || a.step[1] === b.step[0] || a.step[1] === b.step[1];

/** Returns every pair of routed arrows with no shared end node whose paths properly cross or run along the same line. */
export function findCrossings(routed) {
  const segs = routed.map((r) => segsOf(r.pts));
  const out = [];
  for (let i = 0; i < routed.length; i++) for (let j = i + 1; j < routed.length; j++) {
    if (shareEnd(routed[i], routed[j])) continue;
    if (segs[i].some((s) => segs[j].some((t) => meets(s, t)))) out.push({ a: routed[i], b: routed[j] });
  }
  return out;
}

/** Returns the crossing pairs as labels such as "A1 x B2". */
export const crossingLabels = (pairs) => pairs.map(({ a, b }) => `${a.flow.id}${a.idx + 1} x ${b.flow.id}${b.idx + 1}`);
