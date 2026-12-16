import { mountModel } from './mount-model.js';

/** Returns a box grown around its centre so it measures at least min screen px on each side at the given scale. */
export function hitRect(box, scale, min) {
  var need = Math.ceil((min / scale) * 1000) / 1000;
  var w = Math.max(box.w, need), h = Math.max(box.h, need);
  return { x: box.x - (w - box.w) / 2, y: box.y - (h - box.h) / 2, w: w, h: h };
}

/** Returns the start scale: 1 on a phone (viewport below 720 px) so text stays readable and the frame pans, else the fit scale capped at 1.25. */
export function startScale(frameWidth, diagramWidth, viewportWidth) {
  var vw = viewportWidth === undefined ? frameWidth : viewportWidth;
  return vw < 720 ? 1 : Math.min(1.25, (frameWidth - 2) / diagramWidth);
}

/** Returns the Fit scale: the frame fit capped at 1.25, never below the readable scale 1 on a phone (viewport below 720 px). */
export function fitScale(frameWidth, diagramWidth, viewportWidth) {
  var vw = viewportWidth === undefined ? frameWidth : viewportWidth, fitted = Math.min(1.25, (frameWidth - 2) / diagramWidth);
  return vw < 720 ? Math.max(1, fitted) : fitted;
}

/** Wires zoom, drag-pan (or, given a model, draws it first via mountModel), link-node activation, 44 px hit areas, refit on resize and hides its flow chips while the host is hidden. */
export function mount(root, options, extra) {
  if (options && Array.isArray(options.regions)) return mountModel(root, options, Object.assign({ mountFn: mount }, extra));
  var o = options || {}, p = o.idPrefix || '', min = o.minHit || 44;
  var doc = root.ownerDocument || root, win = doc.defaultView;
  var map = root.querySelector('#' + p + 'map'), frame = root.querySelector('#' + p + 'frame'), tools = root.querySelector('#' + p + 'tools');
  var vb = map.getAttribute('viewBox').split(' ').map(Number), W = vb[2], H = vb[3], scale = 1, drag = null, lastWidth = -1;
  var hits = Array.prototype.slice.call(map.querySelectorAll('[data-href] .hit'));
  function apply() {
    var w = Math.max(1, Math.round(W * scale)), h = Math.max(1, Math.round(H * scale)), shown = Math.min(w / W, h / H);
    map.setAttribute('width', w); map.setAttribute('height', h);
    hits.forEach(function (el) {
      var b = el.getAttribute('data-box').split(' ').map(Number);
      var r = hitRect({ x: b[0], y: b[1], w: b[2], h: b[3] }, shown, min);
      el.setAttribute('x', r.x); el.setAttribute('y', r.y); el.setAttribute('width', r.w); el.setAttribute('height', r.h);
    });
  }
  function fit() { return fitScale(frame.clientWidth, W, win.innerWidth); }
  function zoom(z) { scale = z === 'fit' ? fit() : Math.max(0.25, Math.min(2.5, scale * (z === 'in' ? 1.25 : 0.8))); apply(); return scale; }
  function refit() { lastWidth = frame.clientWidth; scale = startScale(lastWidth, W, win.innerWidth); apply(); return scale; }
  if (tools) tools.querySelectorAll('[data-zoom]').forEach(function (b) { b.addEventListener('click', function () { zoom(b.getAttribute('data-zoom')); }); });
  function activate(e) {
    var g = e.target.closest('[data-href]');
    if (!g) return;
    e.preventDefault();
    var href = g.getAttribute('data-href');
    if (o.onActivate) o.onActivate({ id: g.getAttribute('data-node'), href: href, event: e });
    else win.location.assign(href);
  }
  function onKey(e) { if (e.key === 'Enter') activate(e); }
  function onDown(e) {
    if (e.pointerType !== 'mouse' || e.target.closest('button,[data-href]')) return;
    drag = { x: e.clientX, y: e.clientY, l: frame.scrollLeft, t: frame.scrollTop }; frame.classList.add('dragging');
  }
  function onMove(e) { if (!drag) return; frame.scrollLeft = drag.l - (e.clientX - drag.x); frame.scrollTop = drag.t - (e.clientY - drag.y); }
  function onUp() { drag = null; frame.classList.remove('dragging'); }
  function syncChips() {
    var shown = root === doc || !root.getClientRects || root.getClientRects().length > 0;
    var chips = doc.querySelectorAll ? doc.querySelectorAll('[data-arch-legend="' + p + '"][data-pick]') : [];
    Array.prototype.forEach.call(chips, function (c) { if (shown) c.style.removeProperty('display'); else c.style.setProperty('display', 'none', 'important'); });
  }
  function onResize() { syncChips(); if (frame.clientWidth !== lastWidth) refit(); }
  map.addEventListener('click', activate); map.addEventListener('keydown', onKey);
  frame.addEventListener('pointerdown', onDown); win.addEventListener('pointermove', onMove); win.addEventListener('pointerup', onUp);
  var observer = win.ResizeObserver ? new win.ResizeObserver(onResize) : null;
  if (observer) observer.observe(frame);
  refit();
  return {
    zoom: zoom,
    refit: refit,
    dispose: function () {
      win.removeEventListener('pointermove', onMove); win.removeEventListener('pointerup', onUp);
      if (observer) observer.disconnect();
    },
  };
}
