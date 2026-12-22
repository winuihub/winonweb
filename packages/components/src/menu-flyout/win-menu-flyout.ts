import { css, html, nothing } from 'lit';
import {
  WinFlyoutBase,
  type FlyoutPlacement,
  type FlyoutShowOptions,
  type InputKind,
} from '../base/flyout-base.js';
import { WinElement } from '../base/win-element.js';
import { menuPopupStyles } from './menu-flyout-item.styles.js';
import { isMenuEntry, isSubMenuOwner, MenuLevel } from './menu-level.js';

/** Where the menu opens relative to its anchor (WinUI FlyoutPlacementMode); see `FlyoutPlacement`. */
export type MenuFlyoutPlacement = FlyoutPlacement;

export type MenuFlyoutShowOptions = FlyoutShowOptions;

/**
 * A WinUI MenuFlyout: a light-dismiss menu of commands.
 *
 * @summary A menu of commands that opens from a button or as a context menu. Choosing an
 * item, clicking elsewhere, Escape or Tab closes it. Exposed as a menu.
 *
 * Open it from an element with `anchor="id"` (a click, or the context menu with
 * `trigger="contextmenu"`), or from script with `showAt()`.
 *
 * @slot - `win-menu-flyout-item`, `win-menu-flyout-sub-item` and `win-menu-flyout-separator` elements.
 *
 * @csspart menu - The menu surface (WinUI MenuFlyoutPresenter).
 *
 * @cssstate narrow - Opened by mouse, pen or keyboard: items use the narrow padding.
 *
 * @fires open - The menu opened (WinUI Opened).
 * @fires close - The menu closed (WinUI Closed).
 */
export class WinMenuFlyout extends WinFlyoutBase {
  static override styles = [
    WinElement.styles,
    menuPopupStyles,
    css`
      :host {
        display: contents;
      }
    `,
  ];

  readonly popupKind = 'menu';

  readonly #level = new MenuLevel(this, () => this.popup);
  /** WinUI picks the item padding from the device that opened the menu: narrow for mouse, pen and keyboard. */
  #narrow = true;

  constructor() {
    super();
    this.addEventListener('click', this.#onClick);
  }

  /** The menu's items, in order. */
  get items(): HTMLElement[] {
    return this.#level.entries();
  }

  /** @internal Whether the open menu uses narrow padding; read by sub-menus. */
  get narrow(): boolean {
    return this.#narrow;
  }

  override render() {
    return html`<div
      part="menu"
      class="popup ${this.open ? 'open' : ''}"
      role="menu"
      tabindex="-1"
      aria-label=${this.surfaceLabel ?? nothing}
      popover="manual"
      @pointerover=${this.#level.onPointerOver}
      @pointerleave=${this.#level.onPointerLeave}
    >
      <slot></slot>
    </div>`;
  }

  protected override willShow(input: InputKind): void {
    this.#narrow = input === 'mouse' || input === 'pen' || input === 'keyboard';
    this.setState('narrow', this.#narrow);
    this.#level.layout(this.#narrow);
  }

  // A keyboard opening focuses the first item; a pointer opening focuses the menu, so
  // the first arrow key lands on the first (Down) or last (Up) item.
  protected didShow(input: InputKind): void {
    if (input === 'keyboard') this.#level.focusFirst();
    else this.popup?.focus({ preventScroll: true });
  }

  protected override willHide(): void {
    this.#level.closeSubs();
  }

  protected onKeyDown(e: KeyboardEvent): void {
    const current = this.#level.entryFor(e);
    // Only keys on the menu itself or one of its own items: sub-menus handle theirs.
    if (current ? current !== e.target : e.target !== this) {
      if (e.key === 'Tab') this.hide();
      return;
    }
    if (e.key === 'Escape') this.hide();
    else if (e.key === 'Tab') {
      // Close and let Tab move on from the element that opened the menu.
      this.hide();
      return;
    } else if (!this.#level.handleKey(e, current)) return;
    e.preventDefault();
    e.stopPropagation();
  }

  // A chosen command closes the menu; a sub-item opens its sub-menu instead.
  #onClick = (e: MouseEvent): void => {
    const entry = e.composedPath().find(isMenuEntry);
    if (entry && !isSubMenuOwner(entry) && !entry.disabled) this.hide();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-menu-flyout': WinMenuFlyout;
  }
}
