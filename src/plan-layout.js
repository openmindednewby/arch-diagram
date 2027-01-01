import { extraWidth, holderHeight, outerParts, placeInner } from './plan-inside.js';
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

const ownHeight = (n) => Math.max(MIN_H, snap(TEXT_TOP + LINE * (n.s.length + n.titleLines.length - 1)));
const heightOf = (n) => (n.holds ? holderHeight(ownHeight(n), n.holds.map(ownHeight)) : ownHeight(n));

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
  const heights = rows.map((r) => Math.max(...inRow(r).map(heightOf))), plain = rows.map((r) => Math.max(0, ...inRow(r).filter((n) => !n.holds).map(heightOf)));
  const widths = cols.map((c) => Math.max(...nodes.filter((n) => cells.get(n.id).col === c).map((n) => box + (n.extra ?? 0))));
  const leftOf = (i) => EDGE + PAD + widths.slice(0, i).reduce((sum, w) => sum + w + GAP, 0);
  const tops = rowTops(rows, inRow, heights, head);
  const placed = nodes.map((n) => {
    const { col, row } = cells.get(n.id), i = rows.indexOf(row), c = cols.indexOf(col);
    return { ...n, x: leftOf(c), y: tops[i], w: widths[c], h: n.holds ? Math.max(heightOf(n), plain[i]) : plain[i], ...(n.holds ? { own: ownHeight(n) } : {}) };
  });
  const framed = regions.filter((r) => placed.some((n) => n.region === r.id)).map((r) => frame(r, placed, head));
  const extra = Math.max(...framed.map((r) => r.labelLines.length)) - 1;
  if (head === HEAD && extra > 0) return place(nodes, regions, cells, box, HEAD + snap(LINE * extra));
  const inner = placed.filter((n) => n.holds).flatMap((n) => placeInner(n, n.innerWidth, n.holds.map(ownHeight)));
  return { nodes: placed, ...(inner.length ? { inner } : {}), regions: framed, width: Math.max(...framed.map((r) => r.x + r.w)) + EDGE, height: Math.max(...framed.map((r) => r.y + r.h)) + EDGE };
}

/** Returns the pairs of region frames that cover each other, as "a and b". */
export function regionOverlaps(regions) {
  const covers = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  return regions.flatMap((a, i) => regions.slice(i + 1).filter((b) => covers(a, b)).map((b) => `${a.id} and ${b.id}`));
}

/** Places a plan's parts for one view, holding only the switched-on lines. */
export function layoutPlan(plan, on, view) {
  const own = outerParts(plan.parts), isWide = view === 'wide';
  const nodeOf = (p, box) => ({ id: p.id, region: p.region, t: p.t, kind: p.kind, shape: p.shape, ...textOf(p, plan.details ?? [], on, box) });
  const nodesFor = (box) => own.map((p) => {
    const extra = extraWidth(p, plan.parts, plan.flows), innerWidth = isWide ? box : box - extra;
    return extra ? { ...nodeOf(p, box), extra: isWide ? extra : 0, innerWidth, holds: plan.parts.filter((q) => q.inside === p.id).map((q) => ({ ...nodeOf(q, innerWidth), region: p.region, inside: p.id })) } : nodeOf(p, box);
  });
  const regions = plan.regions.map((r) => (view === 'phone' && r.short ? { ...r, label: r.short } : r));
  const at = (cells, box) => place(nodesFor(box), regions, cells, box);
  if (isWide) return at(wideCells(own), WIDE_BOX);
  if (own.length < plan.parts.length) return at(stackCells(own, plan.flows), STACK_BOX);
  const paired = at(phoneCells(own, plan.flows), PHONE_BOX);
  return regionOverlaps(paired.regions).length ? at(stackCells(own, plan.flows), STACK_BOX) : paired;
}
