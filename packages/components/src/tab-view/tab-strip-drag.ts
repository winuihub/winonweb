/**
 * TabViewItem starts a drag once the pointer is out of the system's drag rectangle (4px
 * by default), twice over.
 */
const THRESHOLD = 8;
/** How near the strip's end a drag starts to scroll it, and how far in a frame. */
const SCROLL_ZONE = 24;
const SCROLL_STEP = 8;
/** The tabs make room over ListViewItem's GeneratedDuration. */
const MOVE = { duration: 200, easing: 'cubic-bezier(0, 0, 0, 1)' };

const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface TabStripDragOptions {
  /** The tabs' boxes, in order. */
  tabs: () => HTMLElement[];
  scroller: () => HTMLElement | null;
  /** A tab was lifted or put down. */
  dragging: (index: number | null) => void;
  /** The tab was dropped in another place. */
  drop: (from: number, to: number) => void;
}

interface Drag {
  pointerId: number;
  x: number;
  y: number;
  index: number;
  tab: HTMLElement;
  lifted: boolean;
  /** Where the tabs were, along the reading direction and free of scrolling. */
  slots: { start: number; end: number }[];
  to: number;
  scrollStart: number;
  clientX: number;
}

/**
 * Reorders the strip by dragging: the tab follows the pointer along the strip and the
 * others make room. Touch is left to scrolling.
 */
export class TabStripDrag {
  readonly #options: TabStripDragOptions;
  #drag: Drag | null = null;
  #frame = 0;
  #rtl = false;

  constructor(options: TabStripDragOptions) {
    this.#options = options;
  }

  get active(): boolean {
    return !!this.#drag?.lifted;
  }

  /** A tab was pressed: follow the pointer, in case it becomes a drag. */
  press(e: PointerEvent, index: number): void {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    this.cancel();
    const tab = this.#options.tabs()[index];
    if (!tab) return;
    this.#drag = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      index,
      tab,
      lifted: false,
      slots: [],
      to: index,
      scrollStart: 0,
      clientX: e.clientX,
    };
    window.addEventListener('pointermove', this.#onMove);
    window.addEventListener('pointerup', this.#onUp);
    window.addEventListener('pointercancel', this.#onCancel);
    window.addEventListener('keydown', this.#onKeyDown, true);
  }

  /** Put the tab back. */
  cancel(): void {
    const drag = this.#drag;
    if (!drag) return;
    this.#end();
    if (drag.lifted) this.#settle(drag, false);
  }

  #end(): void {
    this.#drag = null;
    cancelAnimationFrame(this.#frame);
    window.removeEventListener('pointermove', this.#onMove);
    window.removeEventListener('pointerup', this.#onUp);
    window.removeEventListener('pointercancel', this.#onCancel);
    window.removeEventListener('keydown', this.#onKeyDown, true);
  }

  #onMove = (e: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    drag.clientX = e.clientX;
    if (!drag.lifted) {
      if (Math.abs(e.clientX - drag.x) <= THRESHOLD && Math.abs(e.clientY - drag.y) <= THRESHOLD) return;
      this.#lift(drag);
    }
    this.#place(drag);
  };

  #onUp = (e: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    this.#end();
    if (drag.lifted) this.#settle(drag, drag.to !== drag.index);
  };

  #onCancel = (e: PointerEvent): void => {
    if (e.pointerId === this.#drag?.pointerId) this.cancel();
  };

  #onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !this.active) return;
    e.preventDefault();
    e.stopPropagation();
    this.cancel();
  };

  #lift(drag: Drag): void {
    drag.lifted = true;
    this.#rtl = getComputedStyle(drag.tab).direction === 'rtl';
    drag.scrollStart = this.#scrolled;
    drag.slots = this.#options.tabs().map((tab) => {
      const r = tab.getBoundingClientRect();
      return this.#rtl ? { start: -r.right, end: -r.left } : { start: r.left, end: r.right };
    });
    this.#options.dragging(drag.index);
    this.#scrollAtEdges();
  }

  /** How far the strip has scrolled, along the reading direction. */
  get #scrolled(): number {
    return Math.abs(this.#options.scroller()?.scrollLeft ?? 0);
  }

  #place(drag: Drag): void {
    const { slots, index } = drag;
    const own = slots[index];
    const moved = (this.#rtl ? drag.x - drag.clientX : drag.clientX - drag.x) + this.#scrolled - drag.scrollStart;
    const offset = Math.min(Math.max(moved, slots[0].start - own.start), slots[slots.length - 1].end - own.end);
    const start = own.start + offset;
    const end = own.end + offset;
    const width = own.end - own.start;
    drag.to = index;
    this.#options.tabs().forEach((tab, i) => {
      if (i === index) return this.#translate(tab, offset, false);
      const middle = (slots[i].start + slots[i].end) / 2;
      const makesRoom = i > index ? end > middle : start < middle;
      if (makesRoom) drag.to += i > index ? 1 : -1;
      this.#translate(tab, makesRoom ? (i > index ? -width : width) : 0, true);
    });
  }

  #translate(tab: HTMLElement, offset: number, animated: boolean): void {
    const value = offset ? `${this.#rtl ? -offset : offset}px` : '';
    if (tab.style.translate === value) return;
    const from = getComputedStyle(tab).translate;
    tab.style.translate = value;
    if (animated && !reducedMotion()) tab.animate([{ translate: from }, { translate: value || '0px' }], MOVE);
  }

  #scrollAtEdges = (): void => {
    const drag = this.#drag;
    const scroller = this.#options.scroller();
    if (!drag?.lifted || !scroller) return;
    const box = scroller.getBoundingClientRect();
    const before = scroller.scrollLeft;
    if (drag.clientX < box.left + SCROLL_ZONE) scroller.scrollLeft -= SCROLL_STEP;
    else if (drag.clientX > box.right - SCROLL_ZONE) scroller.scrollLeft += SCROLL_STEP;
    if (scroller.scrollLeft !== before) this.#place(drag);
    this.#frame = requestAnimationFrame(this.#scrollAtEdges);
  };

  /** Let the tab glide from where it was released to its place. */
  #settle(drag: Drag, dropped: boolean): void {
    const { tab } = drag;
    const from = tab.getBoundingClientRect().left;
    if (dropped) this.#options.drop(drag.index, drag.to);
    // The frame after the drop has the tabs in their new order, whoever reordered them:
    // the view right away, or a framework with its next render.
    requestAnimationFrame(() => {
      for (const t of this.#options.tabs()) {
        for (const animation of t.getAnimations()) if (!(animation instanceof CSSTransition)) animation.cancel();
        t.style.translate = '';
      }
      this.#options.dragging(null);
      const gap = from - tab.getBoundingClientRect().left;
      if (tab.isConnected && Math.abs(gap) > 0.5 && !reducedMotion())
        tab.animate([{ translate: `${gap}px` }, { translate: '0px' }], MOVE);
    });
  }
}
