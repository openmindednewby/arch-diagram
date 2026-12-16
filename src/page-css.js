import { fitScale, hitRect, mount, startScale } from './mount.js';
import { groupKeysOf } from './theme.js';

/** Returns the diagram rules only (nodes, regions, arrows, badges, animation), scoped to the prefixed svg id. */
export const diagramRulesCss = (p = '') => `#${p}map{display:block}
#${p}map .region rect{fill:var(--region);stroke:var(--line);stroke-width:1.5}
#${p}map .region.later rect{stroke-dasharray:6 5;stroke:var(--node-line)}
#${p}map .region text{font:600 11px/1 var(--mono);letter-spacing:.04em;fill:var(--muted);text-transform:uppercase}
#${p}map .node rect{fill:var(--raised);stroke:var(--node-line);stroke-width:1.2}
#${p}map .node.later rect{stroke-dasharray:5 4}
#${p}map .node{transition:opacity .2s}
#${p}map .nt{font:600 13px/1 var(--sans);fill:var(--ink)}
#${p}map .ns{font:400 11.5px/1 var(--sans);fill:var(--muted)}
#${p}map .fp{fill:none;stroke-width:2;stroke-linejoin:round}
#${p}map .pulse{fill:none;stroke:var(--raised);stroke-width:1;opacity:0}
#${p}map [data-f]{transition:opacity .2s}
#${p}map .badge text{font:700 9.5px/1 var(--mono);fill:var(--badge-ink);text-anchor:middle}
#${p}map.anim .fp.dashed,#${p}map.anim .pulse{animation:${p}run var(--D) linear infinite}
#${p}map.anim .pulse{opacity:.9}
#${p}map .nb rect{fill:var(--accent);stroke:none}
#${p}map .nb text{font:700 9.5px/1 var(--mono);fill:var(--badge-ink);text-anchor:middle}
#${p}map .node rect.hit{fill:transparent;stroke:none;pointer-events:all}
#${p}map .node[data-href]{cursor:pointer;outline:none}
#${p}map .node[data-href]:focus-visible>rect:first-child{stroke:var(--focus);stroke-width:3}
@keyframes ${p}run{to{stroke-dashoffset:var(--L)}}`;

const GROUP_RULES = {
  'region-line': (p) => `\n#${p}map .region rect{stroke:var(--region-line,var(--line))}\n#${p}map .region.later rect{stroke:var(--region-line,var(--node-line))}`,
  'region-ink': (p) => `\n#${p}map .region text{fill:var(--region-ink,var(--muted))}`,
};

/** Returns the group border and text rules a resolved theme asks for, or an empty string. */
export const groupCss = (theme, p = '') => groupKeysOf(theme).map((key) => GROUP_RULES[key](p)).join('');

/** Returns the zoom group, pan hint and frame rules for a tools selector and a frame selector. */
export const toolsCss = (t, f) => `${t}{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin:0 0 12px}
${t} .zoom{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}
${t} .zoom button{min-width:48px;min-height:44px;border:0;background:var(--raised);color:var(--ink);font:600 15px/1 var(--sans);cursor:pointer}
${t} .zoom button+button{border-left:1px solid var(--line)}
${t} .hint{font-size:13px;color:var(--muted)}
${t} button:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
${f}{border:1px solid var(--line);border-radius:10px;background:var(--surface);overflow:auto;-webkit-overflow-scrolling:touch;max-height:calc(100vh - 40px);cursor:grab;touch-action:pan-x pan-y}
${f}.dragging{cursor:grabbing}`;

/** Returns the page CSS with the diagram selectors scoped to the prefixed svg id. */
export const pageCss = (p = '') => `*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 var(--sans);font-variant-numeric:tabular-nums}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.wrap{max-width:1288px;margin:0 auto;padding:24px 16px 48px}
.kicker{font:600 12px/1.2 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:0 0 8px}
h1{font-size:clamp(24px,4.5vw,34px);line-height:1.1;letter-spacing:-.015em;margin:0 0 8px}
.lede{max-width:72ch;color:var(--muted);margin:0 0 16px}
.controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}
.chip{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:1px solid var(--line);border-radius:22px;background:var(--raised);color:var(--ink);font:500 14px/1 var(--sans);cursor:pointer}
.chip b{font:700 12px/1 var(--mono);color:var(--muted)}
.chip[aria-pressed="true"]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink);background:var(--accent-soft)}
.chip:hover{border-color:var(--node-line)}
.switch{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 14px 0 8px;border:1px solid var(--line);border-radius:22px;background:var(--raised);color:var(--ink);font:600 14px/1 var(--sans);cursor:pointer}
.switch .track{width:36px;height:20px;border-radius:10px;background:var(--line);position:relative;transition:background .2s}
.switch .track::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--raised);box-shadow:0 1px 2px rgba(0,0,0,.3);transition:transform .2s}
.switch[aria-checked="true"] .track{background:var(--accent)}
.switch[aria-checked="true"] .track::after{transform:translateX(16px)}
${toolsCss('.tools', '.frame')}
${diagramRulesCss(p)}`;

export const cardsCss = `.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin-top:20px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px 16px}
.card[hidden]{display:none}
.card h3{display:flex;align-items:center;gap:8px;font-size:16px;margin:0 0 8px}
.key{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:11px;color:var(--badge-ink);font:700 12px/1 var(--mono)}
.card ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:14px}
.card li{display:grid;grid-template-columns:34px 1fr;gap:6px}
.sn{font:700 12px/1.6 var(--mono);color:var(--muted)}
.foot{margin-top:20px;font-size:13px;color:var(--muted);max-width:80ch}`;

/** Returns the page script: flow isolation, animation switch with stored choice, zoom and drag-pan and link nodes. */
export function pageScript(storageKey, p = '') {
  const key = JSON.stringify(storageKey).slice(1, -1).replace(/'/g, "\\'").replace(/</g, '\\u003c');
  return `(function () {
${hitRect.toString()}
${startScale.toString()}
${fitScale.toString()}
${mount.toString()}
  var map = document.getElementById('${p}map'), maps = [map, document.getElementById('${p}phmap')].filter(Boolean);
  var picks = document.querySelectorAll('[data-pick]'), cards = document.querySelectorAll('[data-card]');
  function show(id) {
    maps.forEach(function (m) { if (id === 'all') m.removeAttribute('data-only'); else m.setAttribute('data-only', id); });
    picks.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pick') === id)); });
    cards.forEach(function (c) { c.hidden = id !== 'all' && c.getAttribute('data-card') !== id; });
  }
  picks.forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-pick');
      show(id !== 'all' && map.getAttribute('data-only') === id ? 'all' : id);
    });
  });
  var sw = document.getElementById('${p}anim');
  function store(v) { try { localStorage.setItem('${key}', v); } catch (e) {} }
  function stored() { try { return localStorage.getItem('${key}'); } catch (e) { return null; } }
  function setAnim(on) { sw.setAttribute('aria-checked', String(on)); maps.forEach(function (m) { m.classList.toggle('anim', on); }); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saved = stored();
  setAnim(saved ? saved === 'on' : !reduce);
  sw.addEventListener('click', function () { var on = sw.getAttribute('aria-checked') !== 'true'; setAnim(on); store(on ? 'on' : 'off'); });
  mount(document, { idPrefix: '${p}' });
  if (maps.length > 1) mount(document, { idPrefix: '${p}ph' });
})();`;
}
