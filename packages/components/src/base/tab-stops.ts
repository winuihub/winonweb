const NATIVE_FOCUSABLE = 'a[href], area[href], button, input, select, textarea, summary, iframe, [contenteditable]';

const isRendered = (el: Element): boolean =>
  typeof el.checkVisibility !== 'function' || el.checkVisibility({ visibilityProperty: true });

/**
 * The Tab stops inside an element in the order Tab visits them: elements with a
 * non-negative tabindex (every enabled `win-*` control) or natively focusable, and hosts
 * whose shadow root delegates focus (a text box). Follows shadow roots and slots, so an
 * info bar's own close button counts. Hidden, inert and disabled elements are skipped.
 */
export function tabStops(root: Element): HTMLElement[] {
  const out: HTMLElement[] = [];
  const visit = (el: Element): void => {
    if (el instanceof HTMLElement) {
      if (el.inert) return;
      const enabled = !el.matches(':disabled');
      const delegates = el.shadowRoot?.delegatesFocus === true;
      const focusable = el.tabIndex >= 0 && (el.hasAttribute('tabindex') || el.matches(NATIVE_FOCUSABLE));
      // Asked of the stop, not its ancestors: a `display: contents` wrapper has no box
      // of its own but shows its content.
      if (enabled && (delegates || focusable) && isRendered(el)) out.push(el);
      if (delegates) return;
    }
    const slotted = el instanceof HTMLSlotElement ? el.assignedElements() : [];
    for (const child of slotted.length ? slotted : (el.shadowRoot ?? el).children) visit(child);
  };
  for (const child of root.children) visit(child);
  return out;
}
