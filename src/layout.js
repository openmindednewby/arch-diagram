const GRID = 8;
const PAD = 16;
const TOP = 40;
const GAP = 32;
const REGION_GAP = 32;
const MARGIN = 16;
const LINE = 15;
const NODE_W = 144;
const MIN_NODE_H = 64;
const LABEL_CHAR = 6.9;

const snap = (v) => Math.ceil(v / GRID) * GRID;
const byOrder = (list) => list.map((item, i) => ({ item, i })).sort((a, b) => (a.item.order ?? a.i) - (b.item.order ?? b.i) || a.i - b.i).map((e) => e.item);

/** Returns the auto height of a node: title plus one line per subtitle, snapped to the grid. */
export const nodeHeight = (n) => n.h ?? Math.max(MIN_NODE_H, snap(30 + LINE * n.s.length));

function fillRegion(r, members) {
  const cols = Math.max(1, r.cols ?? 1);
  members.forEach((n) => { n.w = n.w ?? NODE_W; n.h = nodeHeight(n); });
  const cellW = Math.max(NODE_W, ...members.map((n) => n.w));
  const rowH = [];
  members.forEach((n, k) => { const row = Math.floor(k / cols); rowH[row] = Math.max(rowH[row] ?? 0, n.h); });
  let y = TOP;
  rowH.forEach((h, row) => {
    members.slice(row * cols, row * cols + cols).forEach((n, c) => { n.rx = PAD + c * (cellW + GAP); n.ry = y; });
    y += h + GAP;
  });
  const usedCols = Math.min(cols, Math.max(1, members.length));
  const labelW = snap(r.label.length * LABEL_CHAR + 32);
  r.w = r.w ?? Math.max(labelW, snap(PAD * 2 + usedCols * cellW + (usedCols - 1) * GAP));
  r.h = r.h ?? snap(members.length ? y - GAP + PAD + GRID : TOP + PAD * 2);
}

function placeRegions(auto, startX) {
  const columns = new Map();
  auto.forEach((r, i) => { const c = r.column ?? i; if (!columns.has(c)) columns.set(c, []); columns.get(c).push(r); });
  let x = startX;
  for (const c of [...columns.keys()].sort((a, b) => a - b)) {
    const list = byOrder(columns.get(c));
    const colW = Math.max(...list.map((r) => r.w));
    let y = MARGIN;
    for (const r of list) { r.x = x; r.y = y; if (!r.fixedW) r.w = colW; y += r.h + REGION_GAP; }
    x += colW + REGION_GAP;
  }
}

/** Returns a copy of the model with every region and node given x, y, w and h, plus the canvas size. */
export function layoutModel(model) {
  const layers = model.layout === 'layers';
  const memberCount = (r) => Math.max(1, model.nodes.filter((n) => n.region === r.id).length);
  const asLayer = (r, i) => (layers ? { column: 0, order: r.order ?? i, cols: r.cols ?? memberCount(r) } : {});
  const regions = model.regions.map((r, i) => ({ ...r, ...asLayer(r, i), fixedW: Number.isFinite(r.w) }));
  const nodes = model.nodes.map((n) => ({ ...n, s: n.s ?? [] }));
  const auto = regions.filter((r) => !Number.isFinite(r.x));
  for (const r of auto) fillRegion(r, byOrder(nodes.filter((n) => n.region === r.id && !Number.isFinite(n.x))));
  const fixed = [...regions.filter((r) => Number.isFinite(r.x)), ...nodes.filter((n) => Number.isFinite(n.x))];
  const fixedRight = fixed.length ? Math.max(...fixed.map((o) => o.x + o.w)) + REGION_GAP : MARGIN;
  placeRegions(auto, snap(fixedRight));
  const regionById = new Map(regions.map((r) => [r.id, r]));
  for (const n of nodes) {
    if (Number.isFinite(n.x)) continue;
    const r = regionById.get(n.region);
    n.x = r.x + n.rx; n.y = r.y + n.ry;
    delete n.rx; delete n.ry;
  }
  for (const r of regions) delete r.fixedW;
  const all = [...regions, ...nodes];
  const width = model.width ?? snap(Math.max(...all.map((o) => o.x + o.w)) + MARGIN);
  const height = model.height ?? snap(Math.max(...all.map((o) => o.y + o.h)) + MARGIN);
  return { ...model, width, height, regions, nodes };
}
