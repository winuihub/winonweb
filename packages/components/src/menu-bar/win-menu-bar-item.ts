import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { LayoutRounding } from '../base/layout-rounding.js';
import { WinElement } from '../base/win-element.js';
import type { WinMenuFlyout } from '../menu-flyout/win-menu-flyout.js';
import { menuBarItemStyles } from './menu-bar.styles.js';

/** What an item asks of the bar it is in. */
export interface MenuBarItemOwner extends HTMLElement {
  /** An item with an open menu, or null. */
  readonly openItem: WinMenuBarItem | null;
  /** `disabled` has changed. */
  itemChanged(): void;
}

/**
 * A menu of a `win-menu-bar`, such as File.
 *
 * @summary One of the menus in a menu bar: its title in the bar, and its commands in the menu that it opens. Matches WinUI's MenuBarItem.
 *
 * An item without commands opens nothing.
 *
 * @slot - The commands: `win-menu-flyout-item`, `win-menu-flyout-sub-item` and `win-menu-flyout-separator` elements (WinUI's Items).
 *
 * @csspart base - The button in the bar.
 * @csspart label - Its text.
 * @csspart menu - The menu's surface.
 *
 * @cssstate open - The menu is open (WinUI's Selected).
 */
export class WinMenuBarItem extends WinElement {
  static override styles = [WinElement.styles, menuBarItemStyles];

  static override properties: PropertyDeclarations = {
    text: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    _barDisabled: { state: true },
    _tabStop: { state: true },
  };

  /** What the menu is called, in the bar (WinUI Title). */
  declare text: string | undefined;
  /** The menu cannot be opened, and the keyboard skips it. */
  declare disabled: boolean;

  declare private _barDisabled: boolean;
  declare private _tabStop: boolean;

  /** Whether the menu is open, or about to be. */
  #open = false;

  constructor() {
    super();
    this.disabled = false;
    this._barDisabled = false;
    this._tabStop = false;
    this.internals.role = 'menuitem';
    this.internals.ariaHasPopup = 'menu';
    new LayoutRounding(this, '.label', { widths: '.label', heights: '.label' });
    this.addEventListener('pointerenter', this.#onPointerEnter);
    this.addEventListener('keydown', this.#onHeldKey, true);
    this.addEventListener('keydown', this.#onKeyDown);
  }

  /** True when the item or the whole bar is disabled. */
  get isDisabled(): boolean {
    return this.disabled || this._barDisabled;
  }

  /** Whether the menu is open. */
  get isOpen(): boolean {
    return this.#open;
  }

  /** From the bar: whether all of it is disabled, and whether Tab stops at this item. @internal */
  place(barDisabled: boolean, tabStop: boolean): void {
    this._barDisabled = barDisabled;
    this._tabStop = tabStop;
  }

  get #bar(): MenuBarItemOwner | null {
    const parent = this.parentElement;
    return parent && 'openItem' in parent ? (parent as MenuBarItemOwner) : null;
  }

  get #flyout(): WinMenuFlyout | null {
    return this.renderRoot?.querySelector('win-menu-flyout') ?? null;
  }

  override render() {
    return html`<div
        part="base"
        class="base ${this.isDisabled ? 'disabled' : 'enabled'}"
        @pointerdown=${this.#onPointerDown}
        @mousedown=${this.#keepFocus}
      >
        <span part="label" class="label">${this.text ?? ''}</span>
      </div>
      <span class="focus-ring"></span>
      <win-menu-flyout
        exportparts="menu"
        label=${this.text || nothing}
        @open=${this.#onOpen}
        @close=${this.#onClose}
      >
        <slot></slot>
      </win-menu-flyout>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const disabled = this.isDisabled;
    // Its commands are inside it, and would be in its name too.
    this.internals.ariaLabel = this.text ?? null;
    this.internals.ariaDisabled = disabled ? 'true' : null;
    this.internals.ariaExpanded = String(this.#open);
    if (disabled) {
      this.hideMenu();
      this.removeAttribute('tabindex');
      if (this.matches(':focus')) this.blur();
    } else this.tabIndex = this._tabStop ? 0 : -1;
    if (changed.has('disabled')) this.#bar?.itemChanged();
  }

  // --- The menu ----------------------------------------------------------------------------

  /** Open the menu under the item, and close the bar's other one. */
  showMenu(): void {
    if (this.isDisabled || !this.isConnected || !this.childElementCount) return;
    const other = this.#bar?.openItem;
    if (other !== this) other?.hideMenu();
    // Focus goes back to the item when the menu closes.
    this.focus({ preventScroll: true });
    this.#flyout?.showAt(this, { placement: 'bottom-start', gap: 0 });
  }

  /** Close the menu. */
  hideMenu(): void {
    this.#flyout?.hide();
  }

  #onOpen = (): void => this.#setOpen(true);
  #onClose = (): void => this.#setOpen(false);

  #setOpen(open: boolean): void {
    this.#open = open;
    this.setState('open', open);
    this.internals.ariaExpanded = String(open);
  }

  // --- Input -------------------------------------------------------------------------------

  /** A press opens the menu and does not wait for the click. One that closes it is not for opening it again. */
  #onPointerDown = (e: PointerEvent): void => {
    if (e.button === 0) this.showMenu();
  };

  /** The menu has the focus: the press must not take it back. */
  #keepFocus = (e: MouseEvent): void => e.preventDefault();

  /** While a menu is open, the pointer opens the one of each item it comes to. */
  #onPointerEnter = (e: PointerEvent): void => {
    if (e.pointerType === 'touch' || this.#open) return;
    if (this.#bar?.openItem) this.showMenu();
  };

  /** The key that opened the menu, still held, is not for its first command. */
  #onHeldKey = (e: KeyboardEvent): void => {
    if (!e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.stopPropagation();
  };

  #onKeyDown = (e: KeyboardEvent): void => {
    if (e.target !== this || this.isDisabled || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowDown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    this.showMenu();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-menu-bar-item': WinMenuBarItem;
  }
}
