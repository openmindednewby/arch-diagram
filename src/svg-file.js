import { render } from './render.js';
import { embedCss } from './embed.js';

/** Returns one standalone svg with its scoped style inside, plus the render stats. */
export function toSvg(model, options = {}) {
  const out = render(model, options);
  const svg = out.svg.replace(/^(<svg [^>]*>)/, `$1\n<style>${embedCss(model, options)}</style>`);
  return { svg, stats: out.stats };
}
