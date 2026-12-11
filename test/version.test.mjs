import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../src/render.js';
import { toHtml } from '../src/page.js';
import { autoModel } from './fixture.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

describe('render', () => {
  it('with any model, puts the package version on the root svg as data-arch-diagram', () => {
    const model = autoModel();

    const { svg } = render(model);

    assert.ok(svg.split('\n')[0].endsWith(` data-arch-diagram="${pkg.version}">`));
  });
});

describe('toHtml', () => {
  it('with any model, emits the generator meta with the package name and version inside head', () => {
    const model = autoModel();

    const { html } = toHtml(model);

    const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
    assert.ok(head.includes(`<meta name="generator" content="${pkg.name} ${pkg.version}">`));
  });
});
