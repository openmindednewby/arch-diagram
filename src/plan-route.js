import { renderRouted } from './render.js';
import { fitsAnother } from './routing.js';

const SEEDS = [undefined, 3, 7, 11, 19, 23, 42, 77, 101, 137];
const COST = { failure: 1e6, crossing: 1e4, badge: 1e3, bentMain: 200, cut: 50, uneven: 2 };

const segsOf = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);
const between = (v, a, b) => v > Math.min(a, b) && v < Math.max(a, b);
const cuts = ([a, b], [c, d]) => a[1] === b[1] && c[0] === d[0] && between(c[0], a[0], b[0]) && between(a[1], c[1], d[1]);

function cutCount(routes) {
  const segs = routes.flatMap((r, i) => segsOf(r.pts).map((s) => ({ i, s })));
  return segs.reduce((n, one) => n + segs.filter((two) => one.i !== two.i && cuts(one.s, two.s)).length, 0);
}

const lineKey = ([[x1, y1], [, y2]]) => (y1 === y2 ? `y${y1}` : `x${x1}`);

function scoreOf({ out, routes }, mainFlow) {
  const main = routes.filter((r) => r.flow === mainFlow), { failures, crossings, badgeConflicts } = out.stats;
  const faults = failures.length * COST.failure + crossings.length * COST.crossing + badgeConflicts * COST.badge;
  const crooked = main.filter((r) => r.pts.length > 2).length * COST.bentMain + new Set(main.map((r) => lineKey(r.pts))).size * COST.uneven;
  return faults + crooked + cutCount(routes) * COST.cut + routes.reduce((n, r) => n + r.pts.length - 2, 0);
}

/** Renders a placed model with the routing order that gives the fewest faults, then the straightest first flow, within a limit of search steps. */
export function renderBest(model, options, limit = Number.MAX_SAFE_INTEGER) {
  const budget = { left: limit }, tries = [];
  for (const seed of SEEDS) {
    if (tries.length && !fitsAnother(budget, limit, tries.length)) break;
    tries.push(renderRouted(seed ? { ...model, routing: { seed } } : model, { ...options, budget }));
  }
  const { out, routes } = tries.map((t) => ({ ...t, score: scoreOf(t, model.flows[0]?.id) })).reduce((a, b) => (b.score < a.score ? b : a));
  return { ...out, routes, steps: limit - budget.left };
}
