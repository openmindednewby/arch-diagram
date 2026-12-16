import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/render.js';
import { mount } from '../src/mount.js';
import { autoModel } from './fixture.mjs';
import { fakeDiagram } from './fake-dom.mjs';

const model = autoModel();
model.nodes[1] = { ...model.nodes[1], href: '#part-3' };
const svg = render(model).svg;
const chip = () => {
  const style = {};
  return { style: { setProperty: (k, v) => { style[k] = v; }, removeProperty: (k) => { delete style[k]; } }, shown: () => style.display !== 'none' };
};

describe('mount flow chips', () => {
  it('with the host hidden by a view switch (UML shown), hides the flow chips', () => {
    const chips = [chip(), chip()];
    const d = fakeDiagram(svg, mount, { resizeObserver: true, chips });

    d.setRendered(false);

    assert.deepEqual(chips.map((c) => c.shown()), [false, false]);
  });

  it('with the host shown again (Flow view), restores the flow chips', () => {
    const chips = [chip(), chip()];
    const d = fakeDiagram(svg, mount, { resizeObserver: true, chips });
    d.setRendered(false);

    d.setRendered(true);

    assert.deepEqual(chips.map((c) => c.shown()), [true, true]);
  });
});
