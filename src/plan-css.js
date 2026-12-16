const READABLE = 0.86;
const WIDE_MAX = 1.1;
const PHONE_MAX = 1.28;

const printCss = (s, light) => `@media print{
${light}
${s}{container-type:normal;print-color-adjust:exact;-webkit-print-color-adjust:exact}
${s} [data-view="wide"]{display:block;break-inside:avoid}
${s} [data-view="phone"]{display:none}
${s} .ad-details,${s} .ad-flows [data-anim],${s} .ad-flows [data-pick="all"]{display:none}
${s} .ad-flows{display:flex;gap:2px 16px;margin:0 0 8px}
${s} .ad-flows [data-pick]:not([data-pick="all"]){display:inline-flex;width:auto;min-height:0;padding:0;border:0;box-shadow:none;background:none}
${s} svg .fp,${s} svg .pulse{animation:none!important}
${s} svg .pulse{opacity:0!important}
${s} .ad-totals,${s} .ad-note{break-inside:avoid}
${s} .ad-totals{grid-template-columns:repeat(3,auto);margin-top:12px}
}`;

const barCss = (s) => `${s} .ad-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}
${s} .ad-flows{margin-bottom:20px}
${s} .chip,${s} .switch{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:0;padding:0 12px;border:1px solid var(--line);border-radius:22px;background:var(--raised);color:var(--ink);font:500 14px/1.2 var(--sans);text-align:left;cursor:pointer}
${s} .chip svg{flex:none}
${s} .chip b{font:700 12px/1 var(--mono);color:var(--muted)}
${s} .chip[aria-pressed="true"]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
${s} .chip:hover,${s} .switch:hover{border-color:var(--ink)}
${s} button:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
${s} .ck{fill:none;stroke:var(--muted);stroke-width:1.5}
${s} .ck path{stroke:var(--raised);stroke-width:2.2;visibility:hidden}
${s} .chip[aria-pressed="true"] .ck rect{fill:var(--ink);stroke:var(--ink)}
${s} .chip[aria-pressed="true"] .ck path{visibility:visible}
${s} .track{flex:none;width:36px;height:20px;border-radius:10px;background:var(--muted);position:relative}
${s} .track::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--raised)}
${s} .switch[aria-checked="true"] .track{background:var(--accent)}
${s} .switch[aria-checked="true"] .track::after{transform:translateX(16px)}
${s}:not([data-live]) .ad-details,${s}:not([data-live]) .ad-flows button{display:none}`;

/** Returns the plan component rules for one scope: bars, view switch by container width, totals, reduced motion and print. */
export function planCss(s, { wideWidth, phoneWidth, light }) {
  return `${s}{container-type:inline-size;color:var(--ink);font:16px/1.5 var(--sans);font-variant-numeric:tabular-nums}
${barCss(s)}
${s} .ad-view{margin:0 auto}
${s} .ad-view>svg{width:100%;height:auto}
${s} [data-view="wide"]{max-width:${Math.round(wideWidth * WIDE_MAX)}px}
${s} [data-view="phone"]{display:none;max-width:${Math.round(phoneWidth * PHONE_MAX)}px}
${s} .ad-totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,auto));justify-content:space-between;gap:8px 28px;margin:20px 0 0;padding-top:10px;border-top:2px solid var(--ink)}
${s} .ad-totals dt{color:var(--muted);font-size:14.5px;line-height:1.3}
${s} .ad-totals dd{margin:0;font-weight:600;font-size:20px;line-height:1.3}
${s} .ad-note{margin:8px 0 0;color:var(--muted);font-size:14.5px}
@container (max-width:${Math.ceil(wideWidth * READABLE)}px){
${s} [data-view="wide"]{display:none}
${s} [data-view="phone"]{display:block}
}
@container (max-width:640px){
${s} .ad-bar{display:grid;grid-template-columns:1fr 1fr}
${s} .ad-totals{grid-template-columns:1fr}
}
@media (prefers-reduced-motion:reduce){
${s}:not([data-live]) svg .fp,${s}:not([data-live]) svg .pulse{animation:none!important}
}
${printCss(s, light)}`;
}
