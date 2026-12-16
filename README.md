# @dloizides/arch-diagram

One animated master architecture diagram from a plain model: regions (where things run), nodes (what runs),
and numbered flows (how a request moves, step by step). Arrows are routed orthogonally on an 8 px grid around
every node and region label; each flow has its own colour, dash style and numbered step badges. The page has
legend chips that isolate one flow, an arrow-animation switch (off under reduced motion, choice stored),
zoom and drag-pan, light and dark themes. Same model in, byte-identical output out.

Plain ES modules, no dependencies, no build step. Works in Node 18+ and the browser.

## Use

```js
import { render, toHtml, validateModel } from '@dloizides/arch-diagram';
import { writeHtml } from '@dloizides/arch-diagram/node';

const { svg, legend, cards, css, stats } = render(model);
const { html } = toHtml(model);
writeHtml(model, 'docs/architecture-master.html');
```

| Export | Returns |
| --- | --- |
| `render(model, { labels, idPrefix, flowIsolation })` | `{ svg, legend, cards, css, width, height, stats: { arrows, failures, badgeConflicts, crossings } }`; pure, browser-safe |
| `embedCss(model, { idPrefix, flowIsolation })` | CSS for one diagram inside a host page, every rule and variable scoped to `#<idPrefix>map` |
| `embedHtml(model, { idPrefix, flowIsolation, labels })` | `{ html, css, legend, cards, width, height, stats }`: pan hint, zoom out / Fit / in buttons and the framed svg for a host page; CSS scoped to `#<idPrefix>tools` / `#<idPrefix>frame` / `#<idPrefix>map` |
| `mount(root, { idPrefix, onActivate, minHit })` | Browser: wires zoom, drag-pan, link nodes (click or Enter calls `onActivate({ id, href, event })`, default goes to `href`) and keeps link hit areas at least `minHit` (44) screen px at any zoom and at the rounded svg size; starts at `startScale` and refits when the frame width changes (ResizeObserver) or on `refit()`; returns `{ zoom, refit, dispose }` |
| `hitRect(box, scale, min)` | The box grown around its centre to at least `min` screen px per side at `scale` |
| `startScale(frameWidth, diagramWidth)` | 0.7 below a 720 px frame (the frame pans), else the fit scale capped at 1.25 |
| `findCrossings(routed)` | pairs of arrows with no shared end node whose paths cross |
| `toHtml(model, { labels, idPrefix, flowIsolation })` | `{ html, stats }`: one self-contained page, inline CSS + JS |
| `writeHtml(model, path)` (`/node` only) | writes the page; returns `{ out, ...stats }` |
| `validateModel(model)` | array of error strings, empty when valid; `render` throws on any |
| `layoutModel(model)` | the model with x, y, w, h filled in and `width`/`height` |

`flowIsolation` (default `'dim'`) sets what happens to the other flows when one is picked: `'dim'` fades them, `'hide'` removes them (`display:none`); anything else throws.

`idPrefix` (default `''`) is put in front of every element id and `#id` selector the output uses (svg, title,
arrow markers, page controls), so two or more diagrams on one page share no id. It must start with a letter.

`stats.crossings` lists arrow pairs that still cross (`A2 x F1`); arrows sharing an end node may cross and are not counted. Hooks: `data-region`, `data-node`, `data-kind`, `data-flow`, `data-edge`, `data-from`, `data-to`. In a browser, import the package (or `@dloizides/arch-diagram/browser`) as an ES module; no bundling needed.

`stats.failures` lists steps the router could not place (e.g. `B2`); treat a non-empty list as a build failure.

## Model

```js
const model = {
  width: 1240,                // optional; canvas width in px. Auto: right-most box + 16
  height: 944,                // optional; canvas height in px. Auto: lowest box + 16
  routing: { seed: 237 },     // optional; positive integer. Fixed shuffle of the routing order; omit for shortest-step-first
  regions: [
    {
      id: 'core',             // unique across regions and nodes; letters, digits, _ and -
      label: 'Core services', // shown top-left, upper case
      column: 1,              // auto layout: column index, left to right (default: list position)
      order: 0,               // auto layout: position in the column, top to bottom (default: list position)
      cols: 2,                // auto layout: node columns inside the region (default 1)
      later: true,            // optional; dashed border = not built yet
      // fixed layout instead: x, y, w, h (all four)
    },
  ],
  nodes: [
    {
      id: 'api',
      region: 'core',         // auto layout: the region it sits in
      order: 1,               // auto layout: position in the region, row by row (default: list position)
      t: 'API',               // title line
      s: ['stateless'],       // optional; subtitle lines, one per entry; auto height grows with them
      count: 3,               // optional; integer above 1, drawn as "x3" top-right (replicas, pods)
      shape: 'actor',         // optional; 'actor' = round corners for people and outside systems
      later: true,            // optional; dashed border = not built yet
      w: 144,                 // optional; width in px (default 144)
      // fixed layout instead: x, y, w, h; a fixed node ignores region for placement
    },
  ],
  flows: [
    {
      id: 'A',                // one character keeps vertical badges readable; used in CSS selectors
      name: 'Sign in',        // legend chip and step card title
      dash: '8 5',            // optional; SVG dash array; empty = solid line with a moving pulse
      steps: [
        ['user', 'web', 'Opens the app'], // [from id, to id, what happens]; ids are nodes or regions
      ],
    },
  ],
  page: {                     // toHtml only; every field optional
    title: '...',             // <title>
    kicker: '...',            // small line above the heading
    heading: '...',           // h1 (default: title)
    lede: '...',              // paragraph under the heading
    foot: '...',              // note under the step cards
    svgTitle: '...',          // accessible name of the diagram
    storageKey: 'app-anim',   // localStorage key for the animation switch
    lang: 'en',
  },
  theme: {                    // optional; merged over defaultTheme
    light: { accent: '#3b5b7a' },           // any of bg, surface, raised, ink, muted, line, region, node-line, accent, accent-soft, focus, badge-ink
                                            // group boxes: region (fill), region-line (border, default line), region-ink (label, default muted)
    dark: { accent: '#8fb3d6' },
    flowsLight: ['#2f63a8'],  // flow colours by flow index, repeated when shorter than the flow list
    flowsDark: ['#7fb0f0'],
  },
  labels: { allFlows: 'All flows' }, // optional; UI text overrides, see defaultLabels
};
```

Fixed and auto layout mix: fixed regions and nodes stay where they are, auto regions are placed to their right.
A node in auto layout must name a region without fixed coordinates.

## Test

`npm test` (`node --test`).

## Node options (0.3.0)

- `badge`: integer 0-999, drawn as a number badge like a step badge, title moved right of it.
- `href`: makes the node a link: `tabindex="0"`, `role="link"`, `aria-label` (`ariaLabel`, else badge + title), visible focus ring, a hit area of at least 44 x 44 screen px; the svg takes `role="group"` so the links stay in the accessibility tree.
