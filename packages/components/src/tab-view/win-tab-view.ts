import { html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { sideBearing } from '../base/side-bearing.js';
import { tabStops } from '../base/tab-stops.js';
import { inverted } from '../base/inverted.js';
import { WinElement } from '../base/win-element.js';
import { TabStripDrag } from './tab-strip-drag.js';
import { TabStripScroll } from './tab-strip-scroll.js';
import { tabViewStyles } from './tab-view.styles.js';
import { WinTabViewItem, type TabOwner } from './win-tab-view-item.js';

/** `equal`: all alike, 100 to 240 wide. `size-to-content`: as wide as the title. `compact`: only the selected tab shows its title. */
export type TabViewWidthMode = 'equal' | 'size-to-content' | 'compact';
/** When tabs that are not selected show their close button: `auto` is always, `pointer-over` under the pointer. */
export type TabViewCloseButtonOverlayMode = 'auto' | 'pointer-over';

export interface TabViewSelectionChangedDetail {
  item: WinTabViewItem | null;
  previous: WinTabViewItem | null;
}
export interface TabViewTabCloseRequestedDetail {
  item: WinTabViewItem;
  index: number;
}
export interface TabViewTabReorderDetail {
  item: WinTabViewItem;
  from: number;
  to: number;
}

const GLYPH_CLOSE = '\uE711';
const GLYPH_ADD = '\uE710';
const GLYPH_BACK = '\uEDD9';
const GLYPH_FORWARD = '\uEDDA';

const MIN_WIDTH = 100;
const MAX_WIDTH = 240;

/** The selected tab's feet, from the template's LeftRadiusRenderArc and RightRadiusRenderArc. */
const feet = html`<svg class="foot left" viewBox="0 0 4 4">
    ${svg`<path class="foot-fill" d="M0 4A4 4 0 0 0 4 0V4Z"/><path class="foot-line" d="M4 0C4 1.19469 3.47624 2.26706 2.64582 3H0C1.65685 3 3 1.65685 3 0H4Z"/>`}</svg
  ><svg class="foot right" viewBox="0 0 4 4">
    ${svg`<path class="foot-fill" d="M4 4A4 4 0 0 1 0 0V4Z"/><path class="foot-line" d="M0 0C0 1.19469 0.523755 2.26706 1.35418 3H4C2.34315 3 1 1.65685 1 0H0Z"/>`}
  </svg>`;

let nextId = 0;
const ids = new WeakMap<WinTabViewItem, string>();
const idOf = (item: WinTabViewItem): string => {
  let id = ids.get(item);
  if (!id) ids.set(item, (id = String(++nextId)));
  return id;
};

/**
 * A WinUI TabView: a strip of tabs, as in a browser or an editor, and the selected tab's
 * page under it.
 *
 * @summary Tabs for documents and pages that people open, close and rearrange. Matches WinUI's TabView.
 *
 * ```html
 * <win-tab-view>
 *   <win-tab-view-item header="Home" icon="&#xE80F;">The page</win-tab-view-item>
 *   <win-tab-view-item header="Document 1" icon="&#xE8A5;">Another page</win-tab-view-item>
 * </win-tab-view>
 * ```
 *
 * As in WinUI the list of tabs is yours. The add button fires `addtabbuttonclick` and the
 * close buttons `tabcloserequested`, and nothing happens until you add or remove an element:
 *
 * ```js
 * view.addEventListener('tabcloserequested', (e) => e.detail.item.remove());
 * ```
 *
 * Dragging a tab, or Alt+Shift+Left and Right on it, does move its element. If a framework
 * renders the tabs from a list, cancel `tabreorder` and reorder the list instead.
 *
 * Arrow keys move between the tabs, their close buttons and the add button, and Space or
 * Enter selects. Ctrl+Tab, Ctrl+Shift+Tab and Ctrl+F4 work where the page gets them: an
 * installed app or a WebView does, while browsers keep them for their own tabs.
 *
 * The view is as tall as its page unless you give it a height, which the page then fills.
 *
 * @slot - The tabs: `win-tab-view-item` elements (WinUI's TabItems).
 * @slot tab-strip-header - Before the tabs (WinUI's TabStripHeader).
 * @slot tab-strip-footer - After the add button, filling the strip (WinUI's TabStripFooter).
 *
 * @csspart strip - The tab strip.
 * @csspart tab - A tab. The selected one is also `selected-tab`.
 * @csspart close-button - A tab's close button.
 * @csspart add-button - The add button.
 * @csspart content - The box of the selected tab's page.
 *
 * @fires {CustomEvent<TabViewSelectionChangedDetail>} selectionchanged - Another tab is selected. `detail`: `{ item, previous }`.
 * @fires addtabbuttonclick - The add button was clicked.
 * @fires {CustomEvent<TabViewTabCloseRequestedDetail>} tabcloserequested - A tab asks to be closed. `detail`: `{ item, index }`. The item fires `closerequested` after it.
 * @fires {CustomEvent<TabViewTabReorderDetail>} tabreorder - A tab is about to move to another place. `detail`: `{ item, from, to }`. Cancelable, to reorder a list of your own.
 */
export class WinTabView extends WinElement implements TabOwner {
  static override styles = [WinElement.styles, tabViewStyles];

  static override properties = {
    selectedIndex: { type: Number, attribute: 'selected-index', reflect: true },
    tabWidthMode: { type: String, attribute: 'tab-width-mode', reflect: true },
    closeButtonOverlayMode: { type: String, attribute: 'close-button-overlay-mode', reflect: true },
    addTabButtonVisible: { attribute: 'no-add-tab-button', converter: inverted, reflect: true },
    canReorderTabs: { attribute: 'no-reorder', converter: inverted, reflect: true },
    label: { type: String, reflect: true },
    addLabel: { type: String, attribute: 'add-label' },
    addTooltip: { type: String, attribute: 'add-tooltip' },
    addedLabel: { type: String, attribute: 'added-label' },
    closeLabel: { type: String, attribute: 'close-label' },
    closeTooltip: { type: String, attribute: 'close-tooltip' },
    closeSelectedTooltip: { type: String, attribute: 'close-selected-tooltip' },
    scrollBackLabel: { type: String, attribute: 'scroll-back-label' },
    scrollForwardLabel: { type: String, attribute: 'scroll-forward-label' },
    _held: { state: true },
    _dragged: { state: true },
    _status: { state: true },
  };

  /** Index of the selected tab; -1 for none. */
  declare selectedIndex: number;
  /** `equal` (default), `size-to-content` or `compact` (WinUI's TabWidthMode). */
  declare tabWidthMode: TabViewWidthMode;
  /** Which tabs show a close button: all with `auto` (default); with `pointer-over` the selected one and the one under the pointer. */
  declare closeButtonOverlayMode: TabViewCloseButtonOverlayMode;
  /** Whether there is an add button (WinUI's IsAddTabButtonVisible). `no-add-tab-button` hides it. */
  declare addTabButtonVisible: boolean;
  /** Whether tabs can be dragged to another place (WinUI's CanReorderTabs). `no-reorder` turns it off. */
  declare canReorderTabs: boolean;
  /** Accessible name of the list of tabs. */
  declare label: string | undefined;
  /** Accessible name of the add button. */
  declare addLabel: string;
  /** The add button's tooltip. */
  declare addTooltip: string;
  /** What a screen reader announces once the add button has added a tab. */
  declare addedLabel: string;
  /** Accessible name of the close buttons, before the tab's title. */
  declare closeLabel: string;
  /** The close buttons' tooltip. */
  declare closeTooltip: string;
  /** The selected tab's close button's tooltip. */
  declare closeSelectedTooltip: string;
  /** Name and tooltip of the button that scrolls towards the first tab. */
  declare scrollBackLabel: string;
  /** Name and tooltip of the button that scrolls towards the last tab. */
  declare scrollForwardLabel: string;
  /** Width the tabs keep while the pointer is closing them, so that the next close button comes under it. */
  declare private _held: number | null;
  declare private _dragged: number | null;
  declare private _status: string;

  #items: WinTabViewItem[] = [];
  #selected: WinTabViewItem | null = null;
  /** An index set before there was a tab for it. */
  #wanted: number | null = null;
  /** The selection to report, and what it was. */
  #previous: WinTabViewItem | null | undefined;
  /** The tab that has the strip's Tab stop. */
  #current: WinTabViewItem | null = null;
  /** Whether the first selected tab was brought into view. */
  #revealed = false;
  #pointerInside = false;
  #adding = false;
  /** Where focus goes after this update. */
  #focusNext: 'tab' | 'page' | null = null;
  #focusItem: WinTabViewItem | null = null;
  /** The tab whose close was asked for while focus was in its page. */
  #closing: WinTabViewItem | null = null;
  #scroll = new TabStripScroll(this);
  #drag = new TabStripDrag({
    tabs: () => this.#tabBoxes,
    scroller: () => this.renderRoot.querySelector<HTMLElement>('.scroller'),
    dragging: (index) => (this._dragged = index),
    drop: (from, to) => this.#move(from, to),
  });

  constructor() {
    super();
    this.selectedIndex = 0;
    this.tabWidthMode = 'equal';
    this.closeButtonOverlayMode = 'auto';
    this.addTabButtonVisible = true;
    this.canReorderTabs = true;
    this.label = undefined;
    this.addLabel = 'Add New Tab';
    this.addTooltip = 'Add new tab';
    this.addedLabel = 'New tab added.';
    this.closeLabel = 'Close Tab';
    this.closeTooltip = 'Close tab';
    this.closeSelectedTooltip = 'Close tab (Ctrl+F4)';
    this.scrollBackLabel = 'Scroll tab list backward';
    this.scrollForwardLabel = 'Scroll tab list forward';
    this._held = null;
    this._dragged = null;
    this._status = '';
    this.addEventListener('keydown', this.#onHostKeyDown);
  }

  /** The tabs, in order (WinUI's TabItems). */
  get items(): WinTabViewItem[] {
    return [...this.children].filter((el): el is WinTabViewItem => el instanceof WinTabViewItem && !el.slot);
  }

  /** The selected tab. */
  get selectedItem(): WinTabViewItem | null {
    return this.#selected;
  }
  set selectedItem(item: WinTabViewItem | null) {
    this.selectedIndex = item ? this.items.indexOf(item) : -1;
  }

  /** Focus the selected tab. */
  override focus(options?: FocusOptions): void {
    if (this.#current) this.#tabOf(this.#current)?.focus(options);
    else this.#addButton?.focus(options);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#drag.cancel();
    this.#pointerInside = false;
    this._held = null;
  }

  // --- From the tabs ---------------------------------------------------------------------

  /** @internal */
  tabChanged(_item: WinTabViewItem): void {
    this.requestUpdate();
  }

  /** @internal */
  closeTab(item: WinTabViewItem): void {
    const index = this.#items.indexOf(item);
    if (index < 0) return;
    this.#closing = item.matches(':focus-within') ? item : null;
    const detail: TabViewTabCloseRequestedDetail = { item, index };
    this.dispatchEvent(new CustomEvent('tabcloserequested', { detail }));
    item.dispatchEvent(new Event('closerequested'));
  }

  // --- Parts -----------------------------------------------------------------------------

  get #tabBoxes(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('.item')];
  }
  get #addButton(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.add') ?? null;
  }
  #tabOf(item: WinTabViewItem): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(`#tab-${idOf(item)}`) ?? null;
  }
  #closeOf(item: WinTabViewItem): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(`#close-${idOf(item)}`) ?? null;
  }
  /** The tab that has focus, on itself or on its close button. */
  get #focused(): WinTabViewItem | null {
    const id = (this.renderRoot as ShadowRoot | undefined)?.activeElement?.id.match(/^(?:tab|close)-(\d+)$/)?.[1];
    return (id && this.#items.find((item) => idOf(item) === id)) || null;
  }

  // --- Update ----------------------------------------------------------------------------

  protected override willUpdate(changed: PropertyValues): void {
    const before = this.#items;
    const items = this.items;
    const focused = this.#focused;
    const previous = this.#selected;
    this.#items = items;

    this.#resolveSelection(changed.has('selectedIndex'), before);
    const selected = this.#selected;
    this.selectedIndex = this.#wanted ?? (selected ? items.indexOf(selected) : -1);
    for (const item of items) item.selected = item === selected;
    if (previous && previous !== selected && !items.includes(previous)) previous.selected = false;

    if (selected !== previous && this.hasUpdated) {
      this.#previous = previous;
      // Focus in the page that goes away moves to the page that comes.
      if (previous?.matches(':focus-within')) this.#focusPage(selected);
    }

    const gone = before.filter((item) => !items.includes(item));
    if (gone.length) {
      if (focused && gone.includes(focused)) {
        // To the next tab that takes it, else the one before, else the add button.
        this.#focusNext = 'tab';
        this.#focusItem = this.#replacement(before, focused);
      } else if (this.#closing && gone.includes(this.#closing)) {
        this.#focusPage(selected);
      }
    }
    if (this.#closing && !items.includes(this.#closing)) this.#closing = null;

    const added = items.some((item) => !before.includes(item));
    if (added || !gone.length) {
      if (added) this._held = null;
    } else if (this.#pointerInside && this.tabWidthMode === 'equal' && items.length) {
      // The tabs keep their width until the pointer leaves. When the last one was closed
      // they share the width that all of them took.
      const width = this.#tabBoxes[0]?.getBoundingClientRect().width ?? MAX_WIDTH;
      const lastGone = !items.includes(before[before.length - 1]);
      const shared = (width * before.length) / items.length;
      this._held = lastGone ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, shared)) : width;
    }
    if (this.#adding && added) {
      this.#adding = false;
      this._status = this.addedLabel;
    }

    if (!focused || !items.includes(focused))
      this.#current = selected && !selected.disabled ? selected : (items.find((item) => !item.disabled) ?? null);
    else this.#current = focused;
    if (this.#drag.active && (gone.length || added)) this.#drag.cancel();
  }

  #focusPage(selected: WinTabViewItem | null): void {
    this.#focusNext = 'page';
    this.#focusItem = selected;
  }

  /** The tab to go to when `gone` is gone: what is now in its place, skipping disabled tabs, or one before it. */
  #replacement(before: WinTabViewItem[], gone: WinTabViewItem): WinTabViewItem | null {
    const left = (item: WinTabViewItem): boolean => this.#items.includes(item) && !item.disabled && !item.hidden;
    const at = before.indexOf(gone);
    return before.slice(at + 1).find(left) ?? before.slice(0, at).reverse().find(left) ?? null;
  }

  #resolveSelection(indexSet: boolean, before: WinTabViewItem[]): void {
    const items = this.#items;
    const previous = this.#selected;
    if (indexSet) this.#wanted = this.selectedIndex;
    if (!this.hasUpdated || indexSet || this.#wanted !== null) {
      // A `selected` attribute in the markup counts for more than the default index.
      const marked = !indexSet || !this.hasUpdated ? items.find((item) => item.selected && item !== previous) : undefined;
      if (marked || this.#wanted === null || this.#wanted < 0 || items[this.#wanted]) {
        this.#selected = marked ?? items[this.#wanted ?? -1] ?? null;
        this.#wanted = null;
        return;
      }
    }
    const turnedOn = items.find((item) => item.selected && item !== previous);
    if (turnedOn) {
      this.#selected = turnedOn;
      this.#wanted = null;
    } else if (previous && !items.includes(previous)) {
      this.#selected = this.#replacement(before, previous);
      // All tabs are gone: select the first one that comes.
      if (!items.length) this.#wanted = 0;
    } else if (previous && !previous.selected) {
      this.#selected = null;
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    for (const item of this.#items) {
      const tab = this.#tabOf(item) as (HTMLElement & { ariaControlsElements?: Element[] }) | null;
      if (tab && 'ariaControlsElements' in tab) tab.ariaControlsElements = [item];
    }
    this.#trimTitles();

    const next = this.#focusNext;
    const item = this.#focusItem;
    this.#focusNext = null;
    this.#focusItem = null;
    if (next) {
      // The page shows with its own next update, after this one.
      if (next === 'page' && item) void item.updateComplete.then(() => this.#focusInto(item));
      else (item ? this.#tabOf(item) : this.#addButton)?.focus({ preventScroll: true });
    }

    const first = this.#revealed ? null : this.#selected;
    if (first) {
      this.#revealed = true;
      // After the update that the scroll buttons come with.
      void this.updateComplete.then(() => {
        const tab = this.#tabOf(first);
        if (tab) this.#scroll.reveal(tab, true);
      });
    }

    const previous = this.#previous;
    this.#previous = undefined;
    if (previous !== undefined) {
      const selected = this.#selected;
      const tab = selected && this.#tabOf(selected);
      if (tab) this.#scroll.reveal(tab);
      const detail: TabViewSelectionChangedDetail = { item: selected, previous };
      this.dispatchEvent(new CustomEvent('selectionchanged', { detail }));
    }
  }

  /** OpticalMarginAlignment TrimSideBearings: the ink of a title starts where its box does. */
  #trimTitles(): void {
    const rtl = getComputedStyle(this).direction === 'rtl';
    for (const item of this.#items) {
      const text = this.#tabOf(item)?.querySelector<HTMLElement>('.text');
      if (text)
        text.style.setProperty('--_bearing', `${rtl || item.headerSlot ? 0 : sideBearing([...item.header][0], text)}px`);
    }
  }

  #focusInto(item: WinTabViewItem): void {
    if (!item.selected) return;
    (tabStops(item)[0] ?? this.#tabOf(item))?.focus();
  }

  // --- Input -----------------------------------------------------------------------------

  #select(item: WinTabViewItem): void {
    if (!item.disabled) item.selected = true;
    this.requestUpdate();
  }

  #onTabPointerDown(e: PointerEvent, item: WinTabViewItem, index: number): void {
    if (e.button !== 0 || item.disabled) return;
    if (e.pointerType !== 'touch') this.#select(item);
    if (this.canReorderTabs && this.#items.length > 1) this.#drag.press(e, index);
  }

  // The browser would start to scroll with the middle button.
  #onTabMouseDown(e: MouseEvent): void {
    if (e.button === 1) e.preventDefault();
  }

  #onTabAuxClick(e: MouseEvent, item: WinTabViewItem): void {
    if (e.button === 1 && item.closable && !item.disabled) this.closeTab(item);
  }

  #onStripEnter = (e: PointerEvent): void => {
    this.#pointerInside = e.pointerType === 'mouse';
  };
  #onStripLeave = (): void => {
    this.#pointerInside = false;
    this._held = null;
  };

  #onAdd = (): void => {
    this.#adding = true;
    this._status = '';
    this.dispatchEvent(new Event('addtabbuttonclick'));
  };

  /** What the arrow keys visit: each tab, its close button, and the add button. */
  #arrowStops(): HTMLElement[] {
    const stops: (HTMLElement | null)[] = [];
    for (const item of this.#items) {
      if (item.disabled) continue;
      stops.push(this.#tabOf(item));
      if (item.closable) stops.push(this.#closeOf(item));
    }
    stops.push(this.#addButton);
    return stops.filter((el): el is HTMLElement => !!el);
  }

  #onStripKeyDown = (e: KeyboardEvent): void => {
    const active = (this.renderRoot as ShadowRoot).activeElement as HTMLElement | null;
    if (!active || e.defaultPrevented || e.ctrlKey || e.metaKey) return;
    const item = this.#focused;
    const onTab = item && active === this.#tabOf(item);
    const rtl = getComputedStyle(this).direction === 'rtl';
    const step = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? 1 : e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0;

    if (e.altKey) {
      if (!step || !e.shiftKey || !onTab || !this.canReorderTabs) return;
      e.preventDefault();
      const from = this.#items.indexOf(item);
      const to = from + step;
      if (to < 0 || to >= this.#items.length) return;
      this.#move(from, to);
      return;
    }
    if (e.shiftKey && !step) return;
    if (step) {
      const stops = this.#arrowStops();
      const at = stops.indexOf(active);
      if (at < 0) return;
      e.preventDefault();
      this.#focusStop(stops[(at + step + stops.length) % stops.length]);
    } else if (e.key === 'Home' || e.key === 'End') {
      const enabled = this.#items.filter((it) => !it.disabled);
      const target = enabled[e.key === 'Home' ? 0 : enabled.length - 1];
      if (!target) return;
      e.preventDefault();
      this.#focusStop(this.#tabOf(target)!);
    } else if ((e.key === ' ' || e.key === 'Enter') && onTab) {
      e.preventDefault();
      this.#select(item);
    }
  };

  #focusStop(stop: HTMLElement): void {
    stop.focus({ preventScroll: true });
    const box = stop.closest<HTMLElement>('.item');
    if (box) this.#scroll.reveal(box);
  }

  #onHostKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || !e.ctrlKey || e.altKey || e.metaKey) return;
    const selected = this.#selected;
    if (e.key === 'F4' && !e.shiftKey) {
      if (!selected?.closable) return;
      e.preventDefault();
      this.closeTab(selected);
    } else if (e.key === 'Tab') {
      const items = this.#items;
      const step = e.shiftKey ? items.length - 1 : 1;
      let at = selected ? items.indexOf(selected) : e.shiftKey ? 0 : -1;
      for (let i = 0; i < items.length; i++) {
        at = (at + step + items.length) % items.length;
        if (items[at].disabled) continue;
        if (items[at] === selected) return;
        e.preventDefault();
        this.#select(items[at]);
        return;
      }
    }
  };

  #onStripFocus = (): void => {
    if (this.#focused !== this.#current) this.requestUpdate();
  };

  /** Move a tab, unless the page does it itself. */
  #move(from: number, to: number): void {
    const items = this.#items;
    const item = items[from];
    if (!item || from === to) return;
    // Moving an element takes its focus.
    const focused = this.#focused === item;
    const detail: TabViewTabReorderDetail = { item, from, to };
    if (this.dispatchEvent(new CustomEvent('tabreorder', { detail, cancelable: true }))) {
      const before = to > from ? items[to].nextSibling : items[to];
      const parent = this as HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void };
      // Keeps the state of the page (a video, a frame, a scroll position) where it exists.
      if (parent.moveBefore && item.isConnected) parent.moveBefore(item, before);
      else this.insertBefore(item, before);
    }
    if (focused) {
      requestAnimationFrame(() => {
        const tab = this.#tabOf(item);
        if (!tab) return;
        if (this.#focused !== item) tab.focus({ preventScroll: true });
        if (!this.#drag.active) this.#scroll.reveal(tab);
      });
    }
  }

  // --- Render ----------------------------------------------------------------------------

  override render() {
    const items = this.#items;
    const at = this.#selected ? items.indexOf(this.#selected) : -1;
    const { _held: held, tabWidthMode: mode } = this;
    const scroll = this.#scroll;
    const tabs = [
      'tabs',
      mode === 'size-to-content' ? 'natural' : mode === 'compact' ? 'compact' : 'equal',
      held !== null ? 'held' : '',
      this.closeButtonOverlayMode === 'pointer-over' ? 'overlay' : '',
      this._dragged !== null ? 'reordering' : '',
    ];
    return html`<div
        part="strip"
        class="strip"
        @pointerenter=${this.#onStripEnter}
        @pointerleave=${this.#onStripLeave}
      >
        <div class="start line"><slot name="tab-strip-header"></slot></div>
        <div class="list" @keydown=${this.#onStripKeyDown} @focusin=${this.#onStripFocus} @focusout=${this.#onStripFocus}>
          ${scroll.overflowing ? this.#renderScrollButton(-1) : html`<div class="gap line"></div>`}
          <div class="scroller">
            <div class=${tabs.filter(Boolean).join(' ')} style=${held !== null ? `--_held: ${held}px` : nothing}>
              <div
                class="tablist"
                role="tablist"
                aria-label=${this.label || nothing}
                aria-owns=${items.map((item) => `tab-${idOf(item)}`).join(' ') || nothing}
              ></div>
              <div class="edge line ${at === 0 ? 'before-selected' : ''}"></div>
              ${repeat(items, idOf, (item, i) => this.#renderTab(item, i, at))}
              <div class="edge line ${at >= 0 && at === items.length - 1 ? 'after-selected' : ''}"></div>
            </div>
          </div>
          ${scroll.overflowing ? this.#renderScrollButton(1) : nothing}
        </div>
        ${this.addTabButtonVisible
          ? html`<div class="button-box add-box line" @keydown=${this.#onStripKeyDown}>
              <button
                part="add-button"
                class="button add"
                id="add"
                type="button"
                aria-label=${this.addLabel}
                @click=${this.#onAdd}
              >
                ${GLYPH_ADD}</button
              >${this.addTooltip ? html`<win-tooltip for="add">${this.addTooltip}</win-tooltip>` : nothing}
            </div>`
          : nothing}
        <div class="end line"><slot name="tab-strip-footer"></slot></div>
        <div class="status" role="status">${this._status}</div>
      </div>
      <div part="content" class="content"><slot @slotchange=${() => this.requestUpdate()}></slot></div>`;
  }

  #renderTab(item: WinTabViewItem, i: number, at: number): TemplateResult {
    const id = idOf(item);
    const { header, disabled } = item;
    const selected = i === at;
    const dragged = this._dragged === i;
    const classes = [
      'item line',
      selected ? 'selected' : '',
      at >= 0 && i === at - 1 ? 'before-selected' : '',
      at >= 0 && i === at + 1 ? 'after-selected' : '',
      disabled ? 'disabled' : '',
      dragged ? 'dragged' : '',
    ];
    const compact = this.tabWidthMode === 'compact' && !selected;
    const tooltip = item.tooltip ?? header;
    const closeTooltip = selected ? this.closeSelectedTooltip : this.closeTooltip;
    return html`<div class=${classes.filter(Boolean).join(' ')} ?hidden=${item.hidden}>
      ${selected ? html`<div class="shape">${feet}</div>` : nothing}
      <div class="separator"></div>
      <div
        part="tab ${selected ? 'selected-tab' : ''}"
        class="tab"
        id="tab-${id}"
        role="tab"
        tabindex=${disabled ? nothing : item === this.#current ? 0 : -1}
        aria-selected=${selected ? 'true' : 'false'}
        aria-disabled=${disabled ? 'true' : nothing}
        aria-label=${header || nothing}
        @click=${() => this.#select(item)}
        @pointerdown=${(e: PointerEvent) => this.#onTabPointerDown(e, item, i)}
        @mousedown=${this.#onTabMouseDown}
        @auxclick=${(e: MouseEvent) => this.#onTabAuxClick(e, item)}
      >
        ${this.#renderIcon(item, compact)}
        <span class="text">${item.headerSlot ? html`<slot name=${item.headerSlot}>${header}</slot>` : header}</span>
      </div>
      ${item.closable
        ? html`<button
              part="close-button"
              class="button close"
              id="close-${id}"
              type="button"
              tabindex="-1"
              aria-label="${this.closeLabel} ${header}"
              ?disabled=${disabled}
              @click=${() => this.closeTab(item)}
            >
              ${GLYPH_CLOSE}</button
            >${closeTooltip ? html`<win-tooltip for="close-${id}">${closeTooltip}</win-tooltip>` : nothing}`
        : nothing}
      ${tooltip ? html`<win-tooltip for="tab-${id}">${tooltip}</win-tooltip>` : nothing}
    </div>`;
  }

  /** The icon; a compact tab keeps room for it even when there is none. */
  #renderIcon(item: WinTabViewItem, compact: boolean): TemplateResult | typeof nothing {
    const { icon, iconSrc, iconSlot } = item;
    const own = iconSrc ? html`<img src=${iconSrc} alt="" draggable="false" />` : icon;
    if (!own && !iconSlot && !compact) return nothing;
    return html`<span class="icon" aria-hidden="true"
      >${iconSlot ? html`<slot name=${iconSlot}>${own}</slot>` : (own ?? nothing)}</span
    >`;
  }

  #renderScrollButton(direction: -1 | 1): TemplateResult {
    const back = direction < 0;
    const label = back ? this.scrollBackLabel : this.scrollForwardLabel;
    const id = back ? 'back' : 'forward';
    const scroll = this.#scroll;
    return html`<div class="button-box ${id}-box line">
      <button
        class="button scroll"
        id=${id}
        type="button"
        tabindex="-1"
        aria-label=${label}
        ?disabled=${back ? !scroll.canGoBack : !scroll.canGoForward}
        @pointerdown=${(e: PointerEvent) => scroll.hold(e, direction)}
        @pointerleave=${scroll.stop}
        @click=${(e: MouseEvent) => scroll.click(e, direction)}
      >
        <span>${back ? GLYPH_BACK : GLYPH_FORWARD}</span></button
      >${label ? html`<win-tooltip for=${id}>${label}</win-tooltip>` : nothing}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-tab-view': WinTabView;
  }
}
