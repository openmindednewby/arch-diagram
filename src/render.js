import { makeGrid, route, pathD } from './router.js';
import { layoutModel } from './layout.js';
import { assertValid } from './validate.js';
import { placeBadges } from './badges.js';
import { defaultLabels } from './labels.js';
import { version } from './version.js';

const PULSE = '3 21';
const PREFIX = /^([A-Za-z][A-Za-z0-9_-]*)?$/;
const SEED_MOD = 2147483647;
const SEED_MUL = 16807;

/** Escapes text for HTML and SVG content and attributes. */
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const labelRect = (r) => ({ x: r.x + 8, y: r.y + 6, w: r.label.length * 6.9 + 8, h: 18 });
const span = (byId, [a, b]) => Math.abs(byId.get(a).x - byId.get(b).x) + Math.abs(byId.get(a).y - byId.get(b).y);
const dashLen = (d) => (d ? d.split(' ').map(Number).reduce((a, b) => a + b, 0) : 24);

/** Returns the fixed routing order: shortest step first, then an optional seeded shuffle. */
export function routeOrder(flows, byId, seed) {
  const order = flows.flatMap((f) => f.steps.map((s, i) => ({ f, i, s })));
  order.sort((a, b) => span(byId, a.s) - span(byId, b.s));
  if (seed === undefined) return order;
  let state = seed;
  const rnd = () => (state = (state * SEED_MUL) % SEED_MOD) / SEED_MOD;
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}

function routeAll(m, byId, regionLabels) {
  const obstacles = [...m.nodes.map((n) => ({ ...n, pad: 8 })), ...regionLabels.map((l) => ({ ...l, pad: 4 }))];
  const grid = makeGrid(m.width, m.height, obstacles);
  const routed = [], failures = [];
  for (const o of routeOrder(m.flows, byId, m.routing?.seed)) {
    const pts = route(grid, byId.get(o.s[0]), byId.get(o.s[1]));
    if (!pts) { failures.push(`${o.f.id}${o.i + 1}`); continue; }
    routed.push({ flow: o.f, idx: o.i, step: o.s, pts });
  }
  return { routed, failures };
}

function nodeSvg(n, flowsIn) {
  const lines = n.s.map((s, i) => `<text class="ns" x="${n.x + 10}" y="${n.y + 37 + i * 15}">${esc(s)}</text>`).join('');
  const count = n.count ? `<text class="nc" x="${n.x + n.w - 8}" y="${n.y + 21}">×${n.count}</text>` : '';
  return `<g class="node${n.later ? ' later' : ''}" data-in="${[...flowsIn].join(' ')}"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.shape === 'actor' ? 16 : 6}"/><text class="nt" x="${n.x + 10}" y="${n.y + 21}">${esc(n.t)}</text>${lines}${count}</g>`;
}

/** Returns the id prefix from the options; throws when it cannot start an HTML id and CSS selector. */
export function idPrefixOf(options = {}) {
  const prefix = options.idPrefix ?? '';
  if (typeof prefix !== 'string' || !PREFIX.test(prefix)) throw new Error(`bad idPrefix: ${String(prefix)}`);
  return prefix;
}

function arrowSvg(r, name, labels, p) {
  const d = pathD(r.pts), f = r.flow, L = dashLen(f.dash);
  const label = `${f.id}${r.idx + 1} ${name(r.step[0])} ${labels.to} ${name(r.step[1])}: ${r.step[2]}`;
  const base = `<path class="fp${f.dash ? ' dashed' : ''}" d="${d}" stroke="var(--f${f.id})" ${f.dash ? `stroke-dasharray="${f.dash}" ` : ''}style="--L:-${L}px;--D:${(L / 36).toFixed(2)}s" marker-end="url(#${p}m${f.id})"><title>${esc(label)}</title></path>`;
  const pulse = f.dash ? '' : `<path class="pulse" d="${d}" stroke-dasharray="${PULSE}" style="--L:-24px;--D:0.6s"/>`;
  return `<g data-f="${f.id}">${base}${pulse}</g>`;
}

function badgeSvg(b) {
  const f = b.r.flow, label = `${f.id}${b.r.idx + 1}`;
  const txt = b.vert
    ? `<text x="${b.x + b.w / 2}" y="${b.y + 10}">${label[0]}</text><text x="${b.x + b.w / 2}" y="${b.y + 20}">${label.slice(1)}</text>`
    : `<text x="${b.x + b.w / 2}" y="${b.y + 10.5}">${label}</text>`;
  return `<g class="badge" data-f="${f.id}"><title>${esc(`${label}: ${b.r.step[2]}`)}</title><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="7" fill="var(--f${f.id})"/>${txt}</g>`;
}

function legendHtml(flows, labels) {
  const all = `<button type="button" class="chip" data-pick="all" aria-pressed="true" data-testid="flow-all">${esc(labels.allFlows)}</button>`;
  const chips = flows.map((f) => `<button type="button" class="chip" data-pick="${f.id}" aria-pressed="false" data-testid="flow-${f.id}"><svg width="30" height="10" aria-hidden="true"><line x1="1" y1="5" x2="29" y2="5" stroke="var(--f${f.id})" stroke-width="3" ${f.dash ? `stroke-dasharray="${f.dash}"` : ''}/></svg><b>${f.id}</b>${esc(f.name)}</button>`).join('\n');
  return `${all}\n${chips}`;
}

function cardsHtml(flows, name) {
  return flows.map((f) => `<section class="card" data-card="${f.id}"><h3><span class="key" style="background:var(--f${f.id})">${f.id}</span>${esc(f.name)}</h3><ol>${f.steps.map(([a, b, t], i) => `<li><span class="sn">${f.id}${i + 1}</span><span><strong>${esc(name(a))} → ${esc(name(b))}</strong> ${esc(t)}</span></li>`).join('')}</ol></section>`).join('\n');
}

function diagramCss(flows, nodes, p) {
  const dim = flows.map((f) => `#${p}map[data-only="${f.id}"] [data-f]:not([data-f="${f.id}"]){opacity:.07;animation:none}#${p}map[data-only="${f.id}"] [data-f]:not([data-f="${f.id}"]) *{animation:none}#${p}map[data-only="${f.id}"] .node:not([data-in~="${f.id}"]){opacity:.35}`).join('\n');
  return nodes.some((n) => n.count) ? `${dim}\n#${p}map .nc{font:700 11px/1 var(--mono);fill:var(--muted);text-anchor:end}` : dim;
}

/** Renders a model to SVG plus legend, step cards and the diagram CSS; pure, no I/O. */
export function render(model, options = {}) {
  assertValid(model);
  const p = idPrefixOf(options);
  const m = layoutModel(model);
  const labels = { ...defaultLabels, ...model.labels, ...options.labels };
  const byId = new Map([...m.nodes, ...m.regions].map((n) => [n.id, n]));
  const name = (id) => byId.get(id).t ?? byId.get(id).label;
  const regionLabels = m.regions.map(labelRect);
  const { routed, failures } = routeAll(m, byId, regionLabels);
  const { badges, badgeConflicts } = placeBadges(routed, m.nodes, regionLabels);
  const nodeFlows = new Map(m.nodes.map((n) => [n.id, new Set()]));
  for (const f of m.flows) for (const [a, b] of f.steps) { nodeFlows.get(a)?.add(f.id); nodeFlows.get(b)?.add(f.id); }
  const regionSvg = m.regions.map((r) => { const l = labelRect(r); return `<g class="region${r.later ? ' later' : ''}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10"/><text x="${l.x + 4}" y="${l.y + 13}">${esc(r.label)}</text></g>`; }).join('\n');
  const markers = m.flows.map((f) => `<marker id="${p}m${f.id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="var(--f${f.id})"/></marker>`).join('');
  const title = model.page?.svgTitle ?? labels.svgTitle;
  const svg = [
    `<svg id="${p}map" class="anim" viewBox="0 0 ${m.width} ${m.height}" width="${m.width}" height="${m.height}" role="img" aria-labelledby="${p}map-title" data-arch-diagram="${version}">`,
    `<title id="${p}map-title">${esc(title)}</title>`,
    `<defs>${markers}</defs>`,
    regionSvg,
    m.nodes.map((n) => nodeSvg(n, nodeFlows.get(n.id))).join('\n'),
    routed.map((r) => arrowSvg(r, name, labels, p)).join('\n'),
    badges.map(badgeSvg).join('\n'),
    '</svg>',
  ].join('\n');
  return {
    svg,
    legend: legendHtml(m.flows, labels),
    cards: cardsHtml(m.flows, name),
    css: diagramCss(m.flows, m.nodes, p),
    width: m.width,
    height: m.height,
    stats: { arrows: routed.length, failures, badgeConflicts },
  };
}
