import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const file = new URL('../src/version.js', import.meta.url);
writeFileSync(file, readFileSync(file, 'utf8').replace(/version = '[^']+'/, `version = '${pkg.version}'`));
