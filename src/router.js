const G = 8;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const TURN = 3;
const PARALLEL = 5;
const CROSS = 3;
const NEAR = 1;
const PORT_USED = 40;

class Heap {
  constructor() { this.a = []; }
  push(k, v) {
    const a = this.a; a.push([k, v]);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop() {
    const a = this.a; const top = a[0]; const last = a.pop();
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  }
  get size() { return this.a.length; }
}

export function makeGrid(W, H, obstacles) {
  const cols = Math.floor(W / G) + 1, rows = Math.floor(H / G) + 1;
  const blocked = new Uint8Array(cols * rows);
  const usedH = new Uint16Array(cols * rows), usedV = new Uint16Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * G, y = j * G;
    if (i === 0 || j === 0 || i === cols - 1 || j === rows - 1) { blocked[j * cols + i] = 1; continue; }
    for (const o of obstacles) if (x > o.x - o.pad && x < o.x + o.w + o.pad && y > o.y - o.pad && y < o.y + o.h + o.pad) { blocked[j * cols + i] = 1; break; }
  }
  return { cols, rows, blocked, usedH, usedV, ports: new Map() };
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
  let c = 0;
  for (const [k, n] of grid.ports) {
    const [x, y] = k.split(',').map(Number);
    const d = Math.abs(x - p.px) + Math.abs(y - p.py);
    if (d === 0) c += PORT_USED * n; else if (d <= G) c += (PORT_USED / 2) * n;
  }
  return c;
}

function away(p, other) {
  const ox = other.x + other.w / 2 - p.px, oy = other.y + other.h / 2 - p.py;
  return DIRS[p.d][0] * ox + DIRS[p.d][1] * oy < 0 ? 30 : 0;
}

export function route(grid, from, to) {
  const { cols, blocked, usedH, usedV } = grid;
  const starts = portsOf(from, grid), goals = portsOf(to, grid);
  const goalAt = new Map(goals.map((g) => [g.cell, g]));
  const tx = to.x + to.w / 2, ty = to.y + to.h / 2;
  const h = (c) => {
    const x = (c % cols) * G, y = Math.floor(c / cols) * G;
    const dx = Math.max(0, Math.abs(x - tx) - to.w / 2 - 16), dy = Math.max(0, Math.abs(y - ty) - to.h / 2 - 16);
    return (dx + dy) / G;
  };
  const gScore = new Map(), prev = new Map(), heap = new Heap();
  for (const s of starts) {
    const key = s.cell * 4 + s.d, g = portCost(grid, s) + away(s, to);
    if (!gScore.has(key) || g < gScore.get(key)) { gScore.set(key, g); prev.set(key, { start: s }); heap.push(g + h(s.cell), key); }
  }
  let best = null;
  while (heap.size) {
    const [f, key] = heap.pop();
    const g = gScore.get(key);
    if (f - h(Math.floor(key / 4)) > g + 1e-9) continue;
    const cell = Math.floor(key / 4), dir = key % 4;
    const goal = goalAt.get(cell);
    if (goal) {
      const total = g + ((goal.d + 2) % 4 === dir ? 0 : TURN) + portCost(grid, goal) + away(goal, from);
      if (!best || total < best.total) best = { total, key, goal };
      if (best && heap.size && heap.a[0][0] > best.total) break;
      continue;
    }
    if (best && f > best.total) break;
    const ci = cell % cols, cj = Math.floor(cell / cols);
    for (let nd = 0; nd < 4; nd++) {
      if (nd === (dir + 2) % 4) continue;
      const ni = ci + DIRS[nd][0], nj = cj + DIRS[nd][1], nc = nj * cols + ni;
      if (blocked[nc] && !goalAt.has(nc)) continue;
      const horiz = nd % 2 === 0;
      let step = 1 + (nd !== dir ? TURN : 0);
      const par = horiz ? usedH[nc] : usedV[nc], crs = horiz ? usedV[nc] : usedH[nc];
      step += par * PARALLEL + crs * CROSS;
      for (const [ox, oy] of horiz ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) {
        const ac = (nj + oy) * cols + (ni + ox);
        step += (horiz ? usedH[ac] : usedV[ac]) * NEAR;
      }
      const nk = nc * 4 + nd, ng = g + step;
      if (!gScore.has(nk) || ng < gScore.get(nk)) { gScore.set(nk, ng); prev.set(nk, { key }); heap.push(ng + h(nc), nk); }
    }
  }
  if (!best) return null;
  const cells = [];
  let k = best.key, start;
  for (;;) { cells.push(Math.floor(k / 4)); const p = prev.get(k); if (p.start) { start = p.start; break; } k = p.key; }
  cells.reverse();
  for (let n = 0; n < cells.length; n++) {
    const a = cells[n], b = cells[n + 1] ?? cells[n - 1];
    if (b === undefined) continue;
    const horiz = Math.floor(a / cols) === Math.floor(b / cols);
    if (horiz) usedH[a]++; else usedV[a]++;
  }
  for (const p of [start, best.goal]) { const pk = p.px + ',' + p.py; grid.ports.set(pk, (grid.ports.get(pk) || 0) + 1); }
  const pts = [[start.px, start.py], ...cells.map((c) => [(c % cols) * G, Math.floor(c / cols) * G]), [best.goal.px, best.goal.py]];
  return simplify(pts);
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
