import { html, nothing, type PropertyValues } from 'lit';
import { outerBox, snapToDevicePixel } from '../base/layout-round.js';
import { WinElement } from '../base/win-element.js';
import { WinMenuFlyoutItemBase } from './menu-flyout-item-base.js';
import { menuFlyoutSubItemStyles, menuPopupStyles } from './menu-flyout-item.styles.js';
import { isSubMenuOwner, MenuLevel, type SubMenuOwner } from './menu-level.js';

/** Segoe Fluent Icons ChevronRight (MenuFlyoutSubItem's SubItemChevron), mirrored in RTL. */
const CHEVRON_GLYPH = '\uE974';
/** The sub-menu overlaps its item's right edge by 4 DIP (Gallery: 482.5 - 478.5). */
const SUB_MENU_OVERLAP = 4;

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

/**
 * An item that opens a sub-menu (WinUI MenuFlyoutSubItem).
 *
 * @summary A row with a chevron that opens a cascading menu of its child items, beside
 * it. Opens on hover after a short delay, on click, or with the forward arrow key.
 * Exposed as a menuitem with a sub-menu.
 *
 * @slot - The sub-menu's items: `win-menu-flyout-item`, `win-menu-flyout-sub-item` and
 * `win-menu-flyout-separator`.
 * @slot icon - An icon for the icon column; overrides the `icon` attribute.
 *
 * @csspart base - The row (WinUI LayoutRoot).
 * @csspart icon - The icon.
 * @csspart label - The text.
 * @csspart chevron - The chevron.
 * @csspart menu - The sub-menu surface.
 *
 * @cssstate submenu-open - The sub-menu is showing (WinUI SubMenuOpened).
 */
export class WinMenuFlyoutSubItem extends WinMenuFlyoutItemBase implements SubMenuOwner {
  static override styles = [WinElement.styles, menuFlyoutSubItemStyles, menuPopupStyles];

  static override properties = {
    ...WinMenuFlyoutItemBase.properties,
    text: { type: String, reflect: true },
    _open: { state: true, attribute: false },
  };

  /** The row's text (WinUI Text). The element's children are the sub-menu. */
  declare text: string | undefined;
  declare private _open: boolean;

  readonly #level = new MenuLevel(this, () => this.#popup);

  constructor() {
    super();
    this._open = false;
    this.internals.role = 'menuitem';
    this.internals.ariaHasPopup = 'menu';
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override get label(): string {
    return (this.text ?? '').replace(/\s+/g, ' ').trim();
  }

  /** Whether the sub-menu is showing. */
  get subMenuOpen(): boolean {
    return this._open;
  }

  get #popup(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.closeSubMenu();
  }

  override render() {
    return html`<span class="focus-ring"></span>
      <div part="base" class="base">
        <span class="check" aria-hidden="true"></span>
        <span part="icon" class="icon" aria-hidden="true"
          ><slot name="icon" @slotchange=${this.onIconSlotChange}>${this.icon ?? nothing}</slot></span
        >
        <span part="label" class="label">${this.text ?? ''}</span>
        <span part="chevron" class="chevron" aria-hidden="true">${CHEVRON_GLYPH}</span>
      </div>
      <div
        part="menu"
        class="popup ${this._open ? 'open' : ''}"
        role="menu"
        aria-label=${this.label || nothing}
        popover="manual"
        @pointerover=${this.#level.onPointerOver}
        @pointerleave=${this.#level.onPointerLeave}
      >
        <slot></slot>
      </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.internals.ariaExpanded = this._open ? 'true' : 'false';
    this.setState('submenu-open', this._open);
  }

  /** Show the sub-menu beside the item; with `focusFirst`, move focus to its first item. */
  openSubMenu(focusFirst: boolean): void {
    if (this.disabled || !this.isConnected) return;
    if (!this._open) {
      this._open = true;
      // Render the open class now: the popup must be displayed to be measured.
      this.performUpdate();
      const popup = this.#popup;
      if (!popup) return;
      if (supportsPopover && !popup.matches(':popover-open')) popup.showPopover();
      const root = this.closest('win-menu-flyout') as { narrow?: boolean } | null;
      const narrow = root?.narrow ?? true;
      this.#level.layout(narrow);
      this.#position(popup);
    }
    if (focusFirst) this.#level.focusFirst();
  }

  /** Hide the sub-menu, and any sub-menu it has open. */
  closeSubMenu(): void {
    this.#level.closeSubs();
    if (!this._open) return;
    const focusInside = this.contains(document.activeElement) && document.activeElement !== this;
    this._open = false;
    const popup = this.#popup;
    if (popup && supportsPopover && popup.matches(':popover-open')) popup.hidePopover();
    if (focusInside) this.focus();
  }

  /**
   * Beside the item, overlapping its right edge by 4 DIP, top edges aligned (the item's
   * control box, margins included). Flips to the left when it does not fit, then clamps.
   */
  #position(popup: HTMLElement): void {
    popup.style.left = '0px';
    popup.style.top = '0px';
    const item = this.getBoundingClientRect();
    const menu = outerBox(popup);
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const after = item.right - SUB_MENU_OVERLAP;
    const before = item.left + SUB_MENU_OVERLAP - menu.width;
    let left = rtl ? before : after;
    if (!rtl && left + menu.width > vw && before >= 0) left = before;
    if (rtl && left < 0 && after + menu.width <= vw) left = after;
    left = Math.max(0, Math.min(left, vw - menu.width));
    const top = Math.max(0, Math.min(item.top, vh - menu.height));
    popup.style.left = `${snapToDevicePixel(left)}px`;
    popup.style.top = `${snapToDevicePixel(top)}px`;
  }

  #onClick = (e: MouseEvent): void => {
    // Clicks on the sub-menu's items bubble through here: only the row itself opens it.
    const popup = this.#popup;
    if (this.disabled || (popup && e.composedPath().includes(popup))) return;
    for (const sibling of this.parentElement?.children ?? []) {
      if (sibling !== this && isSubMenuOwner(sibling)) sibling.closeSubMenu();
    }
    // Keyboard activation (detail 0) moves focus into the sub-menu; a pointer leaves it here.
    this.openSubMenu(e.detail === 0);
  };

  #onKeyDown = (e: KeyboardEvent): void => {
    // Only keys on this sub-menu's own items: deeper levels handle theirs first.
    const current = this.#level.entryFor(e);
    if (!current || current !== e.target || !this._open) return;
    const rtl = getComputedStyle(this).direction === 'rtl';
    if (e.key === 'Escape' || e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      this.closeSubMenu();
      this.focus();
    } else if (!this.#level.handleKey(e, current)) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-menu-flyout-sub-item': WinMenuFlyoutSubItem;
  }
}
