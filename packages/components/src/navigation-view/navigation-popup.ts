import { ANCHOR_GAP, focusPath, place, type FlyoutPlacement } from '../base/flyout-base.js';
import { roundUpWidths, snapToDevicePixel } from '../base/layout-round.js';
import { movedSince } from '../base/moved.js';

export interface NavigationPopupOptions {
  /** The `.popup` element (a manual popover), rendered by the owner. */
  popup(): HTMLElement | null;
  /** What it is placed against. */
  anchor(): HTMLElement | null;
  placement(): FlyoutPlacement;
  /**
   * The presenter's top margin. An item's children have Margin="0,-4,0,0" and so sit that
   * much higher than a plain flyout; the overflow menu is a plain one.
   */
  margin?: number;
  /** Takes the focus back when the popup closes with the focus inside. */
  opener(): HTMLElement | null;
  /** Something dismissed it: the owner must render it closed and call `hide()`. */
  dismiss(): void;
}

/**
 * A light-dismiss menu of the navigation view: the children of an item of a closed or top
 * pane, and the top pane's overflow menu. WinUI uses plain Flyouts for both, so placement,
 * motion and dismissal are WinFlyoutBase's; the element that shows it keeps its own state.
 */
export class NavigationPopup {
  #shown = false;
  /** Whether its anchor has moved since it was placed. */
  #moved: () => boolean = () => true;
  /** The last press was on the opener, which takes the focus and then closes the popup itself. */
  #openerPressed = false;

  constructor(private readonly options: NavigationPopupOptions) {}

  get shown(): boolean {
    return this.#shown;
  }

  /** Call once the popup is rendered with its `open` class. */
  show(): void {
    const popup = this.options.popup();
    if (!popup) return;
    if (!this.#shown) {
      this.#shown = true;
      this.#openerPressed = false;
      if (!popup.matches(':popover-open')) popup.showPopover();
      document.addEventListener('pointerdown', this.#onPointerDown, true);
      document.addEventListener('scroll', this.#onScroll, true);
      window.addEventListener('resize', this.#dismiss);
      window.addEventListener('blur', this.#dismiss);
      popup.addEventListener('focusout', this.#onFocusOut);
      popup.addEventListener('keydown', this.#onKeyDown);
    }
    this.reposition();
  }

  hide(): void {
    if (!this.#shown) return;
    this.#shown = false;
    const popup = this.options.popup();
    document.removeEventListener('pointerdown', this.#onPointerDown, true);
    document.removeEventListener('scroll', this.#onScroll, true);
    window.removeEventListener('resize', this.#dismiss);
    window.removeEventListener('blur', this.#dismiss);
    if (!popup) return;
    popup.removeEventListener('focusout', this.#onFocusOut);
    popup.removeEventListener('keydown', this.#onKeyDown);
    const focusInside = focusPath().includes(popup) || this.#holdsFocus(popup);
    if (popup.matches(':popover-open')) popup.hidePopover();
    if (focusInside) this.options.opener()?.focus({ preventScroll: true });
  }

  reposition(): void {
    const popup = this.options.popup();
    const anchor = this.options.anchor();
    if (!popup || !anchor || !this.#shown) return;
    popup.style.left = '0px';
    popup.style.top = '0px';
    roundUpWidths([popup]);
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    // The used size, untouched by the opening animation and not rounded to whole pixels.
    const style = getComputedStyle(popup);
    const w = parseFloat(style.width);
    const h = parseFloat(style.height);
    const margin = this.options.margin ?? 0;
    const rtl = getComputedStyle(anchor).direction === 'rtl';
    const { left, top, side } = place(anchor.getBoundingClientRect(), w, h, this.options.placement(), rtl, vw, vh);
    const y = side === 'top' ? top + ANCHOR_GAP + margin : top + margin;
    popup.style.left = `${snapToDevicePixel(Math.max(0, Math.min(left, vw - w)))}px`;
    popup.style.top = `${snapToDevicePixel(Math.max(0, Math.min(y, vh - h)))}px`;
    popup.dataset.side = side;
    this.#moved = movedSince(anchor);
  }

  /** Focus in slotted items: their tree is the page's, so the popup is not on the path. */
  #holdsFocus(popup: HTMLElement): boolean {
    const path = focusPath();
    return [...popup.querySelectorAll('slot')].some((s) => s.assignedElements().some((el) => path.includes(el)));
  }

  #dismiss = (): void => this.options.dismiss();

  #onPointerDown = (e: PointerEvent): void => {
    const path = e.composedPath();
    const popup = this.options.popup();
    const opener = this.options.opener();
    // A press on the opener is left to its click, which closes the popup.
    this.#openerPressed = !!opener && path.includes(opener);
    if ((popup && path.includes(popup)) || this.#openerPressed) return;
    this.options.dismiss();
  };

  #onScroll = (e: Event): void => {
    const popup = this.options.popup();
    if ((popup && e.composedPath().includes(popup)) || !this.#moved()) return;
    this.options.dismiss();
  };

  #onFocusOut = (e: FocusEvent): void => {
    const next = e.relatedTarget as Node | null;
    const popup = this.options.popup();
    if (!next || !popup || popup.contains(next)) return;
    if (this.#openerPressed && this.options.opener()?.contains(next)) return;
    if ([...popup.querySelectorAll('slot')].some((s) => s.assignedElements().some((el) => el.contains(next)))) return;
    this.options.dismiss();
  };

  #onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    e.preventDefault();
    e.stopPropagation();
    this.options.dismiss();
  };
}
