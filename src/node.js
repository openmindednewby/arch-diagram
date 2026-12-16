import { readFileSync, writeFileSync } from 'node:fs';
import { toHtml } from './page.js';
import { run } from './cli.js';
import { buildPlanPage } from './plan-page.js';

export * from './index.js';
export { parseArgs } from './cli.js';

/** Writes the self-contained HTML page for a model to a file and returns the render stats. */
export function writeHtml(model, outPath, options = {}) {
  const { html, stats } = toHtml(model, options);
  writeFileSync(outPath, html);
  return { out: outPath, ...stats };
}

const moduleIo = {
  read: (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8'),
  encode: (text) => Buffer.from(text).toString('base64'),
};

/** Builds one self-contained page for a plan with live switches; it loads nothing and prints on A4 landscape. */
export const planPage = (plan, options = {}) => buildPlanPage(plan, options, moduleIo);

/** Writes the self-contained page for a plan to a file. */
export const writePlanHtml = (plan, outPath, options = {}) => writeFileSync(outPath, planPage(plan, options));

/** File-system io for the command line: reads models and token files, writes the output, loads design-tokens presets. */
export const nodeIo = {
  readFile: (p) => readFileSync(p, 'utf8'),
  writeFile: (p, text) => writeFileSync(p, text),
  loadPresets: async () => (await import('@dloizides/design-tokens')).PRESETS,
  log: (line) => console.log(line),
};

/** Runs the arch-diagram command line with file-system io. */
export const runCli = (argv) => run(argv, nodeIo);
