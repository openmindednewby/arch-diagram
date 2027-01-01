import { markError } from './step-number.js';

const ID = /^[A-Za-z0-9_-]+$/;
const DASH = /^(\d+(\.\d+)?)( \d+(\.\d+)?)*$/;

const hasBox = (o) => ['x', 'y'].every((k) => Number.isFinite(o[k]));

function checkIds(model, errors) {
  const seen = new Set();
  for (const item of [...model.regions, ...model.nodes, ...(model.inner ?? [])]) {
    if (typeof item.id !== 'string' || !ID.test(item.id)) errors.push(`bad id: ${String(item.id)}`);
    else if (seen.has(item.id)) errors.push(`duplicate id: ${item.id}`);
    seen.add(item.id);
  }
  return seen;
}

function checkNodeOptions(n, errors) {
  if (n.count !== undefined && !(Number.isInteger(n.count) && n.count > 1)) errors.push(`node ${n.id}: count must be an integer above 1`);
  if (n.badge !== undefined && !(Number.isInteger(n.badge) && n.badge >= 0 && n.badge < 1000)) errors.push(`node ${n.id}: badge must be an integer from 0 to 999`);
  if (n.href !== undefined && (typeof n.href !== 'string' || n.href === '')) errors.push(`node ${n.id}: href must be a non-empty string`);
  if (n.ariaLabel !== undefined && typeof n.ariaLabel !== 'string') errors.push(`node ${n.id}: ariaLabel must be a string`);
}

function checkPlacement(model, errors) {
  const regionIds = new Set(model.regions.map((r) => r.id));
  for (const r of model.regions) if (typeof r.label !== 'string') errors.push(`region ${r.id}: label is required`);
  for (const r of model.regions) if (Number.isFinite(r.x) && !(Number.isFinite(r.w) && Number.isFinite(r.h) && hasBox(r))) errors.push(`region ${r.id}: a fixed region needs x, y, w and h`);
  for (const n of model.nodes) {
    if (typeof n.t !== 'string' || n.t === '') errors.push(`node ${n.id}: t (title) is required`);
    checkNodeOptions(n, errors);
    if (hasBox(n)) { if (!Number.isFinite(n.w) || !Number.isFinite(n.h)) errors.push(`node ${n.id}: a fixed node needs w and h`); continue; }
    if (!regionIds.has(n.region)) errors.push(`node ${n.id}: needs x/y or a known region`);
    else if (Number.isFinite(model.regions.find((r) => r.id === n.region).x)) errors.push(`node ${n.id}: auto node in fixed region ${n.region}`);
  }
}

function checkInner(model, errors) {
  const holders = new Set(model.nodes.map((n) => n.id));
  for (const n of model.nodes) if (n.holds && !Number.isFinite(n.own)) errors.push(`node ${n.id}: own must be a number`);
  for (const n of model.inner ?? []) {
    checkNodeOptions(n, errors);
    if (!holders.has(n.inside)) errors.push(`part ${n.id}: inside must name a node`);
    if (!['x', 'y', 'w', 'h'].every((k) => Number.isFinite(n[k]))) errors.push(`part ${n.id}: needs x, y, w and h as numbers`);
  }
}

function checkFlows(model, ids, errors) {
  const flowIds = new Set();
  for (const f of model.flows) {
    if (typeof f.id !== 'string' || !ID.test(f.id)) { errors.push(`bad flow id: ${String(f.id)}`); continue; }
    if (flowIds.has(f.id)) errors.push(`duplicate flow id: ${f.id}`);
    flowIds.add(f.id);
    if (f.dash && !DASH.test(f.dash)) errors.push(`flow ${f.id}: dash must be numbers separated by spaces`);
    if (!Array.isArray(f.steps) || f.steps.length === 0) errors.push(`flow ${f.id}: needs at least one step`);
    (f.steps ?? []).forEach(([a, b], i) => {
      if (!ids.has(a) || !ids.has(b)) errors.push(`flow ${f.id}${i + 1}: unknown endpoint ${ids.has(a) ? b : a}`);
      else if (a === b) errors.push(`flow ${f.id}${i + 1}: from and to are the same`);
      errors.push(...markError(f, i));
    });
  }
}

/** Returns every problem in a diagram model; an empty array means the model is valid. */
export function validateModel(model) {
  const errors = [];
  if (!model || !Array.isArray(model.regions) || !Array.isArray(model.nodes) || !Array.isArray(model.flows)) return ['model needs regions, nodes and flows arrays'];
  const ids = checkIds(model, errors);
  checkPlacement(model, errors);
  checkInner(model, errors);
  checkFlows(model, ids, errors);
  if (model.layout !== undefined && model.layout !== 'layers') errors.push('layout must be "layers" when set');
  if (model.phone !== undefined && typeof model.phone !== 'boolean') errors.push('phone must be true or false');
  const seed = model.routing?.seed;
  if (seed !== undefined && !(Number.isInteger(seed) && seed > 0 && seed < 2147483647)) errors.push('routing.seed must be a positive integer');
  return errors;
}

/** Throws one error listing every problem when the model is invalid. */
export function assertValid(model) {
  const errors = validateModel(model);
  if (errors.length) throw new Error(`Invalid diagram model:\n- ${errors.join('\n- ')}`);
}
