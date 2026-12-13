import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/render.js';
import { embedHtml } from '../src/embed.js';
import { mount } from '../src/mount.js';
import { autoModel } from './fixture.mjs';
import { fakeDiagram } from './fake-dom.mjs';

const linked = () => {
  const model = autoModel();
  model.nodes[1] = { ...model.nodes[1], badge: 3, href: '#part-3' };
  return model;
};
const widthOf = (svg) => Number(svg.match(/viewBox="0 0 ([\d.]+) /)[1]);

describe('embedHtml legend', () => {
  it('with the legend placed outside the frame, gives every swatch its own colour and scopes the theme to the legend', () => {
    const model = autoModel();

    const { legend, cards, css } = embedHtml(model, { idPrefix: 'x-' });

    assert.match(legend, /data-testid="flow-A" data-arch-legend="x-"><svg [^>]*><line [^>]*stroke="var\(--fA,#2f63a8\)"/);
    assert.match(legend, /data-testid="flow-B" data-arch-legend="x-"><svg [^>]*><line [^>]*stroke="var\(--fB,#a85a0c\)"/);
    assert.match(cards, /<span class="key" style="background:var\(--fA,#2f63a8\)">/);
    assert.match(css, /\[data-arch-legend="x-"\]\{--bg:[^}]*--fA:#2f63a8;--fB:#a85a0c/);
    assert.match(css, /\[data-theme="dark"\] \[data-arch-legend="x-"\]\{[^}]*--fA:#7fb0f0/);
  });
});

describe('mount refit', () => {
  it('with the frame resized from 1280 to 900 px, refits the svg width to the new frame', () => {
    const svg = render(linked()).svg, W = widthOf(svg);
    const d = fakeDiagram(svg, mount, { frameWidth: 1280, resizeObserver: true });

    d.resize(900);

    assert.equal(Number(d.map.attrs.width), Math.round(W * Math.min(1.25, 898 / W)));
  });

  it('with refit called after the frame width changed and no observer, fits the new width', () => {
    const svg = render(linked()).svg, W = widthOf(svg);
    const d = fakeDiagram(svg, mount, { frameWidth: 1280 });
    d.frame.clientWidth = 1000;

    const scale = d.api.refit();

    assert.equal(scale, Math.min(1.25, 998 / W));
  });
});

describe('mount narrow frame', () => {
  it('with a 700 px frame where the diagram would fit at 0.87, starts at the readable scale 1 so the frame pans', () => {
    const svg = render(linked()).svg, W = widthOf(svg);

    const d = fakeDiagram(svg, mount, { frameWidth: 700 });

    assert.equal(Number(d.map.attrs.width), Math.round(W * 1));
  });
});

describe('mount hit area after rounding', () => {
  it('with every frame width from 720 to 1300 px, keeps the link hit area at least minHit screen px at the rounded svg size', () => {
    const svg = render(linked()).svg;
    const [, , W, H] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const short = [];

    for (let fw = 720; fw <= 1300; fw++) {
      const d = fakeDiagram(svg, mount, { frameWidth: fw, minHit: 300 });
      const shown = Math.min(Number(d.map.attrs.width) / W, Number(d.map.attrs.height) / H);
      if (Number(d.hit.attrs.width) * shown < 300 || Number(d.hit.attrs.height) * shown < 300) short.push(fw);
    }

    assert.deepEqual(short, []);
  });
});
