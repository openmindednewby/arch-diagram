import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPayload, SIGNALR_TYPES } from '../src/index.js';

const MEANINGS = { type: 'which kind', invocationId: 'number of the stream', target: 'the method', items: 'the list', state: 'how it stands' };
const payload = createPayload({ meanings: MEANINGS, codes: { type: SIGNALR_TYPES, state: (value, owner) => (owner.id ? [[0, 'OPEN', 'waits']] : [[0, 'NEW', 'just made']]) } });

test('a field has its comment on its own line', () => {
  assert.match(payload.html({ target: 'OpenQuarter' }), /<b>"target"<\/b>: &quot;OpenQuarter&quot;<\/code><i>\/\/ the method<\/i>/);
});

test('a code says what it means, and lists every value with the current one marked', () => {
  const html = payload.html({ type: 4 });
  assert.match(html, /\/\/ StreamInvocation: open a stream<\/i><span>All 9 values<\/span>/);
  assert.equal(html.match(/<li/g).length, 9);
  assert.deepEqual(html.match(/aria-current="true"><b>\d/g), ['aria-current="true"><b>4']);
});

test('the list stands inside the right side of the line, after the code', () => {
  assert.match(payload.html({ type: 4 }), /<\/code><details class="ad-pl-codes"><summary><i>/);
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
  const text = payload.lines({ type: null, items: [1, 2], nested: { target: '' }, rows: [{ target: 'a' }] }).replace(/<(i|details)\b.*?<\/\1>/g, '').replace(/<\/div>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"');
  assert.deepEqual(JSON.parse(text), { type: null, items: [1, 2], nested: { target: '' }, rows: [{ target: 'a' }] });
});
