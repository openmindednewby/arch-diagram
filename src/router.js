const G = 8;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const TURN = 3;
const PARALLEL = 5;
const CROSS = 3;
const NEAR = 1;
const PORT_USED = 40;
const FOREIGN_PARALLEL = 5;
const FOREIGN_CROSS = 400;

class Heap {
  constructor() { this.k = []; this.v = []; }
  push(k, v) {
    const K = this.k, V = this.v; K.push(k); V.push(v);
    let i = K.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= K[i]) break; [K[p], K[i]] = [K[i], K[p]]; [V[p], V[i]] = [V[i], V[p]]; i = p; }
  }
  pop() {
    const K = this.k, V = this.v, top = [K[0], V[0]], lk = K.pop(), lv = V.pop();
    if (K.length) {
      K[0] = lk; V[0] = lv; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < K.length && K[l] < K[m]) m = l;
        if (r < K.length && K[r] < K[m]) m = r;
        if (m === i) break; [K[m], K[i]] = [K[i], K[m]]; [V[m], V[i]] = [V[i], V[m]]; i = m;
      }
    }
    return top;
  }
  get size() { return this.k.length; }
  get min() { return this.k[0]; }
}

/** Builds the routing grid: blocked cells around obstacles, usage counters and edge ownership per cell. */
export function makeGrid(W, H, obstacles, prior) {
  const cols = Math.floor(W / G) + 1, rows = Math.floor(H / G) + 1, n = cols * rows;
  const blocked = new Uint8Array(n);
  for (let i = 0; i < cols; i++) { blocked[i] = 1; blocked[(rows - 1) * cols + i] = 1; }
  for (let j = 0; j < rows; j++) { blocked[j * cols] = 1; blocked[j * cols + cols - 1] = 1; }
  for (const o of obstacles) {
    const i0 = Math.max(0, Math.floor((o.x - o.pad) / G) + 1), i1 = Math.min(cols - 1, Math.ceil((o.x + o.w + o.pad) / G) - 1);
    const j0 = Math.max(0, Math.floor((o.y - o.pad) / G) + 1), j1 = Math.min(rows - 1, Math.ceil((o.y + o.h + o.pad) / G) - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[j * cols + i] = 1;
  }
  return { cols, rows, blocked, usedH: new Uint16Array(n), usedV: new Uint16Array(n), own: new Array(n), ports: new Map(), epoch: prior?.epoch ?? 0, g: prior?.g, prev: prior?.prev, seen: prior?.seen };
}

function portsOf(r, grid) {
  const out = [];
  const add = (px, py, cx, cy, d) => {
    const i = cx / G, j = cy / G;
    if (i <= 0 || j <= 0 || i >= grid.cols - 1 || j >= grid.rows - 1) return;
    if (grid.blocked[j * grid.cols + i]) return;
    out.push({ px, py, cell: j * grid.cols + i, d });
  };
  const up = (v) => Math.ceil(v / G) * G, down = (v) => Math.floor(v / G) * G;
  for (let x = up(r.x + 16); x <= r.x + r.w - 16; x += G) { add(x, r.y, x, down(r.y - 12), 3); add(x, r.y + r.h, x, up(r.y + r.h + 12), 1); }
  for (let y = up(r.y + 16); y <= r.y + r.h - 16; y += G) { add(r.x, y, down(r.x - 12), y, 2); add(r.x + r.w, y, up(r.x + r.w + 12), y, 0); }
  return out;
}

function portCost(grid, p) {
  const at = (dx, dy) => grid.ports.get((p.px + dx) + ',' + (p.py + dy)) || 0;
  return PORT_USED * at(0, 0) + (PORT_USED / 2) * (at(G, 0) + at(-G, 0) + at(0, G) + at(0, -G));
}

function away(p, other) {
  const ox = other.x + other.w / 2 - p.px, oy = other.y + other.h / 2 - p.py;
  return DIRS[p.d][0] * ox + DIRS[p.d][1] * oy < 0 ? 30 : 0;
}

function usage(grid, cell, horiz, a, b, strict) {
  const list = grid.own[cell];
  if (!list) return 0;
  let c = 0;
  for (const e of list) {
    const shared = e.a === a || e.a === b || e.b === a || e.b === b;
    if (e.h === horiz && shared) c += PARALLEL;
    else if (e.h === horiz) { if (strict) return Infinity; c += FOREIGN_PARALLEL; }
    else if (shared) c += CROSS;
    else if (strict) return Infinity;
    else c += FOREIGN_CROSS;
  }
  return c;
}

function stubCells(grid, q) {
  const along = q.d % 2 === 0 ? Math.abs(q.px - (q.cell % grid.cols) * G) : Math.abs(q.py - Math.floor(q.cell / grid.cols) * G);
  const back = -(DIRS[q.d][0] + DIRS[q.d][1] * grid.cols), out = [];
  for (let k = 1; k * G < along; k++) out.push(q.cell + back * k);
  return out;
}

function stubCost(grid, q, a, b, strict) {
  return stubCells(grid, q).reduce((c, cell) => c + usage(grid, cell, q.d % 2 === 0, a, b, strict), 0);
}

function buffers(grid) {
  const n = grid.blocked.length * 4;
  if (!grid.g || grid.g.length !== n) { grid.g = new Float64Array(n); grid.prev = new Int32Array(n); grid.seen = new Uint32Array(n); }
  grid.epoch++;
  return grid;
}

function trace(grid, best, starts) {
  const cells = [];
  let k = best.key;
  for (;;) { cells.push(k >> 2); const p = grid.prev[k]; if (p < 0) return { cells: cells.reverse(), start: starts[-1 - p] }; k = p; }
}

function search(grid, from, to, strict) {
  const { cols, blocked, usedH, usedV } = grid;
  const starts = portsOf(from, grid), goalAt = new Map(portsOf(to, grid).map((g) => [g.cell, g]));
  const tx = to.x + to.w / 2, ty = to.y + to.h / 2, a = from.id, b = to.id;
  const h = (c) => (Math.max(0, Math.abs((c % cols) * G - tx) - to.w / 2 - 16) + Math.max(0, Math.abs(Math.floor(c / cols) * G - ty) - to.h / 2 - 16)) / G;
  const { g: gs, prev, seen, epoch } = buffers(grid), heap = new Heap();
  starts.forEach((s, si) => {
    const key = s.cell * 4 + s.d, g = portCost(grid, s) + away(s, to) + stubCost(grid, s, a, b, strict);
    if (g !== Infinity && (seen[key] !== epoch || g < gs[key])) { seen[key] = epoch; gs[key] = g; prev[key] = -1 - si; heap.push(g + h(s.cell), key); }
  });
  let best = null;
  while (heap.size) {
    const [f, key] = heap.pop(), g = gs[key], cell = key >> 2, dir = key & 3;
    if (f - h(cell) > g + 1e-9) continue;
    const goal = goalAt.get(cell);
    if (goal) {
      const total = g + ((goal.d + 2) % 4 === dir ? 0 : TURN) + portCost(grid, goal) + away(goal, from) + stubCost(grid, goal, a, b, strict);
      if (total === Infinity) continue;
      if (!best || total < best.total) best = { total, key, goal };
      if (heap.size && heap.min > best.total) break;
      continue;
    }
    if (best && f > best.total) break;
    const ci = cell % cols, cj = (cell - ci) / cols;
    for (let nd = 0; nd < 4; nd++) {
      if (nd === (dir + 2) % 4) continue;
      const ni = ci + DIRS[nd][0], nj = cj + DIRS[nd][1], nc = nj * cols + ni;
      if (blocked[nc] && !goalAt.has(nc)) continue;
      const horiz = (nd & 1) === 0;
      let step = 1 + (nd !== dir ? TURN : 0) + usage(grid, nc, horiz, a, b, strict);
      if (step === Infinity) continue;
      if (horiz) step += (usedH[nc + cols] + usedH[nc - cols]) * NEAR; else step += (usedV[nc + 1] + usedV[nc - 1]) * NEAR;
      const nk = nc * 4 + nd, ng = g + step;
      if (seen[nk] !== epoch || ng < gs[nk]) { seen[nk] = epoch; gs[nk] = ng; prev[nk] = key; heap.push(ng + h(nc), nk); }
    }
  }
  if (!best) return null;
  const { cells, start } = trace(grid, best, starts);
  const pts = [[start.px, start.py], ...cells.map((c) => [(c % cols) * G, Math.floor(c / cols) * G]), [best.goal.px, best.goal.py]];
  return { pts: simplify(pts), cells, start, goal: best.goal, a, b };
}

/** Finds the cheapest orthogonal path between two boxes without changing the grid, crossing no unrelated arrow when it can; null when walled in. */
export function findPath(grid, from, to) {
  return search(grid, from, to, true) ?? search(grid, from, to, false);
}

function marks(grid, p) {
  const { cols } = grid, out = [];
  p.cells.forEach((c, n) => {
    const nb = [p.cells[n - 1], p.cells[n + 1]].filter((x) => x !== undefined);
    let h = nb.some((x) => Math.abs(x - c) === 1), v = nb.some((x) => Math.abs(x - c) === cols);
    if (n === 0) { if (p.start.d % 2 === 0) h = true; else v = true; }
    if (n === p.cells.length - 1) { if (p.goal.d % 2 === 0) h = true; else v = true; }
    if (h) out.push([c, true]);
    if (v) out.push([c, false]);
  });
  for (const q of [p.start, p.goal]) for (const c of stubCells(grid, q)) out.push([c, q.d % 2 === 0]);
  return out;
}

function portBump(grid, p, by) {
  for (const q of [p.start, p.goal]) { const k = q.px + ',' + q.py, n = (grid.ports.get(k) || 0) + by; if (n > 0) grid.ports.set(k, n); else grid.ports.delete(k); }
}

/** Records a found path on the grid so later paths avoid and price it. */
export function commit(grid, p) {
  for (const [c, h] of marks(grid, p)) {
    (h ? grid.usedH : grid.usedV)[c]++;
    (grid.own[c] ??= []).push({ h, a: p.a, b: p.b, p });
  }
  portBump(grid, p, 1);
}

/** Removes a committed path from the grid. */
export function release(grid, p) {
  for (const [c, h] of marks(grid, p)) {
    (h ? grid.usedH : grid.usedV)[c]--;
    const left = (grid.own[c] ?? []).filter((e) => e.p !== p);
    grid.own[c] = left.length ? left : undefined;
  }
  portBump(grid, p, -1);
}

/** Routes one arrow and records it on the grid; returns its corner points or null. */
export function route(grid, from, to) {
  const p = findPath(grid, from, to);
  if (!p) return null;
  commit(grid, p);
  return p.pts;
}

function simplify(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = out[out.length - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    if ((ax === bx && bx === cx) || (ay === by && by === cy)) continue;
    out.push(pts[i]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Returns an SVG path through the points with rounded corners. */
export function pathD(pts, r = 6) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const l1 = Math.abs(bx - ax) + Math.abs(by - ay), l2 = Math.abs(cx - bx) + Math.abs(cy - by);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const ux = Math.sign(bx - ax), uy = Math.sign(by - ay), vx = Math.sign(cx - bx), vy = Math.sign(cy - by);
    d += ` L${bx - ux * rr},${by - uy * rr} Q${bx},${by} ${bx + vx * rr},${by + vy * rr}`;
  }
  const e = pts[pts.length - 1];
  return d + ` L${e[0]},${e[1]}`;
}
