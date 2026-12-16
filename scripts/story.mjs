import { mkdirSync, readFileSync } from 'node:fs';
import { writePlanHtml } from '../src/node.js';

const OUT = new URL('../story/', import.meta.url);
const STORIES = ['plan-one-server', 'plan-two-regions'];

mkdirSync(OUT, { recursive: true });
for (const name of STORIES) {
  const plan = JSON.parse(readFileSync(new URL(`../examples/${name}.json`, import.meta.url), 'utf8'));
  writePlanHtml(plan, new URL(`${name}.html`, OUT));
}
console.log(`stories: ${STORIES.map((name) => `story/${name}.html`).join(', ')}`);
