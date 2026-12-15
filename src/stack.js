const PHONE_WIDTH = 344;

/** True when no region and no node has fixed coordinates, so the layout can be re-flowed. */
export const isAutoLayout = (model) => [...model.regions, ...model.nodes].every((o) => !Number.isFinite(o.x));

const rankKey = (model, r, i) => (model.layout === 'layers' ? [0, r.order ?? i, i] : [r.column ?? i, r.order ?? i, i]);
const compareKeys = (a, b) => {
  const k = a.key.findIndex((v, i) => v !== b.key[i]);
  return k < 0 ? 0 : a.key[k] - b.key[k];
};

/** Returns a copy of an auto-layout model for a phone: every region in one column, one node per row, 344 px wide. */
export function stackModel(model) {
  const { layout: _layout, width: _width, height: _height, ...rest } = model;
  const ranked = model.regions.map((r, i) => ({ r, key: rankKey(model, r, i) })).sort(compareKeys);
  return { ...rest, width: PHONE_WIDTH, regions: ranked.map(({ r }, order) => ({ ...r, column: 0, order, cols: 1 })) };
}
