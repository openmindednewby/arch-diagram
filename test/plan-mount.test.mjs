import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mountPlan } from '../src/plan-mount.js';
import { oneServer } from './plan-fixture.mjs';

const attrsOf = (tag) => Object.fromEntries([...tag.matchAll(/ ([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? '']));

function fakeNode(attrs = {}) {
  const classes = new Set();
  const node = {
    attrs,
    classes,
    innerHTML: '',
    getAttribute: (k) => attrs[k] ?? null,
    hasAttribute: (k) => k in attrs,
    setAttribute: (k, v) => { attrs[k] = v; },
    removeAttribute: (k) => { delete attrs[k]; },
    classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) },
  };
  node.closest = () => node;
  return node;
}

function fakeHost({ reduced = false, stored = null } = {}) {
  const saved = { value: stored }, media = { matches: reduced, listeners: [] }, clicks = [];
  media.addEventListener = (_, f) => media.listeners.push(f);
  media.removeEventListener = (_, f) => { media.listeners = media.listeners.filter((g) => g !== f); };
  const svgs = [fakeNode(), fakeNode()], root = fakeNode(), views = { wide: fakeNode(), phone: fakeNode() };
  let buttons = [], html = '';
  const el = {
    ownerDocument: { defaultView: { localStorage: { getItem: () => saved.value, setItem: (_, v) => { saved.value = v; } }, matchMedia: () => media } },
    get innerHTML() { return html; },
    set innerHTML(text) { html = text; buttons = [...text.matchAll(/<button[^>]*>/g)].map((m) => fakeNode(attrsOf(m[0]))); },
    querySelector: (s) => (s === '.ad-plan' ? root : views[s.match(/data-view="(\w+)"/)[1]]),
    querySelectorAll: (s) => (s.endsWith('svg') ? svgs : buttons.filter((b) => b.hasAttribute(s.slice(1, -1)))),
    addEventListener: (_, f) => clicks.push(f),
    removeEventListener: (_, f) => clicks.splice(clicks.indexOf(f), 1),
  };
  const button = (name, value = '') => buttons.find((b) => b.attrs[name] === value);
  const click = (name, value) => clicks.forEach((f) => f({ target: button(name, value) }));
  return { el, svgs, views, saved, media, button, click };
}

describe('mountPlan', () => {
  it('with one switch clicked, redraws both views without its lines and reports the choice', () => {
    const host = fakeHost(), seen = [];
    const handle = mountPlan(host.el, oneServer(), { onChange: (on) => seen.push(on) });

    host.click('data-detail-switch', 'cost');

    for (const view of Object.values(host.views)) {
      assert.doesNotMatch(view.innerHTML, /data-detail="cost"/);
      assert.match(view.innerHTML, /data-detail="size"/);
    }
    assert.equal(host.button('data-detail-switch', 'cost').attrs['aria-pressed'], 'false');
    assert.equal(host.button('data-set', 'all').attrs['aria-pressed'], 'false');
    assert.equal(handle.on.cost, false);
    assert.deepEqual(seen, [{ place: true, copies: true, size: true, cost: false, people: true }]);
  });

  it('with Simple then Show all, turns every switch off and on again', () => {
    const host = fakeHost();
    const handle = mountPlan(host.el, oneServer());

    host.click('data-set', 'none');
    const simple = { on: handle.on, html: host.views.wide.innerHTML };
    host.click('data-set', 'all');

    assert.ok(Object.values(simple.on).every((v) => v === false));
    assert.doesNotMatch(simple.html, /data-detail=/);
    assert.ok(Object.values(handle.on).every(Boolean));
  });

  it('with a flow picked twice, shows only that flow and then all of them', () => {
    const host = fakeHost();
    mountPlan(host.el, oneServer());

    host.click('data-pick', 'B');
    const only = host.svgs.map((s) => s.attrs['data-only']);
    host.click('data-pick', 'B');

    assert.deepEqual(only, ['B', 'B']);
    assert.deepEqual(host.svgs.map((s) => 'data-only' in s.attrs), [false, false]);
  });

  for (const [name, setup, moving] of [['no preference', {}, true], ['reduced motion', { reduced: true, stored: 'on' }, false], ['motion switched off before', { stored: 'off' }, false]]) {
    it(`with ${name}, the arrows ${moving ? 'move' : 'stand still'} at first`, () => {
      const host = fakeHost(setup);

      mountPlan(host.el, oneServer());

      assert.deepEqual(host.svgs.map((s) => s.classes.has('anim')), [moving, moving]);
      assert.equal(host.button('data-anim').attrs['aria-checked'], String(moving));
    });
  }

  it('with the motion switch clicked, stops both views and keeps the choice', () => {
    const host = fakeHost();
    mountPlan(host.el, oneServer());

    host.click('data-anim');

    assert.deepEqual(host.svgs.map((s) => s.classes.has('anim')), [false, false]);
    assert.equal(host.saved.value, 'off');
  });

  it('with a new plan, keeps the switches and drops a flow the new plan does not have', () => {
    const host = fakeHost();
    const handle = mountPlan(host.el, oneServer(), { on: { cost: false } });
    host.click('data-pick', 'B');
    const next = oneServer();
    next.flows.pop();

    handle.update(next);

    assert.equal(handle.on.cost, false);
    assert.equal('data-only' in host.svgs[0].attrs, false);
  });

  it('with dispose called, no longer reacts', () => {
    const host = fakeHost();
    const handle = mountPlan(host.el, oneServer());

    handle.dispose();
    host.click('data-detail-switch', 'cost');

    assert.equal(handle.on.cost, true);
    assert.equal(host.media.listeners.length, 0);
  });
});
