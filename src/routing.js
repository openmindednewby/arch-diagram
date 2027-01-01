import { makeGrid, findPath, commit, release } from './router.js';
import { isInnerStep } from './plan-inside.js';
import { findCrossings, crossingLabels } from './crossings.js';

const SEED_MOD = 2147483647;
const SEED_MUL = 16807;
const ROUNDS = 8;
const ATTEMPTS = 6;

const span = (byId, [a, b]) => Math.abs(byId.get(a).x - byId.get(b).x) + Math.abs(byId.get(a).y - byId.get(b).y);
const length = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]), 0);

/** Returns the fixed routing order: shortest step first, then an optional seeded shuffle. */
export function routeOrder(flows, byId, seed) {
  const order = flows.flatMap((f) => f.steps.map((s, i) => ({ f, i, s }))).filter((o) => !isInnerStep(o.s, byId));
  order.sort((a, b) => span(byId, a.s) - span(byId, b.s));
  return seed === undefined ? order : shuffled(order, seed);
}

function shuffled(list, seed) {
  const out = [...list];
  let state = seed;
  const rnd = () => (state = (state * SEED_MUL) % SEED_MOD) / SEED_MOD;
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

function reroute(grid, byId, r) {
  release(grid, r.path);
  const p = findPath(grid, byId.get(r.step[0]), byId.get(r.step[1]));
  if (p) { r.path = p; r.pts = p.pts; }
  commit(grid, r.path);
}

function untangle(grid, byId, routed) {
  let pairs = findCrossings(routed);
  let best = { n: pairs.length, len: routed.reduce((s, r) => s + length(r.pts), 0), paths: routed.map((r) => r.path) };
  for (let round = 0; round < ROUNDS && pairs.length && grid.budget.left > 0; round++) {
    const hit = new Set(pairs.flatMap(({ a, b }) => [b, a]));
    for (const r of routed) if (grid.budget.left > 0 && hit.has(r) && findCrossings(routed).some(({ a, b }) => a === r || b === r)) reroute(grid, byId, r);
    const before = pairs.length;
    pairs = findCrossings(routed);
    const len = routed.reduce((s, r) => s + length(r.pts), 0);
    if (pairs.length < best.n || (pairs.length === best.n && len < best.len)) best = { n: pairs.length, len, paths: routed.map((r) => r.path) };
    if (pairs.length >= before) break;
  }
  routed.forEach((r, i) => { r.path = best.paths[i]; r.pts = r.path.pts; });
  return findCrossings(routed);
}

function attempt(m, byId, obstacles, order, { prior, judge, budget }) {
  const grid = makeGrid(m.width, m.height, obstacles, prior, budget);
  const routed = [], failures = [];
  for (const o of order) {
    const p = findPath(grid, byId.get(o.s[0]), byId.get(o.s[1]));
    if (!p) { failures.push(`${o.f.id}${o.i + 1}`); continue; }
    commit(grid, p);
    routed.push({ flow: o.f, idx: o.i, step: o.s, pts: p.pts, path: p, o });
  }
  const pairs = untangle(grid, byId, routed);
  const placed = judge(routed);
  return { grid, routed, failures, pairs, placed, len: routed.reduce((s, r) => s + length(r.pts), 0) };
}

/** Tells whether the steps left cover one more try of the average size so far. */
export const fitsAnother = (budget, start, tries) => budget.left === Infinity || budget.left * tries >= start - budget.left;

const rank = (a) => [a.failures.length, a.placed.badgeConflicts, a.pairs.length, a.len];
const better = (a, b) => { const x = rank(a), y = rank(b), k = x.findIndex((v, i) => v !== y[i]); return k >= 0 && x[k] < y[k]; };

/** Routes every flow step around nodes and labels, then reroutes arrows until no two unrelated arrows cross or the step budget is spent. */
export function routeAll(m, byId, regionLabels, judge, budget = { left: Infinity }) {
  const obstacles = [...m.nodes.map((n) => ({ ...n, pad: 8 })), ...regionLabels.map((l) => ({ ...l, pad: 4 }))];
  const base = routeOrder(m.flows, byId, m.routing?.seed);
  const start = budget.left;
  let order = base;
  let best = attempt(m, byId, obstacles, order, { judge, budget });
  for (let n = 0; n < ATTEMPTS && fitsAnother(budget, start, n + 1) && (best.pairs.length || best.placed.badgeConflicts); n++) {
    const first = new Set([...best.pairs.flatMap(({ a, b }) => [a.o, b.o]), ...best.placed.conflicted.map((r) => r.o)]);
    order = n % 2 ? shuffled(base, n + 1) : [...order.filter((o) => first.has(o)), ...order.filter((o) => !first.has(o))];
    const next = attempt(m, byId, obstacles, order, { prior: best.grid, judge, budget });
    if (better(next, best)) best = next;
  }
  return { routed: best.routed, placed: best.placed, failures: best.failures, crossings: crossingLabels(best.pairs) };
}
