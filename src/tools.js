import { esc } from './esc.js';

/** Returns the tools row: an optional leading control, the pan hint and the zoom out / fit / in group. */
export function toolsHtml(labels, p = '', lead = '') {
  const zoom = `<span class="zoom" role="group" aria-label="${esc(labels.zoom)}"><button type="button" data-zoom="out" aria-label="${esc(labels.zoomOut)}">−</button><button type="button" data-zoom="fit" aria-label="${esc(labels.zoomFitLabel)}">${esc(labels.zoomFit)}</button><button type="button" data-zoom="in" aria-label="${esc(labels.zoomIn)}">+</button></span>`;
  return `<div class="tools" id="${p}tools">
${lead}<span class="hint" id="${p}hint">${esc(labels.panHint)}</span>
${zoom}
</div>`;
}
