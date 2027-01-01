import { pathD } from './router.js';
import { routeAll, routeOrder } from './routing.js';
import { layoutModel } from './layout.js';
import { assertValid } from './validate.js';
import { placeBadges } from './badges.js';
import { innerArrows } from './plan-inside.js';
import { defaultLabels } from './labels.js';
import { version } from './version.js';
import { esc } from './esc.js';
import { nodeSvg } from './node-svg.js';
import { stepNumber } from './step-number.js';
import { resolveTheme } from './theme.js';

const PULSE = '3 21';
const PREFIX = /^([A-Za-z][A-Za-z0-9_-]*)?$/;

export { esc };

const linesOf = (r) => r.labelLines ?? [r.label];
const labelRect = (r) => ({ x: r.x + 8, y: r.y + 6, w: Math.max(...linesOf(r).map((line) => line.length)) * 6.9 + 8, h: 18 + 15 * (linesOf(r).length - 1) });
const labelText = (r, x) => (linesOf(r).length > 1 ? linesOf(r).map((line, i) => `<tspan x="${x}"${i ? ' dy="15"' : ''}>${esc(line)}</tspan>`).join('') : esc(r.label));
const dashLen = (d) => (d ? d.split(' ').map(Number).reduce((a, b) => a + b, 0) : 24);

/** Returns the id prefix from the options; throws when it cannot start an HTML id and CSS selector. */
export function idPrefixOf(options = {}) {
  const prefix = options.idPrefix ?? '';
  if (typeof prefix !== 'string' || !PREFIX.test(prefix)) throw new Error(`bad idPrefix: ${String(prefix)}`);
  return prefix;
}

function arrowSvg(r, name, labels, p) {
  const d = pathD(r.pts), f = r.flow, L = dashLen(f.dash);
  const label = `${f.id}${stepNumber(f, r.idx)} ${name(r.step[0])} ${labels.to} ${name(r.step[1])}: ${r.step[2]}`;
  const base = `<path class="fp${f.dash ? ' dashed' : ''}" data-edge="${f.id}${r.idx + 1}" data-from="${r.step[0]}" data-to="${r.step[1]}" d="${d}" stroke="var(--f${f.id})" ${f.dash ? `stroke-dasharray="${f.dash}" ` : ''}style="--L:-${L}px;--D:${(L / 36).toFixed(2)}s" marker-end="url(#${p}m${f.id})"><title>${esc(label)}</title></path>`;
  const pulse = f.dash ? '' : `<path class="pulse" d="${d}" stroke-dasharray="${PULSE}" style="--L:-24px;--D:0.6s"/>`;
  return `<g data-f="${f.id}" data-flow="${f.id}">${base}${pulse}</g>`;
}

function badgeSvg(b) {
  const f = b.r.flow, label = `${f.id}${stepNumber(f, b.r.idx)}`;
  const txt = b.vert
    ? `<text x="${b.x + b.w / 2}" y="${b.y + 10}">${label[0]}</text><text x="${b.x + b.w / 2}" y="${b.y + 20}">${label.slice(1)}</text>`
    : `<text x="${b.x + b.w / 2}" y="${b.y + 10.5}">${label}</text>`;
  return `<g class="badge" data-f="${f.id}" data-flow="${f.id}"><title>${esc(`${label}: ${b.r.step[2]}`)}</title><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="7" fill="var(--f${f.id})"/>${txt}</g>`;
}

const swatchColours = (flows, theme) => new Map(flows.map((f, i) => [f.id, `var(--f${f.id},${theme.flowsLight[i % theme.flowsLight.length]})`]));

function legendHtml(flows, labels, colour, p) {
  const all = `<button type="button" class="chip" data-pick="all" aria-pressed="true" data-testid="flow-all" data-arch-legend="${p}">${esc(labels.allFlows)}</button>`;
  const chips = flows.map((f) => `<button type="button" class="chip" data-pick="${f.id}" aria-pressed="false" data-testid="flow-${f.id}" data-arch-legend="${p}"><svg width="30" height="10" aria-hidden="true"><line x1="1" y1="5" x2="29" y2="5" stroke="${colour.get(f.id)}" stroke-width="3" ${f.dash ? `stroke-dasharray="${f.dash}"` : ''}/></svg><b>${f.id}</b>${esc(f.name)}</button>`).join('\n');
  return `${all}\n${chips}`;
}

function cardsHtml(flows, name, colour, p) {
  return flows.map((f) => `<section class="card" data-card="${f.id}" data-arch-legend="${p}"><h3><span class="key" style="background:${colour.get(f.id)}">${f.id}</span>${esc(f.name)}</h3><ol>${f.steps.map(([a, b, t], i) => `<li><span class="sn">${f.id}${stepNumber(f, i)}</span><span><strong>${esc(name(a))} → ${esc(name(b))}</strong> ${esc(t)}</span></li>`).join('')}</ol></section>`).join('\n');
}

const ISOLATION = { dim: 'opacity:.07;animation:none', hide: 'display:none' };

/** Returns the isolation mode from the options; throws on anything but dim or hide. */
export function flowIsolationOf(options = {}) {
  const mode = options.flowIsolation ?? 'dim';
  if (!Object.hasOwn(ISOLATION, mode)) throw new Error(`bad flowIsolation: ${String(mode)}`);
  return mode;
}

export function diagramCss(flows, nodes, p, mode = 'dim') {
  const dim = flows.map((f) => `#${p}map[data-only="${f.id}"] [data-f]:not([data-f="${f.id}"]){${ISOLATION[mode]}}#${p}map[data-only="${f.id}"] [data-f]:not([data-f="${f.id}"]) *{animation:none}#${p}map[data-only="${f.id}"] .node:not([data-in~="${f.id}"]){opacity:.35}`).join('\n');
  return nodes.some((n) => n.count) ? `${dim}\n#${p}map .nc{font:700 11px/1 var(--mono);fill:var(--muted);text-anchor:end}` : dim;
}

export { routeOrder };

/** Renders a model and also returns the corner points of every arrow. */
export function renderRouted(model, options = {}) {
  assertValid(model);
  const p = idPrefixOf(options);
  const m = layoutModel(model);
  const labels = { ...defaultLabels, ...model.labels, ...options.labels };
  const boxes = [...m.nodes, ...(m.inner ?? [])], within = m.inner ? innerArrows(m) : [];
  const byId = new Map([...boxes, ...m.regions].map((n) => [n.id, n]));
  const name = (id) => byId.get(id).t ?? byId.get(id).label;
  const regionLabels = m.regions.map(labelRect);
  const { routed, placed, failures, crossings } = routeAll(m, byId, regionLabels, (list) => placeBadges(list, m.nodes, regionLabels), options.budget);
  const { badges, badgeConflicts } = placed;
  const nodeFlows = new Map(boxes.map((n) => [n.id, new Set()]));
  for (const f of m.flows) for (const [a, b] of f.steps) { nodeFlows.get(a)?.add(f.id); nodeFlows.get(b)?.add(f.id); }
  const regionSvg = m.regions.map((r) => { const l = labelRect(r); return `<g class="region${r.later ? ' later' : ''}" data-region="${r.id}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10"/><text x="${l.x + 4}" y="${l.y + 13}">${labelText(r, l.x + 4)}</text></g>`; }).join('\n');
  const markers = m.flows.map((f) => `<marker id="${p}m${f.id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="var(--f${f.id})"/></marker>`).join('');
  const title = model.page?.svgTitle ?? labels.svgTitle;
  const colour = swatchColours(m.flows, resolveTheme(model.theme));
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" id="${p}map" class="anim" viewBox="0 0 ${m.width} ${m.height}" width="${m.width}" height="${m.height}" role="${m.nodes.some((n) => n.href) ? 'group' : 'img'}" aria-labelledby="${p}map-title" data-arch-diagram="${version}">`,
    `<title id="${p}map-title">${esc(title)}</title>`,
    `<defs>${markers}</defs>`,
    regionSvg,
    boxes.map((n) => nodeSvg(n, nodeFlows.get(n.id))).join('\n'),
    [...routed, ...within.map((w) => w.r)].map((r) => arrowSvg(r, name, labels, p)).join('\n'),
    [...badges, ...within.map((w) => w.badge)].map(badgeSvg).join('\n'),
    '</svg>',
  ].join('\n');
  const out = {
    svg,
    legend: legendHtml(m.flows, labels, colour, p),
    cards: cardsHtml(m.flows, name, colour, p),
    css: diagramCss(m.flows, m.nodes, p, flowIsolationOf(options)),
    width: m.width,
    height: m.height,
    stats: { arrows: routed.length + within.length, failures, badgeConflicts, crossings },
  };
  return { out, routes: routed.map((r) => ({ flow: r.flow.id, idx: r.idx, pts: r.pts })) };
}

/** Renders a model to SVG plus legend, step cards and the diagram CSS; pure, no I/O. */
export const render = (model, options = {}) => renderRouted(model, options).out;
