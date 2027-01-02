# Changelog

## 0.12.0

- `drawDuct(path, lanes)`: several streams on one connection are one pipe with one line inside for each stream. `isPipe: false` draws only the lines. `laneD(points, offset)` gives the path of one line.

## 0.11.0

- `createPayload`: a comment can be `'short text || the longer explanation'`. The line shows the short text; an info mark "More" shows the rest in the same card as the values of a code. `note` takes another comment sign as its last argument, for SQL.
- `problems` refuses a comment of more than 50 characters on the line (`longest` changes the limit).

## 0.10.0

- `createPayload`: the values of a code no longer open inside the JSON. An info mark shows them in a card over the text on hover or focus; a click keeps the card. Call `payload.mount(root)` once in the browser; without it the marks do nothing.

## 0.9.0

- `createPayload`: draws a message as JSON with a comment beside every field. A field that holds a code lists all its values, on the right, with the current one marked. `problems(value)` names fields without a comment and codes outside their list, for the check of a page.
- `SIGNALR_TYPES`: the nine message types of SignalR.

## 0.8.0

- A step can share the number of the step before it: `['stream', 'serverB', 'The same event', { same: true }]`. Use it when two things happen at the same time. Each arrow keeps its own `data-edge`. `stepNumber(flow, index)` gives the number for a step list of your own.

## 0.7.2

- The count and the number badge of an `inner` part are checked like those of a node.

## 0.7.1

- A model given to `render` with `inner` parts is checked: the holder must be a node of the model and the place must be numbers. Before, markup in these values reached the drawing. Plans were not affected.

## 0.7.0

- Plans: a part can be drawn inside another one with `inside: '<part id>'`, for a timer, a loop or a private field of a class. The holder grows round its parts, and the arrows between them stay inside it. Such a part needs no `row`, `order` or `region`.
- `validatePlan` refuses an arrow from anywhere but the holder to a part inside it, an unknown holder, and a holder that is itself inside another part.
- On a phone, a plan with such parts is drawn in one column.
- Drawn boxes carry `data-inside`. Output for plans and models without `inside` is the same as 0.6.2.

## 0.6.1

- Plans draw much faster. A plan of 18 parts in two regions with 10 flows took 7 s to over 10 s per switch mix; a switch now redraws it in under 0.2 s.
- Plan drawings have a limit on search steps: once it is spent, no further routing order, retry or reroute starts, so a large plan can no longer hang the page. Every arrow is still drawn.
- Output for existing models is the same as 0.6.0. A large plan that reaches the limit may take other routes than in 0.6.0.

## 0.6.0

- Plans: an ordered system diagram from parts, each with a `row` and an `order`. `renderPlan`, `mountPlan`, `drawPlan`, `planModel`, `validatePlan`, and `planPage` / `writePlanHtml` in `/node`.
  - Wide, parts run left to right by `order`. On a phone the same order runs top to bottom, worked out by the package.
  - One switch per kind of detail, plus Simple and Show all. Any mix works; text always wraps inside its box.
  - Flow chips, a motion switch that starts off under reduced motion, a totals line and a note.
  - Print: the wide drawing in light colours, standing still, with the lines the reader left on.
- Examples `plan-one-server.json` and `plan-two-regions.json`; `npm run story` writes both as pages.
- Output for existing models is the same as 0.5.0.

## 0.5.0

- Theme keys `region-line` (group border) and `region-ink` (group label), per `light` / `dark`, beside the existing `region` (group fill). Unset, groups keep `line` and `muted` and the output is the same as 0.4.2; set in one mode only, the other mode keeps its default.

## 0.4.2

- `mount` hides the diagram's flow chips (`[data-arch-legend="<idPrefix>"][data-pick]`) while its host element is hidden, e.g. a view switch showing another view, and restores them when the host shows again. The standalone page (host = document) is unchanged.

## 0.3.3

- Phones (viewport below 720 px) start at scale 1, not 0.7, so diagram text keeps its full size (measured 8-9 px at 0.7 on a 360 phone); the frame pans.
- `fitScale(frameWidth, diagramWidth, viewportWidth)`: Fit never goes below scale 1 on a phone (Fit shrank text to 3-4 px at 360); zoom out still gives the overview. Desktop Fit is unchanged.

## 0.3.2

- `mount` picks the 0.7 pan start from the viewport width (`window.innerWidth` below 720 px, i.e. phones), not the frame width: a 621 px frame on a 1280 desktop now fits instead of opening cut off. `startScale(frameWidth, diagramWidth, viewportWidth)`; without the third argument it keys on the frame width as in 0.3.1.

## 0.3.1

- Legend chips and step-card keys carry their own flow colour (`var(--fA,<light hex>)`) and `embedHtml` scopes the theme to `[data-arch-legend="<idPrefix>"]`, so they draw outside the diagram frame.
- `mount` refits when the frame width changes (ResizeObserver) and returns `refit()`; `dispose` disconnects the observer.
- Frames below 720 px start at 0.7 scale and pan (`startScale`); before, only when the fit scale fell under 0.6.
- Link hit areas are sized at the rounded svg width and height, so they stay at least `minHit` screen px (measured 43.9 at 1280 before).

## 0.3.0

- `embedHtml(model, options)`: embed mode gets the same pan hint ("Drag or scroll inside the frame to pan.") and zoom out / Fit / in buttons as `toHtml` pages, CSS scoped to the prefix; `mount(root, { idPrefix, onActivate })` wires them (the page script inlines the same `mount`).
- Node `badge` (integer 0-999): a number badge drawn like the step badges.
- Node `href` (+ optional `ariaLabel`): `tabindex="0"`, `role="link"`, `aria-label`, Enter or click activates (`onActivate` or go to `href`), visible focus ring; the svg is `role="group"` when a node links.
- Link nodes keep a hit area of at least 44 x 44 screen px at any zoom (`hitRect`, `minHit`).
- Models without `badge` / `href` render the same svg as 0.2.1.

## 0.2.1

- Two unrelated arrows running along the same line now count as a crossing in `findCrossings` and `stats.crossings`; the strict search no longer lets an arrow share a grid cell lengthwise with an unrelated arrow (stacked nodes whose port stubs met drew a hidden crossing).
- `flowIsolation` option on `render`, `toHtml` and `embedCss`: `'dim'` (default, as before) or `'hide'` (`display:none` on the other flows when one is picked).

## 0.2.0

- Browser ESM entry: `src/version.js` no longer imports package.json, so the package (or `/browser`) loads unbundled in a browser; `npm version` rewrites the version constant.
- Data hooks: `data-region` on regions, `data-node` + `data-kind` (from `node.kind`, default `node`) on nodes, `data-flow` on arrow groups and badges, `data-edge` (e.g. `A1`) + `data-from` + `data-to` on each arrow path. Apps that added these by string replace must drop that step.
- `embedCss(model, { idPrefix })`: theme variables, diagram rules and flow isolation scoped to the prefixed svg id; nothing on `:root`, `body` or `*`. Keyframes are named `<prefix>run`. `themeCss(theme, ids, scope)` takes an optional scope selector.
- `xmlns` on the root `<svg>`, so the svg string saves as a standalone file.
- Router avoids crossings: an arrow first searches for a path that crosses no arrow it shares no end node with, then falls back to a priced crossing; crossing or badge-blocked arrows are rerouted and the order retried (deterministic). Port stubs count as occupied. `stats.crossings` lists the pairs left (e.g. `A2 x F1`); `findCrossings` and `crossingLabels` are exported.
- Faster routing: typed-array A* buffers and rasterised obstacles.

## 0.1.0

- First version: model validation, automatic region layout, grid router, step badges, `render`, `toHtml`, `writeHtml`.
- `idPrefix` option on `render` and `toHtml`: two or more diagrams on one page share no element id.
