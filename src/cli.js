import { toHtml } from './page.js';
import { toSvg } from './svg-file.js';
import { themeFromTokens } from './theme.js';

const USAGE = 'usage: arch-diagram build <model.json|model.yaml> [--out page.html|diagram.svg] [--theme <preset name|tokens.json>]';
const FLAGS = new Set(['--out', '--theme']);

/** Returns { command, model, out, theme? } from the command line; throws the usage line when it does not parse. */
export function parseArgs(argv) {
  const [command, model, ...rest] = argv;
  if (command !== 'build' || !model) throw new Error(USAGE);
  const args = { command, model, out: `${model.replace(/\.(json|ya?ml)$/i, '')}.html` };
  for (let i = 0; i < rest.length; i += 2) {
    if (!FLAGS.has(rest[i]) || rest[i + 1] === undefined) throw new Error(USAGE);
    args[rest[i].slice(2)] = rest[i + 1];
  }
  return args;
}

async function parseModel(path, text) {
  if (!/\.ya?ml$/i.test(path)) return JSON.parse(text);
  return (await import('yaml')).parse(text);
}

async function tokensFor(theme, io) {
  if (theme.endsWith('.json')) return JSON.parse(io.readFile(theme));
  const presets = (await io.loadPresets()) ?? {};
  if (!presets[theme]) throw new Error(`unknown theme "${theme}"; known: ${Object.keys(presets).join(', ')}`);
  return presets[theme];
}

async function themed(model, theme, io) {
  if (!theme) return model;
  const t = themeFromTokens(await tokensFor(theme, io));
  const own = model.theme ?? {};
  return { ...model, theme: { ...own, ...t, light: { ...own.light, ...t.light }, dark: { ...own.dark, ...t.dark } } };
}

/** Builds the page or svg a command line asks for and writes it through io (readFile, writeFile, loadPresets, log); resolves to { out, ...stats }, rejects on a bad model or a routing failure. */
export async function run(argv, io) {
  const args = parseArgs(argv);
  const model = await themed(await parseModel(args.model, io.readFile(args.model)), args.theme, io);
  const built = args.out.endsWith('.svg') ? toSvg(model) : toHtml(model);
  if (built.stats.failures.length) throw new Error(`routing failed for steps: ${built.stats.failures.join(', ')}`);
  io.writeFile(args.out, built.svg ?? built.html);
  const result = { out: args.out, ...built.stats };
  io.log?.(JSON.stringify(result));
  return result;
}
