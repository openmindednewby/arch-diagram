import { VIEWS, drawPlan, renderPlan } from './plan.js';
import { switchesOf } from './plan-validate.js';

const STORAGE_KEY = 'arch-diagram-anim';
const ALL = 'all';

function storageOf(win, key) {
  return {
    get() { try { return win.localStorage.getItem(key); } catch { return null; } },
    set(v) { try { win.localStorage.setItem(key, v); } catch { return; } },
  };
}

const press = (button, on) => button.setAttribute('aria-pressed', String(on));

function paint(el, state) {
  const all = (selector) => [...el.querySelectorAll(selector)], lit = Object.values(state.on);
  all('.ad-view > svg').forEach((svg) => {
    svg.classList.toggle('anim', state.moving);
    if (state.only === ALL) svg.removeAttribute('data-only');
    else svg.setAttribute('data-only', state.only);
  });
  all('[data-detail-switch]').forEach((b) => press(b, state.on[b.getAttribute('data-detail-switch')]));
  all('[data-set]').forEach((b) => press(b, lit.every((v) => v === (b.getAttribute('data-set') === ALL))));
  all('[data-pick]').forEach((b) => press(b, b.getAttribute('data-pick') === state.only));
  all('[data-anim]').forEach((b) => b.setAttribute('aria-checked', String(state.moving)));
}

/** Draws a plan into a host element, wires its switches and returns { on, set, update, dispose }. */
export function mountPlan(el, plan, options = {}) {
  const win = el.ownerDocument.defaultView, store = storageOf(win, options.storageKey ?? STORAGE_KEY);
  const still = win.matchMedia('(prefers-reduced-motion: reduce)'), mayMove = () => !still.matches && store.get() !== 'off';
  const state = { plan, on: switchesOf(plan, options.on), only: ALL, moving: mayMove() };
  const repaint = (change) => { Object.assign(state, change); paint(el, state); };

  function draw() {
    const { html, css } = renderPlan(state.plan, { ...options, on: state.on });
    el.innerHTML = `<style>${css}</style>\n${html}`;
    el.querySelector('.ad-plan').setAttribute('data-live', '');
    paint(el, state);
  }

  function set(next) {
    state.on = switchesOf(state.plan, { ...state.on, ...next });
    for (const view of VIEWS) el.querySelector(`[data-view="${view}"]`).innerHTML = drawPlan(state.plan, { ...options, view, on: state.on }).svg;
    paint(el, state);
    options.onChange?.({ ...state.on });
  }

  function onClick(e) {
    const button = e.target.closest('button'), read = (name) => button?.getAttribute(name);
    const kind = read('data-detail-switch'), group = read('data-set'), pick = read('data-pick');
    if (kind) set({ [kind]: !state.on[kind] });
    else if (group) set(Object.fromEntries(Object.keys(state.on).map((id) => [id, group === ALL])));
    else if (pick) repaint({ only: pick === state.only ? ALL : pick });
    else if (button?.hasAttribute('data-anim')) { store.set(state.moving ? 'off' : 'on'); repaint({ moving: !state.moving }); }
  }

  const onMotionChange = () => repaint({ moving: mayMove() });
  draw();
  el.addEventListener('click', onClick);
  still.addEventListener('change', onMotionChange);
  return {
    get on() { return { ...state.on }; },
    set,
    update(next) {
      Object.assign(state, { plan: next, on: switchesOf(next, state.on), only: next.flows.some((f) => f.id === state.only) ? state.only : ALL });
      draw();
    },
    dispose() { el.removeEventListener('click', onClick); still.removeEventListener('change', onMotionChange); },
  };
}
