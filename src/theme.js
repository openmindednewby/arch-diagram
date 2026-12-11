export const defaultTheme = {
  light: {
    bg: '#f4f2ec', surface: '#fffdf8', raised: '#ffffff', ink: '#1b211f', muted: '#56605b', line: '#d9d5c9',
    region: '#f7f5ef', 'node-line': '#9aa39e', accent: '#3b5b7a', 'accent-soft': '#e3e9ef', focus: '#3b5b7a', 'badge-ink': '#ffffff',
  },
  dark: {
    bg: '#121614', surface: '#181d1b', raised: '#1e2422', ink: '#e5e9e6', muted: '#9ba69f', line: '#2f3734',
    region: '#161b19', 'node-line': '#56615c', accent: '#8fb3d6', 'accent-soft': '#22303d', focus: '#8fb3d6', 'badge-ink': '#121614',
  },
  flowsLight: ['#2f63a8', '#a85a0c', '#b8323a', '#22797a', '#357a27', '#806500', '#7d4f93', '#b0446f', '#7a5536', '#4f5b63'],
  flowsDark: ['#7fb0f0', '#f0a356', '#f08080', '#5cc8c8', '#86cc74', '#e0c050', '#c79be0', '#f08ab5', '#cfa27c', '#aab6be'],
  mono: '"JetBrains Mono","Cascadia Mono",Consolas,ui-monospace,monospace',
  sans: '"Source Sans 3","Segoe UI",system-ui,-apple-system,sans-serif',
};

/** Merges a partial theme over the default, keeping the default key order. */
export function resolveTheme(partial = {}) {
  return {
    ...defaultTheme,
    ...partial,
    light: { ...defaultTheme.light, ...partial.light },
    dark: { ...defaultTheme.dark, ...partial.dark },
  };
}

const tokens = (map) => Object.entries(map).map(([k, v]) => `--${k}:${v};`).join('');
const flowVars = (ids, palette) => ids.map((id, i) => `--f${id}:${palette[i % palette.length]}`).join(';');

/** Returns the custom-property block for light, dark and forced themes, on :root or on one scope selector. */
export function themeCss(theme, flowIds, scope = ':root') {
  const dark = `${tokens(theme.dark)}\n${flowVars(flowIds, theme.flowsDark)}`;
  const root = scope === ':root';
  return [
    `${scope}{${tokens(theme.light)}\n${flowVars(flowIds, theme.flowsLight)};\n--mono:${theme.mono};--sans:${theme.sans}}`,
    `@media (prefers-color-scheme:dark){${root ? ':root:not([data-theme="light"])' : `:root:not([data-theme="light"]) ${scope}`}{${dark}}}`,
    `${root ? ':root[data-theme="dark"]' : `[data-theme="dark"] ${scope}`}{${dark}}`,
  ].join('\n');
}
