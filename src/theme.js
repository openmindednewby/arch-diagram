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

const GROUP_KEYS = ['region-line', 'region-ink'];

/** Returns the optional group keys that either mode sets. */
export const groupKeysOf = (theme) => GROUP_KEYS.filter((key) => key in theme.light || key in theme.dark);

/** Merges a partial theme over the default, keeping the default key order; a group key set in one mode only is reset in the other. */
export function resolveTheme(partial = {}) {
  const reset = Object.fromEntries(groupKeysOf({ light: { ...partial.light }, dark: { ...partial.dark } }).map((key) => [key, 'initial']));
  return {
    ...defaultTheme,
    ...partial,
    light: { ...defaultTheme.light, ...reset, ...partial.light },
    dark: { ...defaultTheme.dark, ...reset, ...partial.dark },
  };
}

const UNSAFE_CSS = /[<>&{};\\]|<\/style/i;

/** Returns a theme or token value unchanged; throws when it could break out of a css declaration or a style element. */
export function safeCssValue(key, value) {
  if (typeof value !== 'string' || UNSAFE_CSS.test(value)) throw new Error(`unsafe theme value for ${key}: ${JSON.stringify(String(value))}`);
  return value;
}

const tokens = (map) => Object.entries(map).map(([k, v]) => `--${k}:${safeCssValue(k, v)};`).join('');
const flowVars = (ids, palette, key) => ids.map((id, i) => `--f${id}:${safeCssValue(key, palette[i % palette.length])}`).join(';');

/** Returns the custom-property block for light, dark and forced themes, on :root or on one scope selector. */
export function themeCss(theme, flowIds, scope = ':root') {
  const dark = `${tokens(theme.dark)}\n${flowVars(flowIds, theme.flowsDark, 'flowsDark')}`;
  const root = scope === ':root';
  return [
    `${scope}{${tokens(theme.light)}\n${flowVars(flowIds, theme.flowsLight, 'flowsLight')};\n--mono:${safeCssValue('mono', theme.mono)};--sans:${safeCssValue('sans', theme.sans)}}`,
    `@media (prefers-color-scheme:dark){${root ? ':root:not([data-theme="light"])' : `:root:not([data-theme="light"]) ${scope}`}{${dark}}}`,
    `${root ? ':root[data-theme="dark"]' : `[data-theme="dark"] ${scope}`}{${dark}}`,
  ].join('\n');
}

/** Returns the light custom properties for one scope, strong enough to win over a dark page. */
export function lightCss(theme, flowIds, scope) {
  const selectors = [':root', ':root:not([data-theme="light"])', ':root[data-theme="dark"]', '[data-theme="dark"]'].map((s) => `${s} ${scope}`);
  return `${selectors.join(',')}{${tokens(theme.light)}${flowVars(flowIds, theme.flowsLight, 'flowsLight')}}`;
}

const TOKEN_KEYS = {
  bg: 'background', surface: 'surface', raised: 'surfaceElevated', ink: 'text', muted: 'textSecondary', line: 'divider',
  region: 'surfaceMuted', 'node-line': 'border', 'accent-soft': 'surfaceMuted', focus: 'focusRing', 'badge-ink': 'onBrandFill',
};

const modeFrom = (mode = {}, primary) => {
  const picked = Object.entries(TOKEN_KEYS).filter(([, k]) => mode[k] !== undefined).map(([key, k]) => [key, mode[k]]);
  const accent = mode.brandFill ?? primary;
  return Object.fromEntries(accent === undefined ? picked : [...picked, ['accent', accent]]);
};

/** Maps a design-tokens preset (light, dark, primary, typography) onto a partial diagram theme; missing tokens keep the default. */
export function themeFromTokens(tokens) {
  const font = tokens.typography?.fontFamily;
  const theme = { light: modeFrom(tokens.light, tokens.primary), dark: modeFrom(tokens.dark, tokens.primary) };
  return font ? { ...theme, sans: font } : theme;
}
