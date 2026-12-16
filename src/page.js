import { render, esc, idPrefixOf } from './render.js';
import { resolveTheme, themeCss } from './theme.js';
import { pageCss, cardsCss, pageScript } from './page-css.js';
import { defaultLabels } from './labels.js';
import { generator } from './version.js';
import { toolsHtml } from './tools.js';
import { isAutoLayout, stackModel } from './stack.js';
import { diagramRulesCss, groupCss } from './page-css.js';

const optional = (cls, text) => (text ? `<p class="${cls}">${esc(text)}</p>\n` : '');

/** Builds one self-contained HTML page (inline CSS + JS, no network) for a model; pure, no I/O. */
export function toHtml(model, options = {}) {
  const page = model.page ?? {};
  const labels = { ...defaultLabels, ...model.labels, ...options.labels };
  const p = idPrefixOf(options);
  const out = render(model, options);
  const theme = resolveTheme(model.theme);
  const phone = model.phone !== false && isAutoLayout(model) ? render(stackModel(model), { ...options, idPrefix: `${p}ph` }) : null;
  const phoneCss = phone ? `${diagramRulesCss(`${p}ph`)}${groupCss(theme, `${p}ph`)}\n${phone.css}\n#${p}phframe{overflow:auto}\n@media (max-width:719px){#${p}frame,#${p}tools{display:none}}\n@media (min-width:720px){#${p}phframe{display:none}}\n` : '';
  const phoneFrame = phone ? `<div class="frame" id="${p}phframe">\n${phone.svg}\n</div>\n` : '';
  const html = `<!doctype html>
<html lang="${esc(page.lang ?? 'en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="generator" content="${esc(generator)}">
<title>${esc(page.title ?? labels.svgTitle)}</title>
<style>
${themeCss(theme, model.flows.map((f) => f.id))}
${pageCss(p)}${groupCss(theme, p)}
${out.css}
${cardsCss}
${phoneCss}</style>
</head>
<body>
<div class="wrap">
${optional('kicker', page.kicker)}<h1>${esc(page.heading ?? page.title ?? labels.svgTitle)}</h1>
${optional('lede', page.lede)}<div class="controls" role="group" aria-label="${esc(labels.showOneFlow)}">
${out.legend}
</div>
${toolsHtml(labels, p, `<button type="button" class="switch" role="switch" aria-checked="true" id="${p}anim" data-testid="anim-switch"><span class="track" aria-hidden="true"></span>${esc(labels.animation)}</button>\n`)}
<div class="frame" id="${p}frame">
${out.svg}
</div>
${phoneFrame}<div class="cards">
${out.cards}
</div>
${optional('foot', page.foot)}</div>
<script>
${pageScript(page.storageKey ?? 'arch-diagram-anim', p)}
</script>
</body>
</html>
`;
  return { html, stats: out.stats };
}
