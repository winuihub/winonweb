/**
 * Whether what a popup belongs to has moved since the popup was placed. A popup closes when a
 * scroll leaves it behind. The browser reports a scroll a frame later, though, so one that
 * came before the opening (`scrollIntoView()`, then `open`) is heard while the popup is open,
 * and a scroll elsewhere on the page moves nothing here.
 */
export function movedSince(anchor: Element | null | undefined): () => boolean {
  if (!anchor) return () => true;
  const from = anchor.getBoundingClientRect();
  return () => {
    const to = anchor.getBoundingClientRect();
    return Math.abs(to.left - from.left) > 0.5 || Math.abs(to.top - from.top) > 0.5;
  };
}

/** The same for a popup at a point of the window: whether what lies there, behind `popup`, has moved. */
export function movedSinceAt(x: number, y: number, popup: Element): () => boolean {
  let root: Document | ShadowRoot | null = document;
  let under: Element | undefined;
  while (root) {
    const next: Element | undefined = root.elementsFromPoint(x, y).find((el) => el !== under && !holds(el, popup));
    if (!next) break;
    under = next;
    root = next.shadowRoot;
  }
  if (!under) return () => true;
  const at = under;
  const { scrollLeft, scrollTop } = at;
  const moved = movedSince(at);
  // The empty part of a scroller stays where it is while its content goes by.
  return () => moved() || at.scrollLeft !== scrollLeft || at.scrollTop !== scrollTop;
}

/** Whether `el` is the popup, something in it, or a host around it. */
function holds(el: Element, popup: Element): boolean {
  for (let n: Node | null = el; n; n = (n as Element).assignedSlot ?? (n instanceof ShadowRoot ? n.host : n.parentNode)) {
    if (n === popup) return true;
  }
  return !!el.shadowRoot?.contains(popup);
}
