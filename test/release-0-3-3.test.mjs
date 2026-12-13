import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/render.js';
import { fitScale, mount, startScale } from '../src/mount.js';
import { pageScript } from '../src/page-css.js';
import { autoModel } from './fixture.mjs';
import { fakeDiagram } from './fake-dom.mjs';

const model = autoModel();
model.nodes[1] = { ...model.nodes[1], badge: 3, href: '#part-3' };
const svg = render(model).svg;
const W = Number(svg.match(/viewBox="0 0 ([\d.]+) /)[1]);

describe('startScale on a phone', () => {
  it('with a 340 px frame on a 360 px viewport, starts at 1 so diagram text keeps its full size', () => {
    const d = fakeDiagram(svg, mount, { frameWidth: 340, viewportWidth: 360 });

    assert.equal(Number(d.map.attrs.width), Math.round(W * 1));
  });

  it('with a 1280 px viewport, still starts at the fit scale', () => {
    const scale = startScale(1000, W, 1280);

    assert.equal(scale, Math.min(1.25, 998 / W));
  });
});

describe('fitScale', () => {
  it('with a 340 px frame on a 360 px viewport, clamps to the readable scale 1 instead of shrinking text', () => {
    const scale = fitScale(340, W, 360);

    assert.equal(scale, 1);
  });

  it('with a 1000 px frame on a 1280 px viewport, returns the frame fit capped at 1.25', () => {
    const scale = fitScale(1000, W, 1280);

    assert.equal(scale, Math.min(1.25, 998 / W));
  });

  it('with the Fit button pressed on a 360 px phone, keeps the readable scale', () => {
    const d = fakeDiagram(svg, mount, { frameWidth: 340, viewportWidth: 360 });

    const scale = d.api.zoom('fit');

    assert.equal(scale, 1);
  });
});

describe('pageScript', () => {
  it('with the default key, inlines fitScale so the page Fit button uses the readable clamp', () => {
    const script = pageScript('k');

    assert.match(script, /function fitScale\(/);
  });
});
