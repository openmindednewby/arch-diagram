import { phoneCells, stackCells, uniqueSorted, wideCells } from './plan-cells.js';

const CHAR = 6.2;
const TITLE_CHAR = 7.4;
const LABEL_CHAR = 6.9;
const LABEL_INSET = 24;
const COUNT_W = 28;
const INSET = 16;
const LINE = 15;
const GRID = 8;
const PAD = 8;
const HEAD = 32;
const ROW_GAP = 32;
const GAP = 40;
const EDGE = 8;
const MIN_H = 40;
const TEXT_TOP = 28;
const WIDE_BOX = 152;
const PHONE_BOX = 144;
const STACK_BOX = 312;

const snap = (v) => Math.ceil(v / GRID) * GRID;

function pieces(word, max) {
  const out = [];
  for (let i = 0; i < word.length; i += max) out.push(word.slice(i, i + max));
  return out;
}

function wrapText(text, width, char) {
  const max = Math.max(1, Math.floor(width / char));
  const out = [];
  for (const word of text.split(/\s+/).filter(Boolean).flatMap((w) => pieces(w, max))) {
    const joined = out.length ? `${out.at(-1)} ${word}` : word;
    if (out.length && joined.length <= max) out[out.length - 1] = joined;
    else out.push(word);
  }
  return out;
}

const listOf = (v) => (v === undefined ? [] : [v].flat());

function textOf(part, details, on, box) {
  const lines = details.filter((d) => on[d.id]).flatMap(({ id }) => listOf(part.details?.[id]).flatMap((t) => wrapText(t, box - INSET, CHAR)).map((text) => ({ id, text })));
  const count = part.count > 1 && details.some((d) => d.count && on[d.id]) ? { count: part.count } : {};
  return { s: lines.map((l) => l.text), detailKeys: lines.map((l) => l.id), titleLines: wrapText(part.t, box - INSET - (count.count ? COUNT_W : 0), TITLE_CHAR), ...count };
}

const heightOf = (n) => Math.max(MIN_H, snap(TEXT_TOP + LINE * (n.s.length + n.titleLines.length - 1)));

function frame(region, nodes, head) {
  const own = nodes.filter((n) => n.region === region.id);
  const x = Math.min(...own.map((n) => n.x)) - PAD, y = Math.min(...own.map((n) => n.y)) - head;
  const w = Math.max(...own.map((n) => n.x + n.w)) + PAD - x, h = Math.max(...own.map((n) => n.y + n.h)) + PAD - y;
  return { id: region.id, label: region.label, labelLines: wrapText(region.label, w - LABEL_INSET, LABEL_CHAR), x, y, w, h };
}

function rowTops(rows, inRow, heights, head) {
  let y = EDGE + head;
  return rows.map((r, i) => {
    const top = y, below = i + 1 < rows.length ? inRow(rows[i + 1]) : [];
    const joined = inRow(r).every((n) => below.some((m) => m.region === n.region));
    y += heights[i] + ROW_GAP + (joined ? 0 : head);
    return top;
  });
}

function place(nodes, regions, cells, box, head = HEAD) {
  const cols = uniqueSorted(nodes.map((n) => cells.get(n.id).col)), rows = uniqueSorted(nodes.map((n) => cells.get(n.id).row));
  const inRow = (r) => nodes.filter((n) => cells.get(n.id).row === r);
  const heights = rows.map((r) => Math.max(...inRow(r).map(heightOf)));
  const tops = rowTops(rows, inRow, heights, head);
  const placed = nodes.map((n) => {
    const { col, row } = cells.get(n.id), i = rows.indexOf(row);
    return { ...n, x: EDGE + PAD + cols.indexOf(col) * (box + GAP), y: tops[i], w: box, h: heights[i] };
  });
  const framed = regions.filter((r) => placed.some((n) => n.region === r.id)).map((r) => frame(r, placed, head));
  const extra = Math.max(...framed.map((r) => r.labelLines.length)) - 1;
  if (head === HEAD && extra > 0) return place(nodes, regions, cells, box, HEAD + snap(LINE * extra));
  return { nodes: placed, regions: framed, width: Math.max(...framed.map((r) => r.x + r.w)) + EDGE, height: Math.max(...framed.map((r) => r.y + r.h)) + EDGE };
}

/** Returns the pairs of region frames that cover each other, as "a and b". */
export function regionOverlaps(regions) {
  const covers = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  return regions.flatMap((a, i) => regions.slice(i + 1).filter((b) => covers(a, b)).map((b) => `${a.id} and ${b.id}`));
}

/** Places a plan's parts for one view, holding only the switched-on lines. */
export function layoutPlan(plan, on, view) {
  const nodesFor = (box) => plan.parts.map((p) => ({ id: p.id, region: p.region, t: p.t, kind: p.kind, shape: p.shape, ...textOf(p, plan.details ?? [], on, box) }));
  const regions = plan.regions.map((r) => (view === 'phone' && r.short ? { ...r, label: r.short } : r));
  const at = (cells, box) => place(nodesFor(box), regions, cells, box);
  if (view === 'wide') return at(wideCells(plan.parts), WIDE_BOX);
  const paired = at(phoneCells(plan.parts, plan.flows), PHONE_BOX);
  return regionOverlaps(paired.regions).length ? at(stackCells(plan.parts, plan.flows), STACK_BOX) : paired;
}
