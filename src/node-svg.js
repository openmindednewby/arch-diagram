import { esc } from './esc.js';

const BADGE_H = 14;
const BADGE_GAP = 6;
const LINE = 15;

/** Returns the width of a node number badge: a step badge for up to two digits, wider above. */
export const nodeBadgeWidth = (badge) => Math.max(24, String(badge).length * 7 + 10);

function badgeSvg(n) {
  const w = nodeBadgeWidth(n.badge), x = n.x + 8, y = n.y + 8;
  return `<g class="nb"><rect x="${x}" y="${y}" width="${w}" height="${BADGE_H}" rx="7"/><text x="${x + w / 2}" y="${y + 10.5}">${esc(n.badge)}</text></g>`;
}

const linkAttrs = (n) => {
  if (!n.href) return '';
  const label = n.ariaLabel ?? [n.badge, n.t].filter((v) => v !== undefined).join(' ');
  return ` data-href="${esc(n.href)}" tabindex="0" role="link" aria-label="${esc(label)}"`;
};

const hitSvg = (n) => (n.href ? `<rect class="hit" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" data-box="${n.x} ${n.y} ${n.w} ${n.h}"/>` : '');

/** Returns one node group: box, optional number badge, title, subtitles, count and, for a link node, its hit area. */
export function nodeSvg(n, flowsIn) {
  const hasBadge = n.badge !== undefined;
  const tx = n.x + 10 + (hasBadge ? nodeBadgeWidth(n.badge) + BADGE_GAP - 2 : 0);
  const titles = n.titleLines ?? [n.t], top = n.y + 37 + (titles.length - 1) * LINE;
  const title = titles.map((t, i) => `<text class="nt" x="${i ? n.x + 10 : tx}" y="${n.y + 21 + i * LINE}">${esc(t)}</text>`).join('');
  const lines = n.s.map((s, i) => `<text class="ns" x="${n.x + 10}" y="${top + i * LINE}"${n.detailKeys ? ` data-detail="${n.detailKeys[i]}"` : ''}>${esc(s)}</text>`).join('');
  const count = n.count ? `<text class="nc" x="${n.x + n.w - 8}" y="${n.y + 21}">×${esc(n.count)}</text>` : '';
  const badge = hasBadge ? badgeSvg(n) : '';
  return `<g class="node${n.later ? ' later' : ''}" data-node="${n.id}" data-kind="${esc(n.kind ?? 'node')}" data-in="${[...flowsIn].join(' ')}"${n.inside ? ` data-inside="${esc(n.inside)}"` : ''}${linkAttrs(n)}><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.shape === 'actor' ? 16 : 6}"/>${badge}${title}${lines}${count}${hitSvg(n)}</g>`;
}
