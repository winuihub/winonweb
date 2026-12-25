import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { menuBarStyles } from './menu-bar.styles.js';
import { WinMenuBarItem, type MenuBarItemOwner } from './win-menu-bar-item.js';

/**
 * A WinUI MenuBar: the menus of an app in a row, such as File, Edit and Help.
 *
 * @summary Shows an app's menus in a row at the top of its window. Matches WinUI's MenuBar.
 *
 * ```html
 * <win-menu-bar aria-label="Notes">
 *   <win-menu-bar-item text="File">
 *     <win-menu-flyout-item accelerator="Ctrl+N">New</win-menu-flyout-item>
 *     <win-menu-flyout-item accelerator="Ctrl+S">Save</win-menu-flyout-item>
 *   </win-menu-bar-item>
 *   <win-menu-bar-item text="Edit">
 *     <win-menu-flyout-item>Undo</win-menu-flyout-item>
 *   </win-menu-bar-item>
 * </win-menu-bar>
 * ```
 *
 * A command is a `win-menu-flyout-item`, and tells with `click` that it was chosen. Clicks come
 * through the bar, so that one listener there will do:
 *
 * ```js
 * bar.addEventListener('click', (e) => run(e.target.value));
 * ```
 *
 * A press opens a menu. While one is open, the pointer opens the others as it comes to them.
 * From the keyboard the bar is one stop for Tab: Left and Right go through the menus, open or
 * closed, and Down, Enter or Space opens one.
 *
 * Give it an `aria-label` if the page has more than one.
 *
 * @slot - The menus: `win-menu-bar-item` elements (WinUI's Items).
 */
export class WinMenuBar extends WinElement implements MenuBarItemOwner {
  static override styles = [WinElement.styles, menuBarStyles];

  static override properties: PropertyDeclarations = {
    disabled: { type: Boolean, reflect: true },
  };

  /** Disables all menus. */
  declare disabled: boolean;

  /** The item that had the focus last: Tab comes back to it. */
  #last: WinMenuBarItem | null = null;

  constructor() {
    super();
    this.disabled = false;
    this.internals.role = 'menubar';
    this.internals.ariaOrientation = 'horizontal';
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('keydown', this.#onKeyDown);
  }

  /** The menus, in order. */
  get items(): WinMenuBarItem[] {
    return [...this.children].filter((el): el is WinMenuBarItem => el instanceof WinMenuBarItem);
  }

  /** The item whose menu is open. */
  get openItem(): WinMenuBarItem | null {
    return this.items.find((item) => item.isOpen) ?? null;
  }

  /** Focus the item that had the focus last, or the first one. */
  override focus(options?: FocusOptions): void {
    this.#tabStop?.focus(options);
  }

  /** @internal */
  itemChanged(): void {
    this.requestUpdate();
  }

  get #reachable(): WinMenuBarItem[] {
    return this.items.filter((item) => !item.disabled && !item.hidden);
  }

  get #tabStop(): WinMenuBarItem | null {
    const items = this.#reachable;
    return items.find((item) => item === this.#last) ?? items[0] ?? null;
  }

  override render() {
    return html`<slot @slotchange=${() => this.requestUpdate()}></slot>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.internals.ariaDisabled = this.disabled ? 'true' : null;
    const stop = this.#tabStop;
    for (const item of this.items) item.place(this.disabled, item === stop);
  }

  // --- Input -------------------------------------------------------------------------------

  #itemOf(e: Event): WinMenuBarItem | null {
    return this.items.find((item) => e.composedPath().includes(item)) ?? null;
  }

  #onFocusIn(e: FocusEvent): void {
    this.#last = this.#itemOf(e);
    this.requestUpdate();
  }

  /** Left and Right, from an item or from its open menu, which leaves them to the bar unless they are for a sub-menu. */
  #onKeyDown(e: KeyboardEvent): void {
    const item = this.#itemOf(e);
    if (!item || e.defaultPrevented || this.disabled || e.altKey || e.ctrlKey || e.metaKey) return;
    const items = this.#reachable;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[e.key];
    let next: WinMenuBarItem | undefined;
    if (step) next = items[(items.indexOf(item) + step + items.length) % items.length];
    else if (e.key === 'Home' && e.target === item) next = items[0];
    else if (e.key === 'End' && e.target === item) next = items[items.length - 1];
    else return;
    e.preventDefault();
    if (!next || next === item) return;
    const open = item.isOpen;
    item.hideMenu();
    next.focus();
    if (open) next.showMenu();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-menu-bar': WinMenuBar;
  }
}
