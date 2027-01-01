const TITLE_CHAR = 7.4;
const SUB_CHAR = 6.2;
const LABEL_CHAR = 6.9;
const NODE_INSET = 16;
const LABEL_INSET = 24;

const widest = (n) => Math.max(...(n.titleLines ?? [n.t]).map((line) => line.length * TITLE_CHAR), ...(n.s ?? []).map((line) => line.length * SUB_CHAR));

/** Returns the ids of laid-out regions and nodes whose label, title or subtitle is wider than its box. */
export function textOverflows(m) {
  const regions = m.regions.filter((r) => Math.max(...(r.labelLines ?? [r.label]).map((line) => line.length)) * LABEL_CHAR + LABEL_INSET > r.w).map((r) => r.id);
  const nodes = [...m.nodes, ...(m.inner ?? [])].filter((n) => widest(n) > n.w - NODE_INSET).map((n) => n.id);
  return [...regions, ...nodes];
}
