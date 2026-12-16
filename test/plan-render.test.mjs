import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { embedHtml, render, toHtml, toSvg } from '../src/index.js';
import { renderPlan } from '../src/plan.js';
import { planPage } from '../src/node.js';
import { oneServer, twoRegions } from './plan-fixture.mjs';

const linesOf = (svg) => [...svg.matchAll(/data-detail="(\w+)">([^<]*)</g)].map((m) => `${m[1]}:${m[2]}`);
const count = (text, part) => text.split(part).length - 1;

describe('renderPlan', () => {
  for (const kind of ['place', 'copies', 'size', 'cost', 'people']) {
    it(`with ${kind} off, removes only the ${kind} lines in both views`, () => {
      const plan = twoRegions();
      const all = renderPlan(plan);

      const out = renderPlan(plan, { on: { [kind]: false } });

      for (const view of ['wide', 'phone']) {
        assert.deepEqual(linesOf(out.svg[view]), linesOf(all.svg[view]).filter((l) => !l.startsWith(`${kind}:`)));
        assert.ok(linesOf(all.svg[view]).some((l) => l.startsWith(`${kind}:`)));
      }
    });
  }

  it('with the counting switch off, hides the number of copies mark', () => {
    const plan = twoRegions();

    const [on, off] = [true, false].map((copies) => renderPlan(plan, { on: { copies } }).svg.wide);

    assert.equal(count(on, 'class="nc"'), 2);
    assert.equal(count(off, 'class="nc"'), 0);
  });

  it('with two prefixes, shares no element id', () => {
    const [a, b] = ['a-', 'b-'].map((idPrefix) => [...renderPlan(oneServer(), { idPrefix }).html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));

    assert.ok(a.length > 0);
    assert.equal(new Set([...a, ...b]).size, a.length + b.length);
  });

  it('with totals and a note, writes them escaped under the diagram', () => {
    const plan = { ...oneServer(), totals: [{ label: 'A & B', value: '<3' }], note: '1 < 2' };

    const { html } = renderPlan(plan);

    assert.match(html, /<dt>A &amp; B<\/dt><dd>&lt;3<\/dd>/);
    assert.ok(html.indexOf('1 &lt; 2') > html.lastIndexOf('</svg>'));
  });

  it('with a request step that runs backwards, lists it in the stats', () => {
    const plan = oneServer();
    plan.flows[0].steps.push(['db', 'users', 'Answers']);

    const { stats } = renderPlan(plan);

    assert.deepEqual(stats.wide.backward, ['A3']);
    assert.deepEqual(stats.phone.backward, ['A3']);
  });

  it('with any plan, prints the wide view in light colours, standing still, without the switches', () => {
    const { css } = renderPlan(oneServer(), { idPrefix: 'p-' });

    const print = css.slice(css.lastIndexOf('@media print'));

    assert.match(print, /\[data-view="wide"\]\{display:block/);
    assert.match(print, /\[data-view="phone"\]\{display:none/);
    assert.match(print, /animation:none/);
    assert.match(print, /--bg:#f4f2ec/);
    assert.match(print, /\.ad-details[^{]*\{display:none/);
  });
});

describe('planPage', () => {
  it('with a plan, is one file: no outside address and every module it imports is inside', () => {
    const html = planPage(twoRegions());

    const imports = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
    const wanted = Object.values(imports).flatMap((url) => [...Buffer.from(url.split(',')[1], 'base64').toString().matchAll(/from '([^']+)'/g)].map((m) => m[1]));

    assert.deepEqual(wanted.filter((name) => !(name in imports)), []);
    assert.doesNotMatch(html, /(src|href)="/);
  });

  it('with a plan, keeps the printed drawing short enough for one landscape page', () => {
    const html = planPage(twoRegions());

    const print = html.slice(html.indexOf('@media print'), html.indexOf('</style>'));

    assert.match(print, /\.ad-view>svg\{max-height:142mm\}/);
  });

  it('with text that closes a script, keeps it inside the data', () => {
    const html = planPage({ ...oneServer(), note: '</script><b>' });

    assert.doesNotMatch(html, /<\/script><b>/);
  });
});

describe('callers of 0.5.0', () => {
  const expected = JSON.parse(readFileSync(new URL('./baseline-0-5.json', import.meta.url), 'utf8'));

  for (const [name, hash] of Object.entries(expected)) {
    it(`with ${name}.json, get the same bytes apart from the version`, () => {
      const model = JSON.parse(readFileSync(new URL(`../examples/${name}.json`, import.meta.url), 'utf8'));
      const embed = embedHtml(model);

      const text = toHtml(model).html + embed.html + embed.css + embed.legend + embed.cards + toSvg(model).svg + JSON.stringify(render(model));

      const sameVersion = text.replace(/(data-arch-diagram=\\?"|@dloizides\/arch-diagram )\d+\.\d+\.\d+/g, '$10.5.0');
      assert.equal(createHash('sha256').update(sameVersion).digest('hex'), hash);
    });
  }
});
