import { esc } from './esc.js';
import { mountMarks } from './payload-mount.js';

/** The message types of the JSON protocol of SignalR, from its public specification. */
export const SIGNALR_TYPES = [
  [1, 'Invocation', 'call a method once'], [2, 'StreamItem', 'one message of an open stream'], [3, 'Completion', 'the call or the stream is finished'],
  [4, 'StreamInvocation', 'open a stream'], [5, 'CancelInvocation', 'the caller closes a stream'], [6, 'Ping', 'still alive, no content'],
  [7, 'Close', 'the connection ends'], [8, 'Ack', 'received until here; only with reconnect'], [9, 'Sequence', 'go on from this number, after a reconnect'],
];

const INDENT = '&nbsp;&nbsp;';
const isObject = (value) => value !== null && typeof value === 'object';
const isEmpty = (value) => value === null || value === '';
const isCurrent = ([code, name], value) => !isEmpty(value) && (`${value}` === `${code}` || value === name);
const own = (map, key) => (map && Object.hasOwn(map, key) ? map[key] : undefined);

/**
 * Draws messages as JSON, one field per line, its comment beside it. A field that holds a code also lists
 * all its values: an info mark at the end of the line shows them in a card above the text (see `mount`).
 * `meanings`: { field: text }. `codes`: { field: [[code, name, meaning], ...] } or a function (value, owner) => that list.
 */
export function createPayload({ meanings = {}, codes = {}, prefix = 'ad-pl-' } = {}) {
  if (!/^[a-z][\w-]*$/i.test(prefix)) throw new Error('payload: prefix must start with a letter and hold only letters, digits, _ and -');

  /** The values a field can have, with the current one marked; null when the field holds no code. */
  function valuesOf(field, value, owner = {}) {
    if (isObject(value)) return null;
    const entry = own(codes, field), list = typeof entry === 'function' ? entry(value, owner) : entry;
    if (!list?.length) return null;
    const rows = list.map(([code, name, meaning = '']) => ({ code, name, meaning, isNow: isCurrent([code, name], value) }));
    return { rows, isKnown: isEmpty(value) || rows.some((row) => row.isNow) };
  }

  /** What to say about a field: the text given for this message, else the meaning of its code, else the meaning of the field. */
  function comment(field, value, owner = {}, special = {}) {
    const given = own(special, field);
    if (given) return given;
    const now = valuesOf(field, value, owner)?.rows.find((row) => row.isNow);
    const text = now ? [now.code === null || `${value}` === now.name ? '' : now.name, now.meaning].filter(Boolean).join(': ') : '';
    return text || own(meanings, field) || '';
  }

  /** The right side of a line: the comment, and for a code the info mark with the list of its values. */
  function note(text, field, value, owner) {
    const found = field ? valuesOf(field, value, owner) : null, html = text ? `<i>// ${esc(text)}</i>` : '';
    if (!found) return html;
    const rows = found.rows.map((row) => `<li${row.isNow ? ` class="${prefix}current" aria-current="true"` : ''}><b>${esc(row.code ?? '')}</b><b>${esc(row.name)}</b><span>${esc(row.meaning)}</span></li>`);
    const label = `All ${rows.length} values`;
    return `<span class="${prefix}codes">${html}<span class="${prefix}info" role="button" tabindex="0" aria-expanded="false" aria-label="${label} of ${esc(field)}"><b aria-hidden="true">i</b>${label}</span><ul class="${prefix}choices" popover="manual" aria-label="${label} of ${esc(field)}">${rows.join('')}</ul></span>`;
  }

  /** One line; `code` is HTML, so escape what goes in it. */
  const line = (code, right = '', look = '') => `<div class="${prefix}l${look}"><code>${code}</code>${right}</div>`;

  /** The lines of a value. `reason(field, parent)` returns the text that explains this one message; `decimals` names fields shown as 5.0. */
  function lines(value, { special, reason, decimals = [] } = {}) {
    const walk = (item, depth, field, parent, comma, owner) => {
      const label = field ? `<b>"${esc(field)}"</b>: ` : '', why = field ? reason?.(field, parent) : '';
      const look = why ? ` ${prefix}because` : isEmpty(item) ? ` ${prefix}empty` : '', text = why || (field ? comment(field, item, owner, special) : '');
      const isList = Array.isArray(item), pad = INDENT.repeat(depth);
      if (!isObject(item) || (isList && !item.some(isObject))) {
        const shown = Number.isInteger(item) && decimals.includes(field) ? item.toFixed(1) : JSON.stringify(item) ?? 'null';
        return line(`${pad}${label}${esc(shown)}${comma}`, note(text, field, item, owner), look);
      }
      const entries = Object.entries(item);
      return line(`${pad}${label}${isList ? '[' : '{'}`, note(text), look)
        + entries.map(([key, child], i) => walk(child, depth + 1, isList ? '' : key, isList ? parent : field, i < entries.length - 1 ? ',' : '', isList ? {} : item)).join('')
        + line(`${pad}${isList ? ']' : '}'}${comma}`);
    };
    return walk(value, 0, '', '', '', {});
  }

  /** What a reader cannot understand: fields without a comment, and codes that are not in their list. Empty when all is explained. */
  function problems(value, { special } = {}) {
    const found = new Set();
    const walk = (item) => {
      if (Array.isArray(item)) { item.forEach(walk); return; }
      if (!isObject(item)) return;
      for (const [field, child] of Object.entries(item)) {
        if (!comment(field, child, item, special)) found.add(`no comment for "${field}"`);
        if (valuesOf(field, child, item)?.isKnown === false) found.add(`"${field}": ${JSON.stringify(child)} is not in its list of values`);
        walk(child);
      }
    };
    walk(value);
    return [...found];
  }

  return { lines, line, note, comment, valuesOf, problems, mount: (root) => mountMarks(root, prefix), html: (value, options) => `<div class="${prefix}json">${lines(value, options)}</div>`, css: payloadCss(prefix) };
}

/** Styles of a payload. Colours come from variables of the host page, each with a fallback. */
function payloadCss(p) {
  return `.${p}json{--pl-box:var(--box,#f3f5f4);--pl-soft:var(--soft,#5c6962);--pl-accent:var(--accent,#14614a);background:var(--pl-box);border-radius:4px;padding:8px 12px;font:13.5px/1.5 Consolas,monospace}
.${p}l{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:14px;padding:1px 0}.${p}l code{background:none;padding:0;font:inherit;overflow-wrap:anywhere}.${p}l b{font-weight:600}
.${p}l i{font:14px/1.45 system-ui,sans-serif;color:var(--pl-soft)}.${p}because i{color:var(--pl-accent);font-weight:600}.${p}empty code{color:var(--pl-soft)}
.${p}codes{min-width:0;display:flex;justify-content:space-between;align-items:baseline;gap:10px;font:14px/1.45 system-ui,sans-serif}
.${p}info{flex:none;color:var(--pl-accent);font-weight:600;cursor:pointer;border-radius:3px;white-space:nowrap}.${p}info b{display:inline-grid;place-items:center;width:15px;height:15px;margin-right:5px;border:1.5px solid currentColor;border-radius:50%;font:700 10px/1 Georgia,serif}
.${p}info:hover b,.${p}info[aria-expanded=true] b{background:var(--pl-accent);border-color:var(--pl-accent);color:#fff}.${p}info:focus-visible{outline:2px solid var(--pl-accent);outline-offset:2px}
.${p}choices{position:fixed;inset:auto;box-sizing:border-box;width:min(460px,calc(100vw - 16px));max-height:min(440px,calc(100vh - 16px));overflow:auto;margin:0;padding:6px;list-style:none;border:1px solid var(--pl-accent);border-radius:6px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.2);font:14px/1.4 system-ui,sans-serif}
.${p}choices li{display:grid;grid-template-columns:26px minmax(0,10.5em) minmax(0,1fr);gap:8px;margin:0;padding:3px 8px;border-radius:3px;color:var(--soft,#5c6962)}.${p}choices li b{overflow-wrap:anywhere;font-weight:600}.${p}choices li.${p}current{background:var(--accent,#14614a);color:#fff}
@media(prefers-reduced-motion:no-preference){.${p}choices:popover-open{animation:${p}in .12s ease-out}@keyframes ${p}in{from{opacity:0;transform:translateY(-3px)}}}
@media(max-width:700px){.${p}l{grid-template-columns:minmax(0,1fr);gap:0;padding:3px 0}.${p}l>i,.${p}codes{padding-left:16px}}`;
}
