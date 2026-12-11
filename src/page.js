import { render, esc, idPrefixOf } from './render.js';
import { resolveTheme, themeCss } from './theme.js';
import { pageCss, cardsCss, pageScript } from './page-css.js';
import { defaultLabels } from './labels.js';
import { generator } from './version.js';

const optional = (cls, text) => (text ? `<p class="${cls}">${esc(text)}</p>\n` : '');

/** Builds one self-contained HTML page (inline CSS + JS, no network) for a model; pure, no I/O. */
export function toHtml(model, options = {}) {
  const page = model.page ?? {};
  const labels = { ...defaultLabels, ...model.labels, ...options.labels };
  const p = idPrefixOf(options);
  const out = render(model, options);
  const theme = resolveTheme(model.theme);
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
${pageCss(p)}
${out.css}
${cardsCss}
</style>
</head>
<body>
<div class="wrap">
${optional('kicker', page.kicker)}<h1>${esc(page.heading ?? page.title ?? labels.svgTitle)}</h1>
${optional('lede', page.lede)}<div class="controls" role="group" aria-label="${esc(labels.showOneFlow)}">
${out.legend}
</div>
<div class="tools">
<button type="button" class="switch" role="switch" aria-checked="true" id="${p}anim" data-testid="anim-switch"><span class="track" aria-hidden="true"></span>${esc(labels.animation)}</button>
<span class="hint" id="${p}hint">${esc(labels.panHint)}</span>
<span class="zoom" role="group" aria-label="${esc(labels.zoom)}"><button type="button" data-zoom="out" aria-label="${esc(labels.zoomOut)}">−</button><button type="button" data-zoom="fit" aria-label="${esc(labels.zoomFitLabel)}">${esc(labels.zoomFit)}</button><button type="button" data-zoom="in" aria-label="${esc(labels.zoomIn)}">+</button></span>
</div>
<div class="frame" id="${p}frame">
${out.svg}
</div>
<div class="cards">
${out.cards}
</div>
${optional('foot', page.foot)}</div>
<script>
${pageScript(out.width, out.height, page.storageKey ?? 'arch-diagram-anim', p)}
</script>
</body>
</html>
`;
  return { html, stats: out.stats };
}
