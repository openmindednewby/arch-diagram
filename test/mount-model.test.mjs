import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mount } from '../src/mount.js';
import { render } from '../src/render.js';
import { autoModel } from './fixture.mjs';

const host = (width) => {
  const el = { innerHTML: '', clientWidth: width, ownerDocument: { defaultView: { innerWidth: width } } };
  return el;
};
const widthOf = (html) => Number(html.match(/<svg [^>]*viewBox="0 0 ([\d.]+) /)[1]);

describe('mount with a model', () => {
  it('with a 1280 px host, draws the wide layout and wires it', () => {
    const el = host(1280);
    const wired = [];

    const handle = mount(el, autoModel(), { mountFn: (root, o) => { wired.push(o.idPrefix); return { dispose() {} }; } });

    assert.equal(handle.layout, 'wide');
    assert.equal(widthOf(el.innerHTML), render(autoModel()).width);
    assert.deepEqual(wired, ['']);
  });

  it('with a 360 px host, draws the stacked phone layout', () => {
    const el = host(360);

    const handle = mount(el, autoModel(), { mountFn: () => ({ dispose() {} }) });

    assert.equal(handle.layout, 'stacked');
    assert.ok(widthOf(el.innerHTML) <= 360);
  });

  it('with update called on a new model, redraws from it', () => {
    const el = host(1280);
    const handle = mount(el, autoModel(), { mountFn: () => ({ dispose() {} }) });
    const next = autoModel();
    next.nodes[0].t = 'Visitor';

    handle.update(next);

    assert.match(el.innerHTML, />Visitor</);
  });
});
