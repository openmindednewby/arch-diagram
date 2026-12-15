import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseArgs, run } from '../src/cli.js';
import { toHtml } from '../src/page.js';

const here = dirname(fileURLToPath(import.meta.url));
const regulated = readFileSync(join(here, 'fixture-regulated.json'), 'utf8');
const memoryIo = (files) => {
  const written = {};
  return { written, readFile: (p) => files[p], writeFile: (p, text) => { written[p] = text; }, log: () => {} };
};

describe('parseArgs', () => {
  it('with build, a model, --out and --theme, returns each field', () => {
    const argv = ['build', 'm.json', '--out', 'page.html', '--theme', 'mooncube'];

    const args = parseArgs(argv);

    assert.deepEqual(args, { command: 'build', model: 'm.json', out: 'page.html', theme: 'mooncube' });
  });

  it('with no --out, defaults the page next to the model', () => {
    const argv = ['build', 'docs/m.json'];

    const args = parseArgs(argv);

    assert.equal(args.out, 'docs/m.html');
  });

  it('with an unknown command, throws the usage line', () => {
    const argv = ['draw', 'm.json'];

    const act = () => parseArgs(argv);

    assert.throws(act, /usage: arch-diagram build/);
  });
});

describe('run', () => {
  it('with a json model and an .html out, writes the same page toHtml builds', async () => {
    const io = memoryIo({ 'm.json': regulated });

    await run(['build', 'm.json', '--out', 'p.html'], io);

    assert.equal(io.written['p.html'], toHtml(JSON.parse(regulated)).html);
  });

  it('with a json model, the page carries regions, numbered flows, legend chips and the animation switch', async () => {
    const io = memoryIo({ 'm.json': regulated });

    await run(['build', 'm.json', '--out', 'p.html'], io);

    const html = io.written['p.html'];
    assert.match(html, /data-region="/);
    assert.match(html, /class="badge"/);
    assert.match(html, /data-pick="/);
    assert.match(html, /data-testid="anim-switch"/);
  });

  it('with an .svg out, writes one standalone svg carrying its own style', async () => {
    const io = memoryIo({ 'm.json': regulated });

    await run(['build', 'm.json', '--out', 'd.svg'], io);

    const svg = io.written['d.svg'];
    assert.match(svg, /^<svg [^>]*id="map"/);
    assert.match(svg, /<style>[\s\S]*--f[A-Z0-9]/);
  });

  it('with an invalid model, rejects with the model errors', async () => {
    const model = JSON.parse(regulated);
    model.flows[0].steps.push([model.nodes[0].id, model.nodes[0].id, 'loop']);
    const io = memoryIo({ 'm.json': JSON.stringify(model) });

    const act = run(['build', 'm.json', '--out', 'p.html'], io);

    await assert.rejects(act, /Invalid diagram model/);
  });

  it('with --theme naming a preset, takes the colours from the loaded design tokens', async () => {
    const tokens = { primary: '#0a0b0c', light: { background: '#010203', text: '#040506' }, dark: { background: '#070809', text: '#0d0e0f' }, typography: { fontFamily: 'Tokenface' } };
    const io = { ...memoryIo({ 'm.json': regulated }), loadPresets: async () => ({ acme: tokens }) };

    await run(['build', 'm.json', '--out', 'p.html', '--theme', 'acme'], io);

    assert.match(io.written['p.html'], /--bg:#010203;/);
    assert.match(io.written['p.html'], /--sans:Tokenface/);
  });

  it('with --theme naming no known preset, rejects listing the known ones', async () => {
    const io = { ...memoryIo({ 'm.json': regulated }), loadPresets: async () => ({ acme: {} }) };

    const act = run(['build', 'm.json', '--theme', 'nope'], io);

    await assert.rejects(act, /unknown theme "nope".*acme/);
  });
});
