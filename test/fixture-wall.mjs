const col = (region, ids) => ids.map((id, order) => ({ id, region, order, t: id.toUpperCase(), s: ['role'] }));

export const wallModel = () => ({
  regions: [
    { id: 'left', label: 'Left', column: 0 },
    { id: 'mid', label: 'Middle', column: 1, cols: 2 },
    { id: 'right', label: 'Right', column: 2 },
    { id: 'low', label: 'Low', column: 0, order: 1 },
  ],
  nodes: [
    ...col('left', ['u1', 'u2']),
    ...col('mid', ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10']),
    ...col('right', ['r1', 'r2', 'r3', 'r4']),
    ...col('low', ['l1', 'l2', 'l3', 'l4']),
  ],
  flows: [
    { id: 'A', name: 'Wall', steps: [['m1', 'm7', 'down the column'], ['u1', 'm3', 'in'], ['m3', 'r2', 'out']] },
    { id: 'B', name: 'Across', steps: [['m8', 'l1', 'back left'], ['u2', 'r4', 'all the way'], ['l2', 'm2', 'up']] },
    { id: 'C', name: 'Mixed', dash: '8 5', steps: [['m10', 'm9', 'side'], ['r1', 'r3', 'down'], ['m4', 'm5', 'side'], ['l3', 'l4', 'down'], ['m6', 'r1', 'out']] },
  ],
});
