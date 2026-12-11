import { idPrefixOf, diagramCss, flowIsolationOf } from './render.js';
import { resolveTheme, themeCss } from './theme.js';
import { diagramRulesCss } from './page-css.js';

/** Returns CSS for one diagram inside a host page: theme variables, rules and flow isolation, all scoped to the prefixed svg id. */
export function embedCss(model, options = {}) {
  const p = idPrefixOf(options);
  const ids = model.flows.map((f) => f.id);
  return [themeCss(resolveTheme(model.theme), ids, `#${p}map`), diagramRulesCss(p), diagramCss(model.flows, model.nodes, p, flowIsolationOf(options))].join('\n');
}
