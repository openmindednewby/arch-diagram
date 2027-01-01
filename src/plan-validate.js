import { innerPartErrors, innerStepErrors, isInner, outerParts } from './plan-inside.js';
import { layoutPlan, regionOverlaps } from './plan-layout.js';
import { validateModel } from './validate.js';

const ID = /^[A-Za-z0-9_-]+$/;

const isText = (v) => typeof v === 'string' && v !== '';

/** Returns every switch of a plan as on or off; a switch not named in the choice is on. */
export const switchesOf = (plan, on = {}) => Object.fromEntries((plan.details ?? []).map((d) => [d.id, on[d.id] !== false]));

function detailErrors(part, kinds) {
  return Object.entries(part.details ?? {}).flatMap(([kind, value]) => {
    if (!kinds.has(kind)) return [`part ${part.id}: unknown detail ${kind}`];
    return [value].flat().every((t) => typeof t === 'string') ? [] : [`part ${part.id}: detail ${kind} must be text or a list of text`];
  });
}

function partErrors(plan) {
  const kinds = new Set((plan.details ?? []).map((d) => d.id)), regions = new Set(plan.regions.map((r) => r.id)), cells = new Map(), errors = [];
  for (const p of plan.parts.filter(isInner)) errors.push(...(isText(p.t) ? [] : [`part ${p.id}: t (title) is required`]), ...detailErrors(p, kinds));
  for (const p of outerParts(plan.parts)) {
    const cell = `${p.row} ${p.order}`;
    if (!Number.isInteger(p.row) || !Number.isInteger(p.order)) errors.push(`part ${p.id}: row and order must be whole numbers`);
    if (!isText(p.t)) errors.push(`part ${p.id}: t (title) is required`);
    if (!regions.has(p.region)) errors.push(`part ${p.id}: unknown region ${String(p.region)}`);
    if (cells.has(cell)) errors.push(`part ${p.id}: same row and order as ${cells.get(cell)}`);
    cells.set(cell, p.id);
    errors.push(...detailErrors(p, kinds));
  }
  return errors;
}

function textErrors(plan) {
  const details = plan.details ?? [], twice = (d) => details.filter((e) => e.id === d.id).length > 1;
  return [
    ...details.filter((d) => !ID.test(String(d.id)) || !isText(d.label) || twice(d)).map((d) => `bad detail id or label: ${String(d.id)}`),
    ...plan.regions.filter((r) => !isText(r.label) || (r.short !== undefined && !isText(r.short))).map((r) => `region ${r.id}: label is required and short, when set, must be text`),
    ...(plan.totals ?? []).filter((t) => !isText(t.label) || !isText(t.value)).map(() => 'totals need a label and a value'),
  ];
}

/** Returns every problem in a plan; an empty array means it can be drawn. */
export function validatePlan(plan) {
  if (!plan || !['regions', 'parts', 'flows'].every((k) => Array.isArray(plan[k]))) return ['plan needs regions, parts and flows arrays'];
  if (!plan.parts.length) return ['plan needs at least one part'];
  const errors = [...partErrors(plan), ...innerPartErrors(plan.parts), ...textErrors(plan)];
  if (errors.length) return errors;
  const placed = layoutPlan({ ...plan, flows: [] }, switchesOf(plan), 'wide');
  const overlaps = regionOverlaps(placed.regions).map((pair) => `regions ${pair} overlap: give the parts of one region rows and orders next to each other`);
  return [...validateModel({ ...placed, flows: plan.flows }), ...innerStepErrors(plan), ...overlaps];
}

/** Throws one error listing every problem when the plan is invalid. */
export function assertPlan(plan) {
  const errors = validatePlan(plan);
  if (errors.length) throw new Error(`Invalid plan:\n- ${errors.join('\n- ')}`);
}
