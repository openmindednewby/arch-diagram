import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/render.js';
import { toHtml } from '../src/page.js';
import { embedHtml } from '../src/embed.js';
import { hitRect, mount } from '../src/mount.js';
import { validateModel } from '../src/validate.js';
import { autoModel } from './fixture.mjs';

const linked = () => {
  const model = autoModel();
  model.nodes[1] = { ...model.nodes[1], badge: 3, href: '#part-3' };
  return model;
};

function el(attrs = {}, extra = {}) {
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

function fakeDiagram(svg, onActivate) {
  const box = svg.match(/data-box="([^"]+)"/)[1];
  const hit = el({ 'data-box': box });
  const node = el({ 'data-href': '#part-3', 'data-node': 'web' });
  const map = el({ viewBox: svg.match(/viewBox="([^"]+)"/)[1] }, { querySelectorAll: () => [hit] });
  const buttons = ['out', 'fit', 'in'].map((z) => el({ 'data-zoom': z }));
  const tools = el({}, { querySelectorAll: () => buttons });
  const frame = el({}, { clientWidth: 400 });
  const assigned = [];
  const win = el({}, { location: { assign: (h) => assigned.push(h) } });
  const byId = { '#map': map, '#frame': frame, '#tools': tools };
  const root = { defaultView: win, querySelector: (s) => byId[s] };
  const api = mount(root, { onActivate });
  return { api, hit, node, map, buttons, assigned };
}

const press = (key, target) => ({ key, target, preventDefault() {} });

describe('render node badge', () => {
  it('with a badge number, draws a number badge and moves the title right of it', () => {
    const model = linked();

    const { svg } = render(model);

    assert.match(svg, /<g class="nb"><rect [^>]*width="24" height="14" rx="7"\/><text [^>]*>3<\/text><\/g><text class="nt" x="\d+(\.\d+)?"/);
    const title = svg.match(/data-node="web"[^]*?<text class="nt" x="([\d.]+)"/)[1];
    const box = svg.match(/data-node="web"[^]*?<rect x="([\d.]+)"/)[1];
    assert.ok(Number(title) - Number(box) >= 38);
  });

  it('with a negative or fractional badge, reports it invalid', () => {
    const model = autoModel();
    model.nodes[0].badge = -1;
    model.nodes[1].badge = 1.5;

    const errors = validateModel(model);

    assert.equal(errors.filter((e) => /badge must be an integer/.test(e)).length, 2);
  });
});

describe('render node link', () => {
  it('with an href, makes the node a focusable link named by badge and title', () => {
    const model = linked();

    const { svg } = render(model);

    assert.match(svg, /data-node="web"[^>]*data-href="#part-3" tabindex="0" role="link" aria-label="3 Web app"/);
    assert.match(svg, /<svg [^>]*role="group"/);
  });

  it('with no href anywhere, keeps the svg an image and no node focusable', () => {
    const model = autoModel();

    const { svg } = render(model);

    assert.match(svg, /<svg [^>]*role="img"/);
    assert.doesNotMatch(svg, /tabindex|class="hit"/);
  });

  it('with a link node, styles a visible focus ring in the focus colour', () => {
    const model = linked();

    const { html } = toHtml(model);

    assert.match(html, /#map \.node\[data-href\]:focus-visible>rect:first-child\{stroke:var\(--focus\);stroke-width:3\}/);
  });
});

describe('mount node activation', () => {
  it('with Enter on a link node, calls onActivate with the node id and href', () => {
    const calls = [];
    const d = fakeDiagram(render(linked()).svg, (a) => calls.push([a.id, a.href]));

    d.map.fire('keydown', press('Enter', d.node));

    assert.deepEqual(calls, [['web', '#part-3']]);
  });

  it('with a click on a link node and no onActivate, goes to the href', () => {
    const d = fakeDiagram(render(linked()).svg);

    d.map.fire('click', press(undefined, d.node));

    assert.deepEqual(d.assigned, ['#part-3']);
  });

  it('with Space or a click outside a link node, activates nothing', () => {
    const calls = [];
    const d = fakeDiagram(render(linked()).svg, (a) => calls.push(a.id));

    d.map.fire('keydown', press(' ', d.node));
    d.map.fire('click', press(undefined, el()));

    assert.deepEqual(calls, []);
  });
});

describe('hit area', () => {
  it('with a 144 x 64 node at scale 0.25, grows to 44 screen px each side around the same centre', () => {
    const box = { x: 100, y: 50, w: 144, h: 64 };

    const r = hitRect(box, 0.25, 44);

    assert.deepEqual({ w: r.w * 0.25, h: r.h * 0.25, cx: r.x + r.w / 2, cy: r.y + r.h / 2 }, { w: 44, h: 44, cx: 172, cy: 82 });
  });

  it('with the zoom out button pressed to the minimum, keeps the link hit area at least 44 x 44 screen px', () => {
    const d = fakeDiagram(render(linked()).svg);
    const out = d.buttons[0];

    for (let i = 0; i < 12; i++) out.fire('click', {});

    const scale = d.api.zoom('out');
    assert.equal(scale, 0.25);
    assert.ok(Number(d.hit.attrs.width) * scale >= 44 && Number(d.hit.attrs.height) * scale >= 44);
  });
});

describe('embedHtml', () => {
  it('with an id prefix, returns the pan hint and the out / fit / in zoom buttons scoped to the prefix', () => {
    const model = autoModel();

    const { html, css } = embedHtml(model, { idPrefix: 'x-' });

    assert.match(html, /<div class="tools" id="x-tools">/);
    assert.match(html, /<span class="hint" id="x-hint">Drag or scroll inside the frame to pan\.<\/span>/);
    assert.deepEqual([...html.matchAll(/data-zoom="(\w+)"/g)].map((m) => m[1]), ['out', 'fit', 'in']);
    assert.match(html, /<div class="frame" id="x-frame">\n<svg /);
    assert.match(css, /#x-tools \.zoom button\{min-width:48px;min-height:44px/);
    assert.doesNotMatch(css, /(^|\n)(\*|body|:root)\{/);
  });

  it('with a page, inlines a page script that compiles and mounts the same zoom', () => {
    const model = linked();

    const { html } = toHtml(model, { idPrefix: 'one-' });

    const script = html.match(/<script>\n([^]*)<\/script>/)[1];
    assert.doesNotThrow(() => new Function(script));
    assert.match(script, /mount\(document, \{ idPrefix: 'one-' \}\)/);
    assert.match(html, /<div class="tools" id="one-tools">/);
  });
});
