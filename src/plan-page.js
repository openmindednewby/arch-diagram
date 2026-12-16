import { esc } from './esc.js';
import { renderPlan } from './plan.js';
import { resolveTheme, themeCss } from './theme.js';
import { generator } from './version.js';

const ENTRY = 'plan-mount.js';
const IMPORT = /from '\.\/([\w-]+\.js)'/g;

function modulesFrom(entry, read, seen = new Map()) {
  if (seen.has(entry)) return seen;
  const text = read(entry);
  seen.set(entry, text.replace(IMPORT, "from 'ad/$1'"));
  for (const [, name] of text.matchAll(IMPORT)) modulesFrom(name, read, seen);
  return seen;
}

const inScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/** Builds one self-contained page for a plan; io reads a package module by name and encodes text as base64. */
export function buildPlanPage(plan, options, io) {
  const { html, css } = renderPlan(plan, options), title = plan.title ?? 'Plan';
  const imports = Object.fromEntries([...modulesFrom(ENTRY, io.read)].map(([name, text]) => [`ad/${name}`, `data:text/javascript;base64,${io.encode(text)}`]));
  return `<!doctype html>
<html lang="${esc(plan.lang ?? 'en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="${esc(generator)}">
<title>${esc(title)}</title>
<style>
${themeCss(resolveTheme(plan.theme), [])}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 var(--sans)}
main{max-width:1192px;margin:0 auto;padding:24px 16px 48px}
h1{font-size:clamp(22px,3vw,30px);line-height:1.15;margin:0 0 20px}
@page{size:A4 landscape;margin:10mm}
@media print{body{background:none;color:#000}main{max-width:none;padding:0}h1{font-size:18px;margin:0 0 8px}.ad-view>svg{max-height:142mm}}
</style>
<script type="importmap">${inScript({ imports })}</script>
</head>
<body>
<main>
<h1>${esc(title)}</h1>
<div id="plan-host"><style>${css}</style>
${html}</div>
</main>
<script type="module">
import { mountPlan } from 'ad/${ENTRY}';
mountPlan(document.getElementById('plan-host'), ${inScript(plan)}, ${inScript(options)});
</script>
</body>
</html>
`;
}
