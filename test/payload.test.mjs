import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPayload, SIGNALR_TYPES } from '../src/index.js';
import { listPlace } from '../src/payload-mount.js';

const MEANINGS = { type: 'which kind', invocationId: 'number of the stream', target: 'the method', items: 'the list', state: 'how it stands' };
const payload = createPayload({ meanings: MEANINGS, codes: { type: SIGNALR_TYPES, state: (value, owner) => (owner.id ? [[0, 'OPEN', 'waits']] : [[0, 'NEW', 'just made']]) } });

test('a field has its comment on its own line', () => {
  assert.match(payload.html({ target: 'OpenQuarter' }), /<b>"target"<\/b>: &quot;OpenQuarter&quot;<\/code><i>\/\/ the method<\/i>/);
});

test('a code says what it means, and lists every value with the current one marked', () => {
  const html = payload.html({ type: 4 });
  assert.match(html, /\/\/ StreamInvocation: open a stream<\/i>.*All 9 values<\/span>/);
  assert.equal(html.match(/<li/g).length, 9);
  assert.deepEqual(html.match(/aria-current="true"><b>\d/g), ['aria-current="true"><b>4']);
});

test('the list floats: closed at first, opened by a mark that a keyboard can reach', () => {
  assert.match(payload.html({ type: 4 }), /<\/code><span class="ad-pl-says ad-pl-codes"><i>.*role="button" tabindex="0" aria-expanded="false".*<div class="ad-pl-choices" popover="manual"/);
});

test('a text for one message wins over the general meaning', () => {
  assert.match(payload.html({ type: 4 }, { special: { type: 'the browser asks' } }), /\/\/ the browser asks</);
  assert.match(payload.html({ target: 'x' }, { reason: () => 'because of this' }), /ad-pl-because"><code>.*\/\/ because of this</);
});

test('the same field can have another list in another object', () => {
  assert.match(payload.html({ id: 1, state: 0 }), /OPEN: waits/);
  assert.match(payload.html({ state: 0 }), /NEW: just made/);
});

test('problems names a field without a comment and a value outside its list', () => {
  assert.deepEqual(payload.problems({ type: 42, items: [{ secret: 1 }] }), ['"type": 42 is not in its list of values', 'no comment for "secret"']);
  assert.deepEqual(payload.problems({ type: 2, items: [{ invocationId: '1' }], target: null }), []);
});

test('markup in keys, values, comments and lists is escaped', () => {
  const bad = '<img src=x onerror=alert(1)>', own = createPayload({ meanings: { a: bad }, codes: { c: [[bad, bad, bad]] } });
  assert.doesNotMatch(own.html({ a: bad, c: bad, [bad]: 1 }), /<img/);
  assert.throws(() => createPayload({ prefix: 'x"><' }), /prefix/);
});

test('a field named like a built-in has no list and no comment by accident', () => {
  assert.deepEqual(payload.problems({ constructor: 1 }), ['no comment for "constructor"']);
  assert.equal(payload.valuesOf('toString', 1), null);
});

test('empty values, lists and nesting keep the JSON readable', () => {
  const text = payload.lines({ type: null, items: [1, 2], nested: { target: '' }, rows: [{ target: 'a' }] }).replace(/<\/code>.*?<\/div>/g, '</code></div>').replace(/<\/div>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"');
  assert.deepEqual(JSON.parse(text), { type: null, items: [1, 2], nested: { target: '' }, rows: [{ target: 'a' }] });
});

test('a list stands under its mark, above it when there is no room, and never outside the window', () => {
  const view = { width: 1000, height: 800 }, list = { width: 400, height: 200 };
  assert.deepEqual(listPlace({ top: 100, bottom: 120, right: 900 }, list, view), { left: 500, top: 126 });
  assert.deepEqual(listPlace({ top: 700, bottom: 720, right: 900 }, list, view), { left: 500, top: 494 });
  assert.deepEqual(listPlace({ top: 10, bottom: 30, right: 200 }, { width: 344, height: 620 }, { width: 360, height: 640 }), { left: 8, top: 12 });
});

test('a comment is short on the line, and says the rest behind its mark', () => {
  const own = createPayload({ meanings: { id: 'number of the stream || the browser picks it' } }), html = own.html({ id: 1 });
  assert.match(html, /<i>\/\/ number of the stream<\/i><span class="ad-pl-info"/);
  assert.match(html, /popover="manual"[^>]*><p>the browser picks it<\/p><\/div>/);
  assert.deepEqual(own.problems({ id: 1 }), []);
});

test('problems refuses a comment that is too long for its line', () => {
  const long = 'x'.repeat(51), own = (text) => createPayload({ meanings: { id: text } }).problems({ id: 1 });
  assert.deepEqual(own(long), ['the comment for "id" has 51 characters, at most 50: say the rest after ||']);
  assert.deepEqual(own(`short || ${long}`), []);
});
