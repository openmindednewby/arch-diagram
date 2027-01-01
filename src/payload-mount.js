const GAP = 6, EDGE = 8, LEAVE_MS = 150;

/** Where a list stands: under its mark, right edges level; above it when there is no room; always inside the window. */
export function listPlace(mark, list, view) {
  const below = mark.bottom + GAP, above = mark.top - GAP - list.height;
  const top = below + list.height <= view.height - EDGE || above < EDGE ? below : above;
  return {
    left: Math.max(EDGE, Math.min(mark.right - list.width, view.width - EDGE - list.width)),
    top: Math.max(EDGE, Math.min(top, view.height - EDGE - list.height)),
  };
}

/** Wires the info marks inside `root`: hover or keyboard focus shows a list, a click keeps it until a click elsewhere or Escape. */
export function mountMarks(root, prefix) {
  const doc = root.ownerDocument ?? root, win = doc.defaultView;
  let mark = null, isKept = false, timer = 0;
  const markAt = (target) => target.closest?.(`.${prefix}info`), listOf = (m) => m.nextElementSibling;

  function hide() {
    win.clearTimeout(timer);
    if (!mark) return;
    const list = listOf(mark);
    mark.setAttribute('aria-expanded', 'false');
    if (list?.matches(':popover-open')) list.hidePopover();
    mark = null; isKept = false;
  }
  function place() {
    const list = listOf(mark), view = { width: doc.documentElement.clientWidth, height: win.innerHeight }, at = mark.getBoundingClientRect();
    if (at.bottom < 0 || at.top > view.height) { hide(); return; }
    const { left, top } = listPlace(at, list.getBoundingClientRect(), view);
    list.style.left = `${left}px`; list.style.top = `${top}px`;
  }
  function show(next) {
    win.clearTimeout(timer);
    if (mark === next) return;
    hide();
    mark = next;
    listOf(mark).showPopover(); mark.setAttribute('aria-expanded', 'true');
    place();
  }
  const isInside = (target) => mark && (mark.contains(target) || listOf(mark).contains(target));
  function press(next) { const wasKept = isKept && mark === next; if (wasKept) hide(); else { show(next); isKept = true; } }

  const on = {
    pointerover(e) { if (e.pointerType === 'touch') return; const next = markAt(e.target); if (next && !isKept) show(next); else if (isInside(e.target)) win.clearTimeout(timer); },
    pointerout(e) { if (e.pointerType === 'touch' || isKept || !isInside(e.target) || isInside(e.relatedTarget)) return; win.clearTimeout(timer); timer = win.setTimeout(hide, LEAVE_MS); },
    focusin(e) { const next = markAt(e.target); if (next?.matches(':focus-visible')) show(next); },
    focusout(e) { if (markAt(e.target) && !isKept) hide(); },
    click(e) { const next = markAt(e.target); if (next) { e.preventDefault(); press(next); } else if (!isInside(e.target)) hide(); },
    keydown(e) {
      const next = markAt(e.target);
      if (e.key === 'Escape' && mark) { e.preventDefault(); e.stopPropagation(); hide(); } else if (next && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); press(next); }
    },
    /** A list kept by a click moves with its mark; one that only hovers closes. */
    scroll(e) { if (!mark || listOf(mark).contains(e.target)) return; if (isKept) place(); else hide(); },
  };
  Object.entries(on).forEach(([name, run]) => root.addEventListener(name, run, true));
  return { hide, dispose() { hide(); Object.entries(on).forEach(([name, run]) => root.removeEventListener(name, run, true)); } };
}
