const BADGE_W = 24;
const BADGE_THIN = 14;
const HIT = 10;
const CONFLICT_COST = 100;

const segsOf = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);
const hitsRect = ([[x1, y1], [x2, y2]], r, pad) => {
  const minx = Math.min(x1, x2), maxx = Math.max(x1, x2), miny = Math.min(y1, y2), maxy = Math.max(y1, y2);
  return maxx >= r.x - pad && minx <= r.x + r.w + pad && maxy >= r.y - pad && miny <= r.y + r.h + pad;
};
const rectsOverlap = (a, b, pad) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

function conflicts(box, ctx, { r, segs, si, most }) {
  let c = 0;
  for (const n of ctx.nodes) if (rectsOverlap(box, n, 1)) c += HIT;
  for (const l of ctx.labels) if (rectsOverlap(box, l, 3)) c += HIT;
  for (const bb of ctx.badges) if (rectsOverlap(box, bb, 2)) c += HIT;
  for (const o of ctx.routed) {
    if (c > most) return c;
    if (o === r) { segs.forEach((s, k) => { if (k !== si && hitsRect(s, box, 0.5)) c += HIT; }); continue; }
    for (const s of ctx.segs.get(o)) if (hitsRect(s, box, 0.5)) c += HIT;
  }
  return c;
}

function bestOnSegment(r, segs, si, ctx, best) {
  const [a, b] = segs[si];
  const len = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
  for (let d = 0; d <= len; d += 4) {
    const t = len ? d / len : 0.5;
    const cx = a[0] + (b[0] - a[0]) * t, cy = a[1] + (b[1] - a[1]) * t;
    const fromEnd = Math.abs(r.pts.at(-1)[0] - cx) + Math.abs(r.pts.at(-1)[1] - cy);
    const fromStart = Math.abs(r.pts[0][0] - cx) + Math.abs(r.pts[0][1] - cy);
    if (fromEnd < 15 || fromStart < 4 || len < 16) continue;
    for (const vert of [a[0] === b[0], a[0] !== b[0]]) {
      const bw = vert ? BADGE_THIN : BADGE_W, bh = vert ? BADGE_W : BADGE_THIN;
      const box = { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, vert };
      const scoreWith = (c) => c * CONFLICT_COST + Math.abs(t - 0.5) * 4 - Math.min(len, 200) / 40;
      if (best && scoreWith(0) >= best.score) continue;
      const c = conflicts(box, ctx, { r, segs, si, most: best ? (best.score - scoreWith(0)) / CONFLICT_COST + 1 : Infinity });
      const score = scoreWith(c);
      if (!best || score < best.score) best = { score: score + (vert === (a[0] === b[0]) ? 0 : 2), c, box };
    }
  }
  return best;
}

/** Places one step badge per routed arrow, away from nodes, labels, other badges and other arrows. */
export function placeBadges(routed, nodes, labels) {
  const badges = [];
  const conflicted = [];
  const ctx = { nodes, labels, badges, routed, segs: new Map(routed.map((r) => [r, segsOf(r.pts)])) };
  for (const r of routed) {
    const segs = ctx.segs.get(r);
    let best = null;
    for (let si = 0; si < segs.length; si++) best = bestOnSegment(r, segs, si, ctx, best);
    if (!best) { const [a, b] = segs[0]; best = { c: 99, box: { x: (a[0] + b[0]) / 2 - 12, y: (a[1] + b[1]) / 2 - 7, w: 24, h: 14 } }; }
    if (best.c) conflicted.push(r);
    badges.push({ ...best.box, r });
  }
  return { badges, badgeConflicts: conflicted.length, conflicted };
}
