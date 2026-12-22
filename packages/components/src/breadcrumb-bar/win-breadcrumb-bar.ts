import { html, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import type { WinMenuFlyout } from '../menu-flyout/win-menu-flyout.js';
import { breadcrumbBarStyles, breadcrumbButtonStyles } from './breadcrumb-bar.styles.js';
import { WinBreadcrumbBarItem } from './win-breadcrumb-bar-item.js';

/** Segoe Fluent Icons More. */
const MORE_GLYPH = '\uE712';

export interface BreadcrumbBarItemClickDetail {
  /** The item that was chosen, in the bar or in its menu. */
  item: WinBreadcrumbBarItem;
  /** Its place among the items, from 0. */
  index: number;
}

/**
 * A WinUI BreadcrumbBar: the path to where people are, with a way back to each step of it.
 *
 * @summary Shows the path to the current page or folder. Earlier steps that do not fit are in the menu of a "..." button. Matches WinUI's BreadcrumbBar.
 *
 * ```html
 * <win-breadcrumb-bar aria-label="Path">
 *   <win-breadcrumb-bar-item href="/">Home</win-breadcrumb-bar-item>
 *   <win-breadcrumb-bar-item href="/documents">Documents</win-breadcrumb-bar-item>
 *   <win-breadcrumb-bar-item>Reports</win-breadcrumb-bar-item>
 * </win-breadcrumb-bar>
 * ```
 *
 * The last item is where people are. Give the others an `href`, or go there yourself:
 *
 * ```js
 * bar.addEventListener('itemclick', (e) => {
 *   for (const item of bar.items.slice(e.detail.index + 1)) item.remove();
 * });
 * ```
 *
 * Tab goes to the first item in view, and the arrow keys to the others. For a larger path, as
 * the title of a page, set `font-size` and `font-weight` on the bar.
 *
 * It is a navigation landmark: give it an `aria-label` that tells it from others on the page.
 *
 * @slot - The steps of the path, from the first: `win-breadcrumb-bar-item` elements (WinUI's ItemsSource).
 *
 * @csspart items - The row of items.
 * @csspart more - The "..." button with its chevron.
 *
 * @fires {CustomEvent<BreadcrumbBarItemClickDetail>} itemclick - An item was chosen (WinUI's ItemClicked). `detail`: `{ item, index }`. With `preventDefault()` an item with an `href` does not navigate.
 */
export class WinBreadcrumbBar extends WinElement {
  static override styles = [WinElement.styles, breadcrumbButtonStyles, breadcrumbBarStyles];

  static override properties = {
    disabled: { type: Boolean, reflect: true },
    moreLabel: { type: String, attribute: 'more-label' },
    _menuItems: { state: true, attribute: false },
  };

  /** Disables every item. As in WinUI, the last one keeps its color. */
  declare disabled: boolean;
  /** Accessible name of the "..." button. Translate it with the page. */
  declare moreLabel: string;
  /** What the menu shows, the nearest step first. */
  declare private _menuItems: WinBreadcrumbBarItem[];

  /** The items that are not in view. */
  #overflow: WinBreadcrumbBarItem[] = [];
  /** What has focus: an item, the "..." button, or nothing here. */
  #focused: WinBreadcrumbBarItem | 'more' | null = null;
  #observer: ResizeObserver | null = null;
  /** For what an item in the menu becomes: it has no size to observe. */
  readonly #changes = new MutationObserver(() => this.#queue());
  #frame = 0;

  constructor() {
    super();
    this.disabled = false;
    this.moreLabel = 'More';
    this._menuItems = [];
    this.internals.role = 'navigation';
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  /** The items, from the first step of the path to the last. */
  get items(): WinBreadcrumbBarItem[] {
    return [...this.children].filter((el): el is WinBreadcrumbBarItem => el instanceof WinBreadcrumbBarItem);
  }

  get #shown(): WinBreadcrumbBarItem[] {
    return this.items.filter((item) => !item.hidden);
  }

  get #button(): HTMLButtonElement | null {
    return this.renderRoot?.querySelector<HTMLButtonElement>('.more .button') ?? null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.fonts?.addEventListener('loadingdone', this.#queue);
    if (this.hasUpdated) this.#observe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.fonts?.removeEventListener('loadingdone', this.#queue);
    this.#observer?.disconnect();
    this.#changes.disconnect();
    cancelAnimationFrame(this.#frame);
  }

  /** Focus the first item in view. */
  override focus(options?: FocusOptions): void {
    this.#stops()[0]?.focus(options);
  }

  override render() {
    return html`<div class="natural"></div>
      <div part="items" class="items">
        <span part="more" class="more off"
          ><button
            class="button"
            type="button"
            tabindex="-1"
            aria-label=${this.moreLabel}
            aria-haspopup="menu"
            aria-expanded="false"
            ?disabled=${this.disabled}
            @click=${this.#openMenu}
            ><span class="focus-ring"></span>${MORE_GLYPH}</button
          ><span class="chevron" aria-hidden="true"></span></span
        ><slot @slotchange=${this.#onSlotChange}></slot>
      </div>
      <win-menu-flyout
        class="menu"
        placement="bottom"
        label=${this.moreLabel}
        @click=${this.#onMenuClick}
        @open=${this.#onMenuToggle}
        @close=${this.#onMenuToggle}
        >${this._menuItems.map(
          (item) => html`<win-menu-flyout-item ?disabled=${item.isDisabled} .value=${String(this.items.indexOf(item))}
            >${item.label}</win-menu-flyout-item
          >`,
        )}</win-menu-flyout
      >`;
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.#observe();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('disabled')) void this.#arrange();
  }

  // --- Layout ----------------------------------------------------------------------------------

  #observe(): void {
    const row = this.renderRoot.querySelector('.items')!;
    this.#observer ??= new ResizeObserver((entries) => {
      // The row's own width at once, so that a narrower window never shows too many items. What
      // an item's change does to the others waits: they may not change during this callback.
      if (entries.some((e) => e.target === row)) this.#layout();
      else this.#queue();
    });
    this.#observer.observe(row);
    this.#changes.observe(this, {
      subtree: true,
      characterData: true,
      childList: true,
      attributeFilter: ['hidden', 'disabled'],
    });
    void this.#arrange();
  }

  readonly #queue = (): void => {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => this.#layout());
  };

  readonly #onSlotChange = (): void => {
    // Its rows tell the items apart by their places.
    this.#menu?.hide();
    if (this.#observer) this.#observe();
  };

  /** Lay out when the items have rendered. */
  async #arrange(): Promise<void> {
    await Promise.all(this.items.map((item) => item.updateComplete));
    if (!this.isConnected) return;
    for (const item of this.items) this.#observer?.observe(item.content);
    this.#layout();
  }

  /** BreadcrumbLayout: the last item always shows, and before it as many as fit. */
  #layout(): void {
    const row = this.renderRoot.querySelector<HTMLElement>('.items');
    const more = this.renderRoot.querySelector<HTMLElement>('.more');
    const items = this.#shown;
    if (!row || !more || items.some((item) => !item.hasUpdated)) return;
    const { disabled } = this;
    const available = row.getBoundingClientRect().width;
    const placeAll = (first: number): void =>
      items.forEach((item, i) => item.place({ last: i === items.length - 1, overflowed: i < first, disabled }));

    let first = 0;
    let width = 0;
    placeAll(0);
    if (available > 0) {
      row.classList.add('measuring');
      const widths = items.map((item) => item.measure());
      const button = more.getBoundingClientRect().width;
      row.classList.remove('measuring');
      const last = widths.pop() ?? 0;
      const before = widths.reduce((sum, w) => sum + w, 0);
      this.renderRoot.querySelector<HTMLElement>('.natural')!.style.width = `${before + last}px`;
      // Sums of fractions: a hundredth is not a lack of room.
      const room = available + 0.01;
      if (widths.length && before + last > room) {
        width = button + last;
        first = widths.length;
        while (first > 0 && width + widths[first - 1] <= room) width += widths[--first];
      }
    }
    this.#overflow = items.slice(0, first);
    more.classList.toggle('off', first === 0);
    const ringEnd = Math.min(3, Math.max(0, width + 3 - available));
    row.style.setProperty('--_ring-block', first ? '3px' : '0px');
    row.style.setProperty('--_ring-end', first ? `${ringEnd}px` : '0px');
    placeAll(first);
    if (first === 0) this.#menu?.hide();
    this.#keepFocus();
    this.#syncStops();
  }

  // --- Focus -----------------------------------------------------------------------------------

  /** What the arrow keys go through. */
  #stops(): HTMLElement[] {
    if (this.disabled) return [];
    const items = this.#shown.filter((item) => !item.isDisabled && !this.#overflow.includes(item));
    const button = this.#button;
    return this.#overflow.length && button ? [button, ...items] : items;
  }

  #syncStops(): void {
    const stops = this.#stops();
    const focused = this.#focused === 'more' ? this.#button : this.#focused;
    const stop = focused && stops.includes(focused) ? focused : stops[0];
    for (const item of this.items) item.stop = item === stop;
    this.#button?.setAttribute('tabindex', stop === this.#button ? '0' : '-1');
  }

  /** When what had focus is taken out or goes into the menu, focus goes on from the nearest place. */
  #keepFocus(): void {
    if (!this.#focused) return;
    const stops = this.#stops();
    const focused = this.#focused === 'more' ? this.#button : this.#focused;
    if (focused && stops.includes(focused)) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || active === this || active === focused;
    // A step that was taken out was at or behind the place people are at now.
    const next = this.#focused !== 'more' && !this.items.includes(this.#focused) ? stops.at(-1) : stops[0];
    this.#focused = null;
    if (lost) next?.focus({ preventScroll: true });
  }

  readonly #onFocusIn = (e: FocusEvent): void => {
    const path = e.composedPath();
    const item = this.items.find((i) => path.includes(i));
    this.#focused = item ?? (path.includes(this.#button!) ? 'more' : null);
    this.#syncStops();
  };

  readonly #onFocusOut = (e: FocusEvent): void => {
    const left = this.#focused;
    if (e.relatedTarget) {
      this.#focused = null;
      this.#syncStops();
      return;
    }
    // Focus went to nothing. If that is because a step is being taken out, #keepFocus needs to know.
    queueMicrotask(() => {
      if (this.#focused !== left || !left) return;
      const el = left === 'more' ? this : left;
      if (!this.contains(el) || document.activeElement === el) return;
      this.#focused = null;
      this.#syncStops();
    });
  };

  readonly #onKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const stops = this.#stops();
    const path = e.composedPath();
    const at = stops.findIndex((stop) => path.includes(stop));
    if (at < 0) return;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const next = stops[at + ((e.key === 'ArrowRight') !== rtl ? 1 : -1)];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };

  // --- Choosing --------------------------------------------------------------------------------

  get #menu(): WinMenuFlyout | null {
    return this.renderRoot?.querySelector<WinMenuFlyout>('win-menu-flyout') ?? null;
  }

  readonly #onClick = (e: MouseEvent): void => {
    if (e.defaultPrevented) return;
    const path = e.composedPath();
    const { items } = this;
    const index = items.findIndex((i) => path.includes(i));
    if (index < 0) return;
    // As in WinUI the place people are at is no button, but it has the Invoke pattern and keys.
    if (items[index] === this.#shown.at(-1) && e.detail > 0) return;
    const go = this.dispatchEvent(
      new CustomEvent<BreadcrumbBarItemClickDetail>('itemclick', { detail: { item: items[index], index }, cancelable: true }),
    );
    if (!go) e.preventDefault();
  };

  readonly #openMenu = async (): Promise<void> => {
    const menu = this.#menu;
    if (!menu) return;
    if (menu.open) {
      menu.hide();
      return;
    }
    this._menuItems = [...this.#overflow].reverse();
    await this.updateComplete;
    await Promise.all(menu.items.map((i) => (i as unknown as WinElement).updateComplete));
    menu.showAt(this.renderRoot.querySelector('.more'), { placement: 'bottom' });
  };

  readonly #onMenuToggle = (): void => {
    this.#button?.setAttribute('aria-expanded', String(!!this.#menu?.open));
  };

  readonly #onMenuClick = async (e: MouseEvent): Promise<void> => {
    e.stopPropagation();
    const choice = e.composedPath().find((el): el is HTMLElement => (el as Element).localName === 'win-menu-flyout-item');
    const item = choice && this.items[Number((choice as HTMLElement & { value: string }).value)];
    if (!item) return;
    // The menu closes first, and gives focus back to its button.
    const menu = this.#menu;
    menu?.hide();
    await menu?.updateComplete;
    item.click();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-breadcrumb-bar': WinBreadcrumbBar;
  }
}
