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

function roundUp(elements: Iterable<HTMLElement | null | undefined>, axis: 'minHeight' | 'minWidth'): void {
  const list = [...elements].filter((el): el is HTMLElement => !!el);
  for (const el of list) el.style[axis] = '';
  const sizes = list.map((el) => {
    const r = el.getBoundingClientRect();
    return axis === 'minHeight' ? r.height : r.width;
  });
  list.forEach((el, i) => {
    const size = sizes[i];
    if (size <= 0) return;
    const rounded = ceilToDevicePixel(size);
    if (rounded !== size) el.style[axis] = `${rounded}px`;
  });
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
