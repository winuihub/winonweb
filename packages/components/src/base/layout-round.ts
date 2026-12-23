/**
 * WinUI's layout rounding for text: a TextBlock's desired size is rounded up to a whole
 * device pixel, so a 14px Segoe UI line (18.62 DIP) takes 18.75 DIP at 200% and 19 at
 * 100%, a 20px one (26.6) takes 27, and 'Simple ToolTip' at 12px (79.328 wide) takes
 * 79.5 at 200%. Browsers keep the fractional sizes, which over a few blocks drifts content
 * by half a DIP or more and leaves the following edges between device pixels.
 */

const dpr = (): number => (typeof window !== 'undefined' && window.devicePixelRatio) || 1;

/** `value` rounded up to the device pixel grid (unchanged when already on it). */
export function ceilToDevicePixel(value: number): number {
  const scale = dpr();
  // The 0.01 device px tolerance keeps a value that is on the grid up to float noise.
  const rounded = Math.ceil(value * scale - 0.01) / scale;
  return rounded - value > 0.001 ? rounded : value;
}

/**
 * `value` rounded to the nearest device pixel. WinUI's windowed popups (menus) sit on the
 * physical pixel grid, so their edges are crisp wherever they are placed.
 */
export function snapToDevicePixel(value: number): number {
  const scale = dpr();
  return Math.round(value * scale) / scale;
}

/**
 * A popup's box with its margins. The border of a menu or list is a ring of its shadow, drawn in the
 * margin so that the shadow shows through it (see `popupRing`); WinUI's box includes it.
 */
export function outerBox(popup: Element): { top: number; width: number; height: number; marginX: number; marginY: number } {
  const r = popup.getBoundingClientRect();
  const style = getComputedStyle(popup);
  const [top, right, bottom, left] = [style.marginTop, style.marginRight, style.marginBottom, style.marginLeft].map((m) => parseFloat(m) || 0);
  const marginX = left + right;
  const marginY = top + bottom;
  return { top: r.top - top, width: r.width + marginX, height: r.height + marginY, marginX, marginY };
}

/** An element, and which of its sizes to round. */
export type Rounding = [element: HTMLElement, axis: 'minHeight' | 'minWidth'];

/** What is around the elements and scrolled, through shadow trees, with where it is. */
function scrolledAround(elements: Iterable<Element>): Array<[element: Element, left: number, top: number]> {
  const seen = new Set<Element>();
  const scrolled: Array<[Element, number, number]> = [];
  for (const start of elements) {
    let el: Element | null = start;
    while (el && !seen.has(el)) {
      seen.add(el);
      if (el.scrollTop || el.scrollLeft) scrolled.push([el, el.scrollLeft, el.scrollTop]);
      el = el.assignedSlot ?? el.parentElement ?? ((el.getRootNode() as ShadowRoot).host as Element | undefined) ?? null;
    }
  }
  return scrolled;
}

/**
 * Round many sizes at once: all are measured before the first is set. Measuring after a change
 * makes the browser lay out the page again, which for each row of a long list takes seconds.
 */
export function roundUpAll(roundings: readonly Rounding[]): void {
  // Without their rounding the elements are smaller for a moment, and what is scrolled to its end moves back.
  const scrolled = scrolledAround(roundings.filter(([el, axis]) => el.style[axis]).map(([el]) => el));
  for (const [el, axis] of roundings) el.style[axis] = '';
  const sizes = roundings.map(([el, axis]) => {
    const r = el.getBoundingClientRect();
    return axis === 'minHeight' ? r.height : r.width;
  });
  roundings.forEach(([el, axis], i) => {
    const size = sizes[i];
    if (size <= 0) return;
    const rounded = ceilToDevicePixel(size);
    if (rounded !== size) el.style[axis] = `${rounded}px`;
  });
  for (const [el, left, top] of scrolled) {
    if (el.scrollLeft !== left || el.scrollTop !== top) el.scrollTo({ left, top, behavior: 'instant' });
  }
}

function roundUp(elements: Iterable<HTMLElement | null | undefined>, axis: Rounding[1]): void {
  roundUpAll([...elements].filter((el): el is HTMLElement => !!el).map((el) => [el, axis]));
}

/**
 * Give each element a `min-height` of its own height rounded up to the device pixel grid.
 * Call it after layout, whenever the text or the available width changes.
 */
export function roundUpHeights(elements: Iterable<HTMLElement | null | undefined>): void {
  roundUp(elements, 'minHeight');
}

/**
 * Give each element a `min-width` of its own width rounded up to the device pixel grid.
 * Only meaningful where the element is as wide as its text (shrink-to-fit), not where it
 * fills its container. Call it after layout, whenever the text changes.
 */
export function roundUpWidths(elements: Iterable<HTMLElement | null | undefined>): void {
  roundUp(elements, 'minWidth');
}
