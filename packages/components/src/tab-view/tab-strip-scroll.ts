import type { LitElement, ReactiveController } from 'lit';
import { wheelSideways } from '../base/wheel-sideways.js';

/** TabView's c_scrollAmount: what a press on a scroll button moves the strip. */
const SCROLL_AMOUNT = 50;
/** The scroll buttons' Delay and Interval. */
const REPEAT_DELAY = 50;
const REPEAT_INTERVAL = 100;
/** A scroll button with its padding, which the strip gets back when the buttons go. */
const BUTTON_WIDTH = 43;
/** The 2px before the tabs, which the first scroll button takes the place of. */
const START_GAP = 2;
/** The strip's line before the first and after the last tab. */
const EDGE = 4;

const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The tab strip's scrolling: whether the tabs overflow it, whether there is more on either
 * side, and the scroll buttons. "Back" is towards the first tab, whatever the direction of
 * the text.
 */
export class TabStripScroll implements ReactiveController {
  readonly #host: LitElement;
  #observer: ResizeObserver | null = null;
  #scroller: HTMLElement | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  /** Where a smooth scroll is heading, so that repeated presses add up. */
  #target: number | null = null;

  overflowing = false;
  canGoBack = false;
  canGoForward = false;

  constructor(host: LitElement) {
    this.#host = host;
    host.addController(this);
  }

  hostUpdated(): void {
    const scroller = this.#host.renderRoot.querySelector<HTMLElement>('.scroller');
    if (scroller && scroller !== this.#scroller) {
      this.#scroller = scroller;
      scroller.addEventListener('scroll', this.#onScroll, { passive: true });
      scroller.addEventListener('scrollend', this.#onScrollEnd);
      scroller.addEventListener('wheel', this.#onWheel, { passive: false });
    }
    if (!this.#observer && scroller && typeof ResizeObserver !== 'undefined') {
      this.#observer = new ResizeObserver(this.measure);
      this.#observer.observe(scroller);
      this.#observer.observe(scroller.firstElementChild!);
    }
    this.measure();
  }

  hostDisconnected(): void {
    this.#observer?.disconnect();
    this.#observer = null;
    this.stop();
  }

  hostConnected(): void {
    if (this.#host.hasUpdated) this.#host.requestUpdate();
  }

  get #rtl(): boolean {
    return getComputedStyle(this.#scroller!).direction === 'rtl';
  }

  /**
   * How wide the tabs are, from their layout. `scrollWidth` would count a tab that is
   * dragged aside, and the scroll buttons it brings would change the result for ever.
   */
  get #contentWidth(): number {
    const tabs = this.#scroller!.firstElementChild as HTMLElement;
    const last = tabs.lastElementChild as HTMLElement;
    return this.#rtl ? tabs.offsetWidth - last.offsetLeft : last.offsetLeft + last.offsetWidth;
  }

  readonly measure = (): void => {
    const scroller = this.#scroller;
    if (!scroller) return;
    // Without its buttons the strip would have this much for the tabs.
    const room = scroller.clientWidth + (this.overflowing ? 2 * BUTTON_WIDTH - START_GAP : 0);
    const width = this.#contentWidth;
    const overflowing = width > room + 1;
    const position = Math.abs(scroller.scrollLeft);
    const canGoBack = overflowing && position > 0.5;
    const canGoForward = overflowing && position < width - scroller.clientWidth - 0.5;
    if (overflowing === this.overflowing && canGoBack === this.canGoBack && canGoForward === this.canGoForward) return;
    this.overflowing = overflowing;
    this.canGoBack = canGoBack;
    this.canGoForward = canGoForward;
    if ((!canGoBack && !canGoForward) || !this.#scroller) this.stop();
    this.#host.requestUpdate();
  };

  /** Bring a tab into view, with 2px beside it. */
  reveal(tab: HTMLElement, instant = false): void {
    const scroller = this.#scroller;
    if (!scroller || this.#contentWidth <= scroller.clientWidth) return;
    // From the layout too: a tab that was just dropped is still drawn where it was let go.
    const box = tab.closest<HTMLElement>('.item')!;
    const left = box.offsetLeft - 2 - scroller.scrollLeft;
    const right = left + box.offsetWidth + 4 - scroller.clientWidth;
    const by = left < 0 ? left : right > 0 ? Math.min(right, left) : 0;
    if (!by) return;
    // Beside the first and the last tab there is only the strip's own edge: go all the way.
    const end = (this.#rtl ? -1 : 1) * (this.#contentWidth - scroller.clientWidth);
    const to = scroller.scrollLeft + by;
    this.#scrollTo(Math.abs(to) <= EDGE ? 0 : Math.abs(end - to) <= EDGE ? end : to, instant);
  }

  #scrollTo(left: number, instant = false): void {
    this.#target = left;
    this.#scroller!.scrollTo({ left, behavior: instant || reducedMotion() ? 'instant' : 'smooth' });
  }

  #step(direction: -1 | 1): void {
    const scroller = this.#scroller;
    if (!scroller) return;
    const range = this.#contentWidth - scroller.clientWidth;
    const from = this.#target ?? scroller.scrollLeft;
    const to = from + direction * (this.#rtl ? -SCROLL_AMOUNT : SCROLL_AMOUNT);
    this.#scrollTo(this.#rtl ? Math.max(-range, Math.min(0, to)) : Math.max(0, Math.min(range, to)));
  }

  /** Hold a scroll button down. */
  hold(e: PointerEvent, direction: -1 | 1): void {
    if (e.button !== 0) return;
    this.stop();
    if (!('onscrollend' in window)) this.#target = null;
    const repeat = (): void => {
      this.#step(direction);
      this.#timer = setTimeout(repeat, REPEAT_INTERVAL);
    };
    this.#step(direction);
    this.#timer = setTimeout(repeat, REPEAT_DELAY);
    window.addEventListener('pointerup', this.stop);
    window.addEventListener('pointercancel', this.stop);
  }

  /** A click that no pointer made, as from assistive technology. */
  click(e: MouseEvent, direction: -1 | 1): void {
    if (e.detail === 0) this.#step(direction);
  }

  readonly stop = (): void => {
    clearTimeout(this.#timer);
    window.removeEventListener('pointerup', this.stop);
    window.removeEventListener('pointercancel', this.stop);
  };

  #onScroll = (): void => this.measure();
  #onScrollEnd = (): void => void (this.#target = null);

  #onWheel = (e: WheelEvent): void => {
    if (wheelSideways(this.#scroller!, e)) this.#target = null;
  };
}
