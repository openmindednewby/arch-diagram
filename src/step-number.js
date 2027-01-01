const isSame = (step) => step[3]?.same === true;

/** Returns the number a step shows; a step that happens at the same time as the one before it has the same number. */
export const stepNumber = (flow, idx) => flow.steps.slice(0, idx + 1).filter((step) => !isSame(step)).length;

/** Returns the problem with the mark of a step, or nothing. */
export function markError(flow, idx) {
  const mark = flow.steps[idx][3];
  if (mark === undefined) return [];
  if (!isSame(flow.steps[idx]) || Object.keys(mark).length > 1) return [`flow ${flow.id}${idx + 1}: the mark of a step can only be { same: true }`];
  return idx ? [] : [`flow ${flow.id}1: the first step has no step before it to share a number with`];
}
