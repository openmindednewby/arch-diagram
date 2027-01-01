import { diagramCss, flowIsolationOf, idPrefixOf } from './render.js';
import { diagramRulesCss, groupCss } from './page-css.js';
import { lightCss, resolveTheme, themeCss } from './theme.js';
import { defaultLabels } from './labels.js';
import { esc } from './esc.js';
import { layoutPlan } from './plan-layout.js';
import { renderBest } from './plan-route.js';
import { isInner, isInnerStep } from './plan-inside.js';
import { planCss } from './plan-css.js';
import { assertPlan, switchesOf } from './plan-validate.js';

export const VIEWS = ['wide', 'phone'];

const VIEW_PREFIX = { wide: 'w-', phone: 'n-' };
const STEP_LIMIT = { wide: 60000, phone: 100000 };
const ISOLATION = 'hide';
const TICK = '<svg class="ck" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3"/><path d="M4 8.5l3 3 5-6.5"/></svg>';
const planLabels = { details: 'Show in the boxes', simple: 'Simple', showAll: 'Show all' };

const labelsOf = (plan, options) => ({ ...defaultLabels, ...planLabels, ...plan.labels, ...options.labels });

/** Returns the placed diagram model of a plan for one view, holding only the switched-on lines. */
export function planModel(plan, { view = 'wide', on } = {}) {
  return { ...layoutPlan(plan, switchesOf(plan, on), view), flows: plan.flows, theme: plan.theme, page: { svgTitle: plan.title ?? defaultLabels.svgTitle } };
}

function backwardSteps(model, axis) {
  const inner = new Map((model.inner ?? []).map((n) => [n.id, n])), flow = model.flows[0], at = (id) => model.nodes.find((n) => n.id === id)?.[axis];
  return (flow?.steps ?? []).flatMap(([a, b], i) => (!isInnerStep([a, b], inner) && at(b) <= at(a) ? [`${flow.id}${i + 1}`] : []));
}

/** Draws one view of a plan and returns its svg, legend, size and stats. */
export function drawPlan(plan, options = {}) {
  const { view = 'wide', on, flowIsolation = ISOLATION } = options, model = planModel(plan, { view, on });
  const out = renderBest(model, { idPrefix: `${idPrefixOf(options)}${VIEW_PREFIX[view]}`, flowIsolation, labels: labelsOf(plan, options) }, STEP_LIMIT[view]);
  return { svg: out.svg, legend: out.legend, width: out.width, height: out.height, stats: { ...out.stats, backward: backwardSteps(model, view === 'wide' ? 'x' : 'y') } };
}

const chip = (attr, pressed, inner) => `<button type="button" class="chip" ${attr} aria-pressed="${pressed}">${inner}</button>`;

function detailsHtml(plan, on, labels) {
  const list = plan.details ?? [], lit = list.filter((d) => on[d.id]).length;
  if (!list.length) return '';
  const groups = chip('data-set="none"', lit === 0, esc(labels.simple)) + chip('data-set="all"', lit === list.length, esc(labels.showAll));
  const switches = list.map((d) => chip(`data-detail-switch="${d.id}"`, on[d.id], `${TICK}${esc(d.label)}`)).join('');
  return `<div class="ad-bar ad-details" role="group" aria-label="${esc(labels.details)}">${groups}${switches}</div>\n`;
}

const flowsHtml = (labels, legend) => `<div class="ad-bar ad-flows" role="group" aria-label="${esc(labels.showOneFlow)}"><button type="button" class="switch" role="switch" aria-checked="true" data-anim><span class="track" aria-hidden="true"></span>${esc(labels.animation)}</button>${legend}</div>\n`;

function totalsHtml(plan) {
  const rows = (plan.totals ?? []).map((t) => `<div><dt>${esc(t.label)}</dt><dd>${esc(t.value)}</dd></div>`).join('');
  return `${rows ? `<dl class="ad-totals">${rows}</dl>\n` : ''}${plan.note ? `<p class="ad-note">${esc(plan.note)}</p>\n` : ''}`;
}

function cssOf(plan, p, isolation, widths) {
  const theme = resolveTheme(plan.theme), ids = plan.flows.map((f) => f.id), scope = `#${p}plan`;
  const perView = VIEWS.map((view) => `${p}${VIEW_PREFIX[view]}`).map((v) => `${diagramRulesCss(v)}${groupCss(theme, v)}\n${diagramCss(plan.flows, plan.parts, v, isolation)}`);
  const inside = plan.parts.some(isInner) ? [`${scope} .node[data-inside]>rect{fill:var(--region)}`] : [];
  return [themeCss(theme, ids, scope), ...perView, ...inside, planCss(scope, { ...widths, light: lightCss(theme, ids, scope) })].join('\n');
}

/** Renders a plan for a host page: switches, legend, both diagrams, totals and css scoped to the prefixed id. */
export function renderPlan(plan, options = {}) {
  assertPlan(plan);
  const p = idPrefixOf(options), on = switchesOf(plan, options.on), labels = labelsOf(plan, options);
  const isolation = flowIsolationOf({ flowIsolation: options.flowIsolation ?? ISOLATION });
  const [wide, phone] = VIEWS.map((view) => drawPlan(plan, { ...options, view, on }));
  const views = `<div class="ad-view" data-view="wide">${wide.svg}</div>\n<div class="ad-view" data-view="phone">${phone.svg}</div>\n`;
  return {
    html: `<div class="ad-plan" id="${p}plan">\n${detailsHtml(plan, on, labels)}${flowsHtml(labels, wide.legend)}${views}${totalsHtml(plan)}</div>`,
    css: cssOf(plan, p, isolation, { wideWidth: wide.width, phoneWidth: phone.width }),
    svg: { wide: wide.svg, phone: phone.svg },
    stats: { wide: wide.stats, phone: phone.stats },
  };
}
