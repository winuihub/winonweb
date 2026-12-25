import { css, html, type PropertyValues, type TemplateResult } from 'lit';
import { inverted } from '../base/inverted.js';
import { LayoutRounding } from '../base/layout-rounding.js';
import { WinElement } from '../base/win-element.js';
import { ListItemBase, type ListItemOwner, type ListItemPlace } from './list-item-base.js';
import { LEAVING, ListMotion } from './list-motion.js';
import { ListGroupBase, type ListGroupOwner } from './list-group-base.js';

export type ListViewSelectionMode = 'none' | 'single' | 'multiple' | 'extended';

export interface ListSelectionChangedDetail<Item> {
  /** The selected item: the first one if there are several. */
  item: Item | null;
  previous: Item | null;
  /** What has been selected, and what no longer is. */
  added: Item[];
  removed: Item[];
}

export interface ListItemClickDetail<Item> {
  item: Item;
}

/** The room around an item that gets focus from the keyboard (BringIntoViewHandler.cpp). */
const FOCUS_ROOM = 20;

/**
 * WinUI DefaultListViewStyle and GridView's (generic.xaml, WinAppSDK WinUI 2.3.9): no background, border or
 * padding of its own, and one ScrollViewer with the header, the items and the footer.
 */
const listStyles = css`
  :host {
    display: flex;
    flex-direction: column;
    position: relative;
  }
  .scroller {
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden auto;
    border-radius: inherit;
    outline: none;
  }
  .items {
    display: flex;
    flex-direction: column;
    position: relative;
  }
  .scroller.changing {
    overflow-anchor: none;
  }
  /* Rows on their way up from below a list that does not scroll. */
  .scroller.moving {
    overflow: visible;
  }
  ::slotted([slot='win-leaving']) {
    position: absolute !important;
    inset-inline: 0;
    margin: 0 !important;
    pointer-events: none;
  }
  .header,
  .footer {
    line-height: var(--win-text-block-line-height, 1.330078);
  }
`;

/**
 * What WinUI's ListViewBase is: the selection, focus and scrolling of ListView and GridView, which
 * differ in how they lay out their items and in what the arrow keys do.
 */
export abstract class ListViewBase<Item extends ListItemBase, Group extends ListGroupBase<Item>>
  extends WinElement
  implements ListItemOwner, ListGroupOwner
{
  static override styles = [WinElement.styles, listStyles];

  static override properties = {
    selectionMode: { type: String, attribute: 'selection-mode', reflect: true },
    selectedIndex: { type: Number, attribute: 'selected-index', reflect: true },
    itemClickEnabled: { type: Boolean, attribute: 'item-click-enabled', reflect: true },
    checkBoxesVisible: { attribute: 'no-check-boxes', converter: inverted, reflect: true },
    selectionFollowsFocus: { attribute: 'no-selection-follows-focus', converter: inverted, reflect: true },
    itemTransitions: { attribute: 'no-item-transitions', converter: inverted, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** `single` (default), `multiple` (with check boxes), `extended` (with Ctrl and Shift) or `none`. */
  declare selectionMode: ListViewSelectionMode | undefined;
  /** Index of the selected item, the first one if there are several; -1 (default) for none. Setting it selects only that item. */
  declare selectedIndex: number;
  /** Clicking an item fires `itemclick` (WinUI's IsItemClickEnabled). */
  declare itemClickEnabled: boolean;
  /** Whether `selection-mode="multiple"` has check boxes (WinUI's IsMultiSelectCheckBoxEnabled). Default true; the `no-check-boxes` attribute removes them. */
  declare checkBoxesVisible: boolean;
  /** Whether the arrow keys select in the single mode (WinUI's SingleSelectionFollowsFocus). Default true; the `no-selection-follows-focus` attribute turns it off. */
  declare selectionFollowsFocus: boolean;
  /** Whether items move when others are added or removed (WinUI's ItemContainerTransitions). Default true; the `no-item-transitions` attribute turns it off. */
  declare itemTransitions: boolean;
  /** Disables all items. */
  declare disabled: boolean;

  /** The classes of the items and the groups. */
  protected abstract readonly itemType: abstract new () => Item;
  protected abstract readonly groupType: abstract new () => Group;
  /** Whether the items are in rows, as in a grid. */
  protected readonly inRows: boolean = false;
  /** How far the scroller goes on above the list, to have room for a focus ring outside the items. */
  protected readonly roomAbove: number = 0;

  /** Where an arrow key goes from an item, or null when it is not for the list. `items` are those that take focus. */
  protected abstract arrow(key: string, item: Item, items: Item[]): Item | null;

  #items: Item[] = [];
  #groups: Group[] = [];
  /** The selected items, in the order of the list. */
  #selection: Item[] = [];
  /** An index set before there was an item for it. */
  #wanted: number | null = null;
  /** The selection as it was before a change that is still to be reported. */
  #before: Item[] | null = null;
  /** Where a range starts. */
  #anchor: Item | null = null;
  /** The item that has focus or had it last, and where it was. */
  #current: Item | null = null;
  #currentIndex = -1;
  #hasFocus = false;
  readonly #motion: ListMotion;
  /** What all items have in common. */
  #usual: ListItemPlace | undefined;

  constructor() {
    super();
    this.selectionMode = undefined;
    this.selectedIndex = -1;
    this.itemClickEnabled = false;
    this.checkBoxesVisible = true;
    this.selectionFollowsFocus = true;
    this.itemTransitions = true;
    this.disabled = false;
    const list = this;
    this.#motion = new ListMotion({
      get scroller() {
        return list.#scroller!;
      },
      get holder() {
        return list.renderRoot.querySelector<HTMLElement>('.items')!;
      },
      get rows() {
        return list.#rows;
      },
      get grid() {
        return list.inRows;
      },
      copy: (row) => this.#copyOf(row),
    });
    const parts = '.header, .footer';
    new LayoutRounding(this, parts, { heights: parts });
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  // --- Items and selection -------------------------------------------------------------------

  /** The items and groups, without the copies of those that are leaving. */
  get #rows(): (Item | Group)[] {
    return [...this.children].filter(
      (el): el is Item | Group => (el instanceof this.itemType || el instanceof this.groupType) && el.slot !== LEAVING,
    );
  }

  /** The items, in order, those in groups too. */
  get items(): Item[] {
    return this.#rows.flatMap((el) => (el instanceof this.itemType ? [el] : (el as Group).items));
  }

  /** The selected item, the first one if there are several. */
  get selectedItem(): Item | null {
    return this.#selection[0] ?? null;
  }
  set selectedItem(item: Item | null) {
    this.selectedIndex = item ? this.items.indexOf(item) : -1;
  }

  /** All selected items, in the order of the list. */
  get selectedItems(): Item[] {
    return [...this.#selection];
  }

  /** Select every item that is not disabled, in the multiple and the extended mode. */
  selectAll(): void {
    if (this.#selectsMany) for (const item of this.items) if (!item.disabled) item.selected = true;
  }

  /** Select nothing. */
  deselectAll(): void {
    for (const item of this.items) item.selected = false;
  }

  /** Focus the item where Tab stops: the selected one, the one that had focus last, or the first. */
  override focus(options?: FocusOptions): void {
    this.#items = this.items;
    this.#tabStop?.focus(options);
  }

  /** @internal */
  itemChanged(_item: ListItemBase): void {
    this.requestUpdate();
  }

  /** @internal */
  itemsChanged(): void {
    this.requestUpdate();
  }

  get #mode(): ListViewSelectionMode {
    const mode = this.selectionMode;
    return mode === 'none' || mode === 'multiple' || mode === 'extended' ? mode : 'single';
  }

  get #selectsMany(): boolean {
    return this.#mode === 'multiple' || this.#mode === 'extended';
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const items = (this.#items = this.items);
    const known = new Set(items);
    const before = this.#selection;
    const now = (this.#selection = this.#resolveSelection(changed));
    this.selectedIndex = this.#wanted ?? (now.length ? items.indexOf(now[0]) : -1);
    const selected = new Set(now);
    for (const item of items) item.selected = selected.has(item);
    for (const item of before)
      if (!known.has(item)) {
        item.selected = false;
        item.place(null);
      }
    const same = now.length === before.length && now.every((item, i) => item === before[i]);
    if (!same && this.hasUpdated) this.#before ??= before;

    if (this.#anchor && !known.has(this.#anchor)) this.#anchor = null;
    const mode = this.#mode;
    const stop = this.#tabStop;
    const common = {
      disabled: this.disabled,
      interactive: mode !== 'none' || this.itemClickEnabled,
      mark: mode === 'multiple' ? (this.checkBoxesVisible ? 'check-box' : 'none') : mode === 'none' ? 'none' : 'indicator',
      selectable: mode !== 'none',
    } as const;
    const usual = (this.#usual = { ...common, tabStop: false });
    for (const item of items) item.place(this, item === stop ? { ...common, tabStop: true } : usual);
    const groups = this.#rows.filter((el): el is Group => el instanceof this.groupType);
    for (const group of this.#groups) if (!groups.includes(group)) group.place(null);
    for (const group of (this.#groups = groups)) group.place(this);
  }

  #resolveSelection(changed: PropertyValues): Item[] {
    if (this.#mode === 'none') {
      this.#wanted = null;
      return [];
    }
    const items = this.#items;
    const set = changed.has('selectedIndex');
    if (set) this.#wanted = this.selectedIndex;
    const marked = items.filter((item) => item.selected);
    const before = new Set(this.#selection);
    const added = marked.filter((item) => !before.has(item));
    // An item's `selected` in the first markup counts for more than an index.
    if (added.length && !(set && this.hasUpdated)) {
      this.#wanted = null;
      return this.#selectsMany ? marked : added.slice(0, 1);
    }
    if (this.#wanted !== null) {
      // An index past the end waits for its item.
      const item = items[this.#wanted];
      if (item || this.#wanted < 0) this.#wanted = null;
      return item ? [item] : [];
    }
    return this.#selectsMany ? marked : marked.slice(0, 1);
  }

  override render() {
    return html`<div part="scroller" class="scroller" tabindex="-1" @scroll=${this.#onScroll}>${this.renderContent()}</div>`;
  }

  /** What scrolls: the header, the items and the footer. */
  protected renderContent(): TemplateResult {
    return html`<div class="header"><slot name="header"></slot></div>
      <div part="items" class="items"><slot @slotchange=${this.itemsChanged}></slot><slot name="win-leaving"></slot></div>
      <div class="footer"><slot name="footer"></slot></div>`;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.#motion.connect();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#motion.disconnect();
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.#motion.connect();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    // While the page is still being read, its items come in one by one.
    this.#motion.update(this.itemTransitions && document.readyState !== 'loading');
    const mode = this.#mode;
    this.internals.role = mode === 'none' && !this.itemClickEnabled ? 'list' : 'listbox';
    this.internals.ariaMultiSelectable = this.#selectsMany ? 'true' : null;
    this.internals.ariaDisabled = this.disabled ? 'true' : null;
    this.#cover();
    this.#keepFocus();
    const before = this.#before;
    if (!before) return;
    this.#before = null;
    const now = this.#selection;
    const added = now.filter((item) => !before.includes(item));
    const removed = before.filter((item) => !now.includes(item));
    if (!added.length && !removed.length) return;
    this.dispatchEvent(
      new CustomEvent<ListSelectionChangedDetail<Item>>('selectionchanged', {
        detail: { item: now[0] ?? null, previous: before[0] ?? null, added, removed },
      }),
    );
  }

  /** What fades out for a row that the page has removed. Media would start anew in it. */
  #copyOf(row: HTMLElement): HTMLElement | null {
    if (row.querySelector('iframe, video, audio, object, embed')) return null;
    const copy = row.cloneNode(true) as HTMLElement;
    for (const el of [copy, ...copy.querySelectorAll('*')]) for (const name of ['id', 'name', 'autofocus']) el.removeAttribute(name);
    copy.slot = LEAVING;
    copy.inert = true;
    copy.ariaHidden = 'true';
    this.append(copy);
    for (const item of copy instanceof this.groupType ? copy.items : [copy])
      if (item instanceof this.itemType) item.place(null, this.#usual);
    return copy;
  }

  // --- Focus -----------------------------------------------------------------------------------

  #focusable(): Item[] {
    return this.disabled ? [] : this.#items.filter((item) => !item.disabled && !item.hidden);
  }

  /** Where Tab stops: where focus is, else the selected item, else where it was, else the first. */
  get #tabStop(): Item | null {
    const items = this.#focusable();
    const able = (item: Item | null | undefined) => (item && items.includes(item) ? item : null);
    const selected = able(this.#selection[0]);
    if (this.#hasFocus && able(this.#current)) return this.#current;
    if (selected && this.#mode === 'single' && this.selectionFollowsFocus) return selected;
    return able(this.#current) ?? selected ?? items[0] ?? null;
  }

  /** When the focused item is taken out of the list, the one in its place gets focus. */
  #keepFocus(): void {
    const items = this.#items;
    const current = this.#current;
    if (!current) return;
    const index = items.indexOf(current);
    if (index >= 0) {
      this.#currentIndex = index;
      return;
    }
    const next = items[Math.min(this.#currentIndex, items.length - 1)];
    const lost = this.#hasFocus && (document.activeElement ?? document.body) === document.body;
    this.#current = next && !next.isDisabled ? next : null;
    if (lost && this.#current) this.#current.focus({ preventScroll: true });
    else this.#hasFocus = false;
    this.requestUpdate();
  }

  readonly #onFocusIn = (e: FocusEvent): void => {
    const item = this.#itemOf(e);
    this.#hasFocus = !!item;
    if (item) {
      this.#current = item;
      this.#currentIndex = this.items.indexOf(item);
    }
    this.requestUpdate();
  };

  readonly #onFocusOut = (): void => {
    // An item that is taken out loses focus first: see above.
    queueMicrotask(() => {
      const current = this.#current;
      if (!current || !this.contains(current) || current.matches(':focus-within')) return;
      this.#hasFocus = false;
      this.requestUpdate();
    });
  };

  // --- Scrolling -------------------------------------------------------------------------------

  get #scroller(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>('.scroller');
  }

  readonly #onScroll = (): void => {
    const scroller = this.#scroller!;
    scroller.classList.toggle('scrolled', scroller.scrollTop > 0);
    this.#motion.scrolled();
    this.#cover();
  };

  readonly #cover = (): void => {
    for (const group of this.#groups) group.cover();
  };

  #headerRoom(item: Item): number {
    const group = item.parentElement;
    return group instanceof this.groupType ? group.headerRoom : 0;
  }

  /** The part of the list that shows, in the coordinates of the window. */
  get #view(): { top: number; bottom: number } {
    const scroller = this.#scroller!;
    const top = scroller.getBoundingClientRect().top + scroller.clientTop;
    return { top: top + this.roomAbove, bottom: top + scroller.clientHeight };
  }

  #reveal(item: Item, room: number): void {
    const scroller = this.#scroller!;
    if (scroller.scrollHeight > scroller.clientHeight) {
      const view = this.#view;
      const box = item.getBoundingClientRect();
      const above = box.top - room - this.#headerRoom(item) - view.top;
      const below = box.bottom + room - view.bottom;
      const by = above < 0 ? above : below > 0 ? Math.min(above, below) : 0;
      if (by) scroller.scrollTop += by;
    }
    // And what the list is in.
    item.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // --- Input -----------------------------------------------------------------------------------

  /** The item an event comes from, if it takes input. */
  #itemOf(e: Event): Item | null {
    const path = e.composedPath();
    const item = path.slice(0, path.indexOf(this)).find((node) => node instanceof this.itemType && this.#items.includes(node));
    return item instanceof this.itemType && !item.isDisabled ? item : null;
  }

  #only(item: Item): void {
    for (const other of this.#items) other.selected = other === item;
    this.#anchor = item;
  }

  #toggle(item: Item): void {
    const on = !item.selected;
    if (this.#selectsMany) item.selected = on;
    else for (const other of this.#items) other.selected = on && other === item;
    this.#anchor = item;
  }

  /** From the anchor to the item. In the multiple mode all of them become what the anchor is. */
  #range(item: Item, clear: boolean): void {
    const items = this.#items;
    this.#anchor ??= items.find((i) => i.selected) ?? null;
    const anchor = this.#anchor ?? items[0];
    const [from, to] = [items.indexOf(anchor), items.indexOf(item)].sort((a, b) => a - b);
    const on = this.#mode !== 'multiple' || anchor.selected;
    items.forEach((other, i) => {
      if (i >= from && i <= to) {
        if (!other.disabled) other.selected = on;
      } else if (clear) other.selected = false;
    });
  }

  /** A click, Enter or Space. Returns false when it does nothing here. */
  #primary(item: Item, shift: boolean): boolean {
    this.#itemClick(item);
    const mode = this.#mode;
    if (mode === 'none') return this.itemClickEnabled;
    if (mode === 'single') this.#only(item);
    else if (shift) this.#range(item, mode === 'extended');
    else if (mode === 'multiple') this.#toggle(item);
    else this.#only(item);
    return true;
  }

  /** The same with Ctrl: the rest of the selection stays. */
  #secondary(item: Item, shift: boolean): boolean {
    this.#itemClick(item);
    const mode = this.#mode;
    if (mode === 'none') return this.itemClickEnabled;
    if (mode !== 'single' && shift) this.#range(item, false);
    else this.#toggle(item);
    return true;
  }

  #itemClick(item: Item): void {
    if (!this.itemClickEnabled) return;
    this.dispatchEvent(new CustomEvent<ListItemClickDetail<Item>>('itemclick', { detail: { item } }));
  }

  readonly #onClick = (e: MouseEvent): void => {
    const item = this.#itemOf(e);
    if (!item || e.defaultPrevented || item.holdsControl(e)) return;
    if (!item.matches(':focus')) item.focus({ preventScroll: true });
    const handled = e.ctrlKey || e.metaKey ? this.#secondary(item, e.shiftKey) : this.#primary(item, e.shiftKey);
    if (handled && item.isConnected) this.#reveal(item, 0);
  };

  readonly #onKeyDown = (e: KeyboardEvent): void => {
    const item = this.#itemOf(e);
    if (!item || e.target !== item || e.defaultPrevented || e.altKey) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.repeat) {
        if (this.#mode !== 'none' || this.itemClickEnabled) e.preventDefault();
        return;
      }
      if (ctrl && e.key === ' ' ? this.#secondary(item, e.shiftKey) : this.#primary(item, e.shiftKey)) e.preventDefault();
      return;
    }
    if (ctrl && e.key.toLowerCase() === 'a') {
      if (!this.#selectsMany) return;
      e.preventDefault();
      if (this.#items.every((i) => i.disabled || i.selected)) this.deselectAll();
      else this.selectAll();
      return;
    }
    const items = this.#focusable();
    const at = items.indexOf(item);
    let next: Item | null;
    if (e.key === 'Home') next = items[0];
    else if (e.key === 'End') next = items[items.length - 1];
    else if (e.key === 'PageUp') next = this.#page(items, at, -1);
    else if (e.key === 'PageDown') next = this.#page(items, at, 1);
    else next = this.arrow(e.key, item, items);
    if (!next) return;
    e.preventDefault();
    this.#go(next, ctrl, e.shiftKey);
  };

  #go(item: Item, ctrl: boolean, shift: boolean): void {
    const mode = this.#mode;
    if (mode === 'extended' && shift) this.#range(item, !ctrl);
    else if (mode === 'multiple') {
      if (shift) this.#range(item, false);
      this.#anchor = item;
    } else if (!ctrl && (mode === 'extended' || (mode === 'single' && this.selectionFollowsFocus))) this.#only(item);
    this.#reveal(item, FOCUS_ROOM);
    item.focus({ preventScroll: true });
  }

  /**
   * Page Up and Page Down go to the first or last item that shows all of itself, and from there
   * to the one after scrolling by a page (ModernCollectionBasePanel_Interaction_Partial.cpp).
   */
  #page(items: Item[], at: number, step: 1 | -1): Item {
    const scroller = this.#scroller!;
    const view = this.#view;
    const height = view.bottom - view.top;
    const boxes = items.map((item) => item.getBoundingClientRect());
    /** The last item in view, seen in the direction of the key, after scrolling by `by`. */
    const edge = (by: number): number => {
      const limited = Math.max(-scroller.scrollTop, Math.min(by, scroller.scrollHeight - height - scroller.scrollTop));
      const inView = boxes.flatMap((box, i) => {
        const top = view.top + limited + this.#headerRoom(items[i]);
        return box.top >= top - 0.5 && box.bottom <= view.bottom + limited + 0.5 ? [i] : [];
      });
      return (step > 0 ? inView.at(-1) : inView[0]) ?? -1;
    };
    const past = (i: number): boolean => (step > 0 ? at >= i : at <= i);
    const box = boxes[at];
    const visible = box.bottom > view.top && box.top < view.bottom;
    let target = visible ? edge(0) : -1;
    if (target < 0 || past(target)) target = edge((visible ? 0 : box.top - view.top) + step * height);
    if (target < 0 || past(target)) target = at + step;
    return items[Math.max(0, Math.min(target, items.length - 1))];
  }
}
