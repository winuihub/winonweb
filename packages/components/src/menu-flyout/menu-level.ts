/**
 * One level of a menu: the root `win-menu-flyout`, or the sub-menu of a
 * `win-menu-flyout-sub-item`. The level's items are its owner's direct element children, or
 * those of a slot among them: a menu bar's item shows its own children in a menu.
 */
import { ceilToDevicePixel } from '../base/layout-round.js';

/** What a menu level needs from its items. Implemented by WinMenuFlyoutItemBase. */
export interface MenuEntry extends HTMLElement {
  disabled: boolean;
  /** Takes part in the check column (toggle or radio item). */
  readonly needsCheck: boolean;
  /** Shows an icon. */
  readonly hasIcon: boolean;
  /** Sets the column and padding states the menu decides. */
  applyMenuLayout(check: boolean, icon: boolean, narrow: boolean): void;
}

/** What a level needs from a sub-item, without importing its class. */
export interface SubMenuOwner extends MenuEntry {
  readonly subMenuOpen: boolean;
  openSubMenu(focusFirst: boolean): void;
  closeSubMenu(): void;
}

/**
 * Hover delay before a sub-menu opens, or an open one closes when the pointer moves to
 * another item: the Windows default menu show delay (SPI_GETMENUSHOWDELAY, 400 ms).
 */
export const SUB_MENU_DELAY = 400;

export function isMenuEntry(node: unknown): node is MenuEntry {
  return node instanceof HTMLElement && typeof (node as Partial<MenuEntry>).applyMenuLayout === 'function';
}

export function isSubMenuOwner(node: unknown): node is SubMenuOwner {
  return isMenuEntry(node) && typeof (node as Partial<SubMenuOwner>).openSubMenu === 'function';
}

export class MenuLevel {
  #hoverTimer = 0;
  #hoverTarget: MenuEntry | null = null;

  constructor(
    private readonly owner: HTMLElement,
    private readonly popup: () => HTMLElement | null,
  ) {}

  /** The level's items, in order. */
  entries(): MenuEntry[] {
    return [...this.owner.children]
      .flatMap((el) => (el instanceof HTMLSlotElement ? el.assignedElements({ flatten: true }) : [el]))
      .filter(isMenuEntry);
  }

  /** Items the keyboard reaches: enabled and not hidden (WinUI skips disabled items). */
  focusable(): MenuEntry[] {
    return this.entries().filter((e) => !e.disabled && !e.hidden);
  }

  /** The level's open sub-menu owner, if any. */
  openSub(): SubMenuOwner | null {
    return this.entries().find((e): e is SubMenuOwner => isSubMenuOwner(e) && e.subMenuOpen) ?? null;
  }

  /**
   * WinUI MenuFlyoutPresenter: every item reserves the check column when any item is a
   * toggle or radio item, and the icon column when any item has an icon. The accelerator
   * column takes the widest accelerator (TemplateSettings.KeyboardAcceleratorTextMinWidth).
   */
  layout(narrow: boolean): void {
    const entries = this.entries().filter((e) => !e.hidden);
    const check = entries.some((e) => e.needsCheck);
    const icon = entries.some((e) => e.hasIcon);
    for (const e of this.entries()) e.applyMenuLayout(check, icon, narrow);
    const popup = this.popup();
    if (!popup) return;

    // WinUI rounds each TextBlock's desired width up to the device pixel, and the menu is
    // as wide as its widest item: 'Options' 103 where the text alone gives 102.77. Measure
    // each label at its text width and hold it at least that wide, rounded up.
    const labels = entries
      .map((e) => e.shadowRoot?.querySelector<HTMLElement>('.label'))
      .filter((l): l is HTMLElement => !!l);
    for (const l of labels) {
      l.style.minWidth = '';
      l.style.width = 'max-content';
    }
    const natural = labels.map((l) => l.getBoundingClientRect().width);
    labels.forEach((l, i) => {
      l.style.width = '';
      if (natural[i] > 0) l.style.minWidth = `${ceilToDevicePixel(natural[i])}px`;
    });

    popup.style.removeProperty('--_win-menu-accelerator-width');
    let widest = 0;
    for (const e of entries) {
      const accel = e.shadowRoot?.querySelector<HTMLElement>('.accelerator');
      if (accel && accel.textContent) widest = Math.max(widest, accel.getBoundingClientRect().width);
    }
    if (widest > 0) popup.style.setProperty('--_win-menu-accelerator-width', `${ceilToDevicePixel(widest)}px`);
  }

  focusFirst(): void {
    this.focusable()[0]?.focus({ preventScroll: false });
  }

  closeSubs(): void {
    this.cancelHover();
    for (const e of this.entries()) if (isSubMenuOwner(e)) e.closeSubMenu();
  }

  cancelHover(): void {
    clearTimeout(this.#hoverTimer);
    this.#hoverTimer = 0;
    this.#hoverTarget = null;
  }

  /** The direct item of this level an event came through, if any. */
  entryFor(e: Event): MenuEntry | null {
    const entries = this.entries();
    for (const node of e.composedPath()) {
      if (node === this.owner) return null;
      if (isMenuEntry(node) && entries.includes(node)) return node;
    }
    return null;
  }

  /**
   * Pointer hover: resting on a sub-item opens its sub-menu after the delay; resting on
   * another item closes the open sub-menu after the delay. Moving into the open sub-menu
   * passes through its owner, which cancels the close.
   */
  onPointerOver = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const entry = this.entryFor(e);
    if (!entry || entry === this.#hoverTarget) return;
    const open = this.openSub();
    this.cancelHover();
    if (entry === open) return;
    const wantsOpen = isSubMenuOwner(entry) && !entry.disabled;
    if (!wantsOpen && !open) return;
    this.#hoverTarget = entry;
    this.#hoverTimer = window.setTimeout(() => {
      this.#hoverTimer = 0;
      this.#hoverTarget = null;
      if (!this.owner.isConnected) return;
      for (const other of this.entries()) if (other !== entry && isSubMenuOwner(other)) other.closeSubMenu();
      if (wantsOpen && entry.isConnected) (entry as SubMenuOwner).openSubMenu(false);
    }, SUB_MENU_DELAY);
  };

  onPointerLeave = (): void => {
    // Leaving before the delay ends: nothing changes (Windows keeps the open sub-menu).
    this.cancelHover();
  };

  /**
   * Keys for this level. Returns true when the key was handled.
   *
   * Up/Down move focus and wrap, Home/End go to the ends, Enter/Space invoke, the inline
   * forward arrow opens a sub-menu and focuses its first item. Back-arrow and Escape are
   * the caller's: they close this level.
   */
  handleKey(e: KeyboardEvent, current: MenuEntry | null): boolean {
    const items = this.focusable();
    const rtl = getComputedStyle(this.owner).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const at = current ? items.indexOf(current) : -1;
    switch (e.key) {
      case 'ArrowDown':
        items[at < 0 ? 0 : (at + 1) % items.length]?.focus();
        return true;
      case 'ArrowUp':
        items[at < 0 ? items.length - 1 : (at - 1 + items.length) % items.length]?.focus();
        return true;
      case 'Home':
        items[0]?.focus();
        return true;
      case 'End':
        items[items.length - 1]?.focus();
        return true;
      case 'Enter':
      case ' ':
        if (current && !current.disabled) {
          if (isSubMenuOwner(current)) {
            this.closeSubs();
            current.openSubMenu(true);
          } else current.click();
        }
        return true;
      case forward:
        if (current && isSubMenuOwner(current) && !current.disabled) {
          this.closeSubs();
          current.openSubMenu(true);
          return true;
        }
        return false;
      default:
        return false;
    }
  }
}
