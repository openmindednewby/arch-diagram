export function el(attrs = {}, extra = {}) {
  const listeners = {};
  const classes = new Set();
  return {
    attrs: { ...attrs },
    listeners,
    getAttribute(k) { return this.attrs[k] ?? null; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    addEventListener(t, f) { (listeners[t] ??= []).push(f); },
    removeEventListener(t, f) { listeners[t] = (listeners[t] ?? []).filter((g) => g !== f); },
    fire(t, e) { (listeners[t] ?? []).forEach((f) => f(e)); },
    closest(sel) { return sel.includes('[data-href]') && this.attrs['data-href'] ? this : null; },
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) },
    ...extra,
  };
}

export function fakeDiagram(svg, mount, options = {}) {
  const box = svg.match(/data-box="([^"]+)"/)[1];
  const hit = el({ 'data-box': box });
  const node = el({ 'data-href': '#part-3', 'data-node': 'web' });
  const map = el({ viewBox: svg.match(/viewBox="([^"]+)"/)[1] }, { querySelectorAll: () => [hit] });
  const buttons = ['out', 'fit', 'in'].map((z) => el({ 'data-zoom': z }));
  const tools = el({}, { querySelectorAll: () => buttons });
  const frame = el({}, { clientWidth: options.frameWidth ?? 400 });
  const assigned = [];
  const observers = [];
  const ResizeObserver = class { constructor(cb) { this.cb = cb; this.on = false; observers.push(this); } observe() { this.on = true; } disconnect() { this.on = false; } };
  const win = el({}, { innerWidth: options.viewportWidth, location: { assign: (h) => assigned.push(h) }, ...(options.resizeObserver ? { ResizeObserver } : {}) });
  const byId = { '#map': map, '#frame': frame, '#tools': tools };
  const view = { rendered: true };
  const chips = options.chips ?? [];
  const doc = { defaultView: win, querySelectorAll: (s) => (s === '[data-arch-legend=""][data-pick]' ? chips : []) };
  const root = options.chips ? { ownerDocument: doc, querySelector: (s) => byId[s], getClientRects: () => (view.rendered ? [{}] : []) } : { defaultView: win, querySelector: (s) => byId[s] };
  const api = mount(root, { onActivate: options.onActivate, minHit: options.minHit });
  const resize = (w) => { frame.clientWidth = w; observers.filter((o) => o.on).forEach((o) => o.cb([])); };
  const setRendered = (on) => { view.rendered = on; resize(on ? (options.frameWidth ?? 400) : 0); };
  return { api, hit, node, map, buttons, assigned, frame, observers, resize, setRendered };
}
