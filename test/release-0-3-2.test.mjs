import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/render.js';
import { mount, startScale } from '../src/mount.js';
import { autoModel } from './fixture.mjs';
import { fakeDiagram } from './fake-dom.mjs';

const model = autoModel();
model.nodes[1] = { ...model.nodes[1], badge: 3, href: '#part-3' };
const svg = render(model).svg;
const W = Number(svg.match(/viewBox="0 0 ([\d.]+) /)[1]);

describe('mount start scale by viewport', () => {
  it('with a 621 px frame on a 1280 px desktop viewport, starts at the fit scale so the drawing fits', () => {
    const d = fakeDiagram(svg, mount, { frameWidth: 621, viewportWidth: 1280 });

    assert.equal(Number(d.map.attrs.width), Math.round(W * Math.min(1.25, 619 / W)));
    assert.ok(Number(d.map.attrs.width) <= 619);
  });

  it('with a 340 px frame on a 360 px phone viewport, starts at the readable scale 1 so the frame pans', () => {
    const d = fakeDiagram(svg, mount, { frameWidth: 340, viewportWidth: 360 });

    assert.equal(Number(d.map.attrs.width), Math.round(W * 1));
  });

  it('with no viewport width given, keys on the frame width as before', () => {
    assert.equal(startScale(700, W), 1);
    assert.equal(startScale(700, W, 1280), Math.min(1.25, 698 / W));
  });
});
