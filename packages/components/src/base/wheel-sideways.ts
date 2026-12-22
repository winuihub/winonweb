/**
 * A XAML scroller that only scrolls sideways takes the mouse wheel for that. Returns whether
 * the wheel was meant for it; at either end the page gets it, as everywhere on the web.
 */
export function wheelSideways(scroller: HTMLElement, e: WheelEvent): boolean {
  if (e.ctrlKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return false;
  const before = scroller.scrollLeft;
  const lines = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
  scroller.scrollLeft += e.deltaY * lines * (getComputedStyle(scroller).direction === 'rtl' ? -1 : 1);
  if (scroller.scrollLeft !== before) e.preventDefault();
  return true;
}
