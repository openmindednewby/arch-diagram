import { readFileSync, writeFileSync } from 'node:fs';
import { toHtml } from './page.js';
import { run } from './cli.js';

export * from './index.js';
export { parseArgs } from './cli.js';

/** Writes the self-contained HTML page for a model to a file and returns the render stats. */
export function writeHtml(model, outPath, options = {}) {
  const { html, stats } = toHtml(model, options);
  writeFileSync(outPath, html);
  return { out: outPath, ...stats };
}

/** File-system io for the command line: reads models and token files, writes the output, loads design-tokens presets. */
export const nodeIo = {
  readFile: (p) => readFileSync(p, 'utf8'),
  writeFile: (p, text) => writeFileSync(p, text),
  loadPresets: async () => (await import('@dloizides/design-tokens')).PRESETS,
  log: (line) => console.log(line),
};

/** Runs the arch-diagram command line with file-system io. */
export const runCli = (argv) => run(argv, nodeIo);
