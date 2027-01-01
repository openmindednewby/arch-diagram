const GRID = 8;
const SIDE = 8;
const LANE = 16;
const TOP_GAP = 40;
const GAP = 16;
const BOTTOM = 8;
const SPREAD = 32;
const FIRST_X = 24;
const STEP_Y = 12;
const BADGE = { flat: { w: 24, h: 14 }, tall: { w: 14, h: 24, vert: true } };

const snap = (v) => Math.ceil(v / GRID) * GRID;
const stepsOf = (flows) => flows.flatMap((flow) => flow.steps.map((step, idx) => ({ flow, idx, step })));
const links = ({ step: [a, b] }, one, two) => (a === one && b === two) || (a === two && b === one);

/** True for a part that is drawn inside the box of another part. */
export const isInner = (part) => part.inside !== undefined;

/** Returns the parts with a box of their own, without the parts drawn inside another one. */
export const outerParts = (parts) => parts.filter((p) => !isInner(p));

/** Tells whether a step runs between a part and the part that holds it. */
export const isInnerStep = ([a, b], byId) => byId.get(a)?.inside === b || byId.get(b)?.inside === a;

/** Returns how much wider than its inner boxes a holder is: a margin, and one lane for each arrow that passes the first inner box. */
export function extraWidth(holder, parts, flows) {
  const later = parts.filter((p) => p.inside === holder.id).slice(1);
  if (!parts.some((p) => p.inside === holder.id)) return 0;
  const lanes = stepsOf(flows).filter((s) => later.some((p) => links(s, holder.id, p.id))).length;
  return 2 * SIDE + (lanes ? SIDE + LANE * lanes : 0);
}

/** Returns the height of a holder: its own text, then its inner boxes under each other. */
export const holderHeight = (own, heights) => snap(own + TOP_GAP + heights.reduce((sum, h) => sum + h, 0) + GAP * (heights.length - 1) + BOTTOM);

/** Returns the inner boxes of a placed holder with their places. */
export function placeInner(holder, width, heights) {
  let y = holder.y + holder.own + TOP_GAP;
  return holder.holds.map((n, i) => {
    const box = { ...n, x: holder.x + SIDE, y, w: width, h: heights[i] };
    y += heights[i] + GAP;
    return box;
  });
}

const badgeAt = (size, x, y) => ({ ...size, x: x - size.w / 2, y: y - size.h / 2 });

function straight(holder, box, i) {
  const x = box.x + FIRST_X + SPREAD * i, top = holder.y + holder.own;
  return { pts: [[x, top], [x, box.y]], badge: badgeAt(BADGE.flat, x, (top + box.y) / 2 - 2) };
}

function byLane(holder, box, i, { lane, first }) {
  const x = box.x + box.w + LANE * (lane + 1), y = box.y + FIRST_X + STEP_Y * i;
  return { pts: [[x, holder.y + holder.own], [x, y], [box.x + box.w, y]], badge: badgeAt(BADGE.tall, x, first.y + first.h / 2) };
}

/** Returns the arrows between holders and their inner boxes, with a place for each badge; they never leave the holder. */
export function innerArrows(model) {
  const all = stepsOf(model.flows);
  return model.nodes.filter((n) => n.holds).flatMap((holder) => {
    const boxes = model.inner.filter((n) => n.inside === holder.id);
    let lane = 0;
    return boxes.flatMap((box, at) => all.filter((s) => links(s, holder.id, box.id)).map((s, i) => {
      const { pts, badge } = at ? byLane(holder, box, i, { lane: lane++, first: boxes[0] }) : straight(holder, box, i);
      const r = { ...s, pts: s.step[0] === holder.id ? pts : [...pts].reverse() };
      return { r, badge: { ...badge, r } };
    }));
  });
}

/** Returns what is wrong with the parts drawn inside others. */
export function innerPartErrors(parts) {
  const byId = new Map(parts.map((p) => [p.id, p]));
  return parts.filter(isInner).flatMap((p) => {
    const holder = byId.get(p.inside);
    if (!holder) return [`part ${p.id}: inside names an unknown part ${String(p.inside)}`];
    if (isInner(holder)) return [`part ${p.id}: ${holder.id} is itself inside another part`];
    return p.region !== undefined && p.region !== holder.region ? [`part ${p.id}: region must be the one of ${holder.id}`] : [];
  });
}

/** Returns the steps that reach a part inside another from anywhere but its holder. */
export function innerStepErrors(plan) {
  const byId = new Map(plan.parts.map((p) => [p.id, p]));
  return stepsOf(plan.flows).filter(({ step }) => !isInnerStep(step, byId)).flatMap(({ flow, idx, step }) => {
    const inner = step.slice(0, 2).map((id) => byId.get(id)).find((p) => p && isInner(p));
    return inner ? [`flow ${flow.id}${idx + 1}: ${inner.id} is inside ${inner.inside}, so only ${inner.inside} can use it: draw the arrow to ${inner.inside}`] : [];
  });
}
