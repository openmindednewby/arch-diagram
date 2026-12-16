import { idPrefixOf, diagramCss, flowIsolationOf, render } from './render.js';
import { resolveTheme, themeCss } from './theme.js';
import { diagramRulesCss, groupCss, toolsCss } from './page-css.js';
import { defaultLabels } from './labels.js';
import { toolsHtml } from './tools.js';

/** Returns CSS for one diagram inside a host page: theme variables, rules and flow isolation, all scoped to the prefixed svg id. */
export function embedCss(model, options = {}) {
  const p = idPrefixOf(options);
  const ids = model.flows.map((f) => f.id);
  const theme = resolveTheme(model.theme);
  return [themeCss(theme, ids, `#${p}map`), diagramRulesCss(p) + groupCss(theme, p), diagramCss(model.flows, model.nodes, p, flowIsolationOf(options))].join('\n');
}

/** Returns the embeddable tools row (pan hint, zoom buttons) plus framed svg, its scoped CSS, legend and cards; call mount to wire it. */
export function embedHtml(model, options = {}) {
  const p = idPrefixOf(options);
  const labels = { ...defaultLabels, ...model.labels, ...options.labels };
  const out = render(model, options);
  const theme = resolveTheme(model.theme), ids = model.flows.map((f) => f.id);
  const html = `${toolsHtml(labels, p)}\n<div class="frame" id="${p}frame">\n${out.svg}\n</div>`;
  const css = [embedCss(model, options), themeCss(theme, ids, `[data-arch-legend="${p}"]`), themeCss(theme, ids, `#${p}tools`), themeCss(theme, ids, `#${p}frame`), toolsCss(`#${p}tools`, `#${p}frame`)].join('\n');
  return { html, css, legend: out.legend, cards: out.cards, width: out.width, height: out.height, stats: out.stats };
}
