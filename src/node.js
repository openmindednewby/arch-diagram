import { writeFileSync } from 'node:fs';
import { toHtml } from './page.js';

export * from './index.js';

/** Writes the self-contained HTML page for a model to a file and returns the render stats. */
export function writeHtml(model, outPath, options = {}) {
  const { html, stats } = toHtml(model, options);
  writeFileSync(outPath, html);
  return { out: outPath, ...stats };
}
