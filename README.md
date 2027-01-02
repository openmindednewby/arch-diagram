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
        // a fourth value { same: true }: happens at the same time as the step before it and shows the same number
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

## Plans: ordered layout with detail switches (0.6.0)

Use a plan to show a whole system in the order things happen. You give the parts; the package does the
layout, the switches, the phone order, the motion and the print rules.

```js
import { mountPlan } from '@dloizides/arch-diagram';

const view = mountPlan(document.getElementById('system'), {
  title: 'Small shop',
  details: [                                   // one switch each, in the order the lines appear
    { id: 'place', label: 'Provider and place' },
    { id: 'copies', label: 'Copies', count: true }, // count: this switch also shows the "x4" mark
    { id: 'cost', label: 'Cost a month' },
  ],
  regions: [
    { id: 'people', label: 'People' },
    { id: 'north', label: 'Region north, inside the country', short: 'Region north' }, // short: used on a phone
  ],
  parts: [                                     // order = left to right, row = top to bottom
    { id: 'users', region: 'people', row: 0, order: 0, t: 'Users', shape: 'actor' },
    { id: 'app', region: 'north', row: 0, order: 1, t: 'App server', count: 4,
      details: { place: 'Provider A, north', copies: '4 copies', cost: 'EUR 400.00 a month' } }, // text or a list of text
  ],
  flows: [{ id: 'A', name: 'User request', steps: [['users', 'app', 'Opens the site']] }], // the first flow is the main one
  totals: [{ label: 'Hosting, all boxes', value: 'EUR 400.00 a month' }],
  note: 'Running it is not in this total.',
}, { idPrefix: 'shop-', onChange: (on) => console.log(on) });

view.set({ cost: false });  // same as clicking the switch
view.update(nextPlan);      // keeps the switches
view.dispose();
```

| Export | Returns |
| --- | --- |
| `mountPlan(el, plan, { idPrefix, on, labels, storageKey, flowIsolation, onChange })` | Browser: draws the plan and wires it; `{ on, set, update, dispose }` |
| `renderPlan(plan, { idPrefix, on, labels, flowIsolation })` | `{ html, css, svg: { wide, phone }, stats: { wide, phone } }`; pure. Without `mountPlan` the buttons stay hidden |
| `drawPlan(plan, { view, on, idPrefix })` | one drawing: `{ svg, legend, width, height, stats }`; `view` is `'wide'` or `'phone'` |
| `planModel(plan, { view, on })` | the placed model, as `render` takes it |
| `validatePlan(plan)` | array of error strings, empty when the plan can be drawn |
| `planPage(plan, options)`, `writePlanHtml(plan, path, options)` (`/node` only) | one self-contained page with live switches, A4 landscape in print |

`on` is `{ [detail id]: boolean }`; a switch you do not name is on.

Placing parts:

- Two parts cannot share a row and an order. Empty rows and orders close up.
- A region is one frame round its parts. `validatePlan` names two regions whose frames would overlap.
- On a phone, the row of the first flow runs down the left. Parts in rows above it sit on the right, beside the
  part they connect to. Rows below follow in pairs. When regions would overlap, every part goes in one column.
- `inside: 'app'` on a part draws it inside the box of the part `app`: for a timer, a loop or a private field that only
  `app` can reach. It needs no `row`, `order` or `region`, and only `app` may have arrows to it. One level deep.
- `stats.backward` lists steps of the first flow that do not run forward (right, or down on a phone).

The phone drawing shows when the host element is too narrow for readable text, not when the window is. The total
figures are printed as you give them; the package does not add them up. A host page that prints a plan on portrait
paper gets small text: give that page `@page { size: A4 landscape }`.

`npm run story` writes the two example plans to `story/` as pages.

## Messages beside a diagram

```js
import { createPayload, SIGNALR_TYPES } from '@dloizides/arch-diagram';

const payload = createPayload({
  meanings: { invocationId: 'number of the stream', target: 'the method' },   // one text per field
  codes: { type: SIGNALR_TYPES, side: [[1, 'B', 'buy'], [2, 'S', 'sell']] },  // [code, name, meaning]
});
payload.html({ type: 4, invocationId: '2', target: 'OpenQuarter' });          // JSON, comments, lists of values
payload.css;                                                                  // once per page
payload.mount(document);                                                      // once: hover shows the values of a code, a click keeps them
payload.problems(message);                                                    // [] when every field is explained
```

Keep a comment to a few words. `'number of the stream || The browser picks it.'` shows the second part behind an info mark;
`problems` refuses more than 50 characters on the line (`longest`). A list in `codes` can be a function `(value, owner) => list` when one field name means different things. `html` and
`lines` take `{ special: { field: text }, reason(field, parent), decimals: [fields] }` for texts of one message.
Colours follow `--box`, `--soft` and `--accent` of the page. Give two sets on one page different `prefix` values.

## Several streams on one connection

`drawDuct(path, ['public', 'private'], { prefix })` turns a drawn arrow into one pipe with one line for each stream.
Colour the lines with `.<prefix>duct-lane[data-lane=public]`; the pipe is `.<prefix>duct-pipe` and `.<prefix>duct-wall`.
