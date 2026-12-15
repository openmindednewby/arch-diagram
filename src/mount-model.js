import { embedHtml } from './embed.js';
import { isAutoLayout, stackModel } from './stack.js';

const PHONE_MAX = 720;

/** Draws a model into a host element (stacked below 720 px), wires it with the given mount and returns { layout, update, dispose }. */
export function mountModel(el, model, options = {}) {
  const win = el.ownerDocument?.defaultView ?? {};
  const wire = options.mountFn;
  const idPrefix = options.idPrefix ?? '';
  let wired = null;
  let current = model;
  const draw = () => {
    wired?.dispose?.();
    const width = Math.min(el.clientWidth || Infinity, win.innerWidth || Infinity);
    const stacked = width < PHONE_MAX && current.phone !== false && isAutoLayout(current);
    const out = embedHtml(stacked ? stackModel(current) : current, { idPrefix, labels: options.labels, flowIsolation: options.flowIsolation });
    el.innerHTML = `<style>${out.css}</style>\n${out.html}`;
    wired = wire(el, { idPrefix, onActivate: options.onActivate, minHit: options.minHit });
    return stacked ? 'stacked' : 'wide';
  };
  const handle = {
    layout: draw(),
    update(next) { current = next; handle.layout = draw(); },
    dispose() { wired?.dispose?.(); },
  };
  return handle;
}
