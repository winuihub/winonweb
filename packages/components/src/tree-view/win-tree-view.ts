import { css, html, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { WinTreeViewItem, type TreeItemOwner } from './win-tree-view-item.js';

export type TreeViewSelectionMode = 'none' | 'single' | 'multiple';

export interface TreeViewItemDetail {
  item: WinTreeViewItem;
}

export interface TreeViewSelectionChangedDetail {
  /** The selected item: the first one if there are several. */
  item: WinTreeViewItem | null;
  previous: WinTreeViewItem | null;
  /** What has been selected, and what no longer is. */
  added: WinTreeViewItem[];
  removed: WinTreeViewItem[];
}

/** The room around an item that gets focus from the keyboard, as in ListView. */
const FOCUS_ROOM = 20;

/** All of the items and theirs, whether they show or not. */
const all = (items: WinTreeViewItem[]): WinTreeViewItem[] => items.flatMap((item) => [item, ...all(item.items)]);

/** The items that show, from the top. */
const visible = (items: WinTreeViewItem[]): WinTreeViewItem[] =>
  items.flatMap((item) => (item.hidden ? [] : [item, ...(item.expanded ? visible(item.items) : [])]));

/**
 * WinUI's TreeView: items in items, to open and to choose from.
 *
 * @summary Shows a hierarchy, such as folders and files, whose levels open and close. Matches WinUI TreeView.
 *
 * ```html
 * <win-tree-view aria-label="Files">
 *   <win-tree-view-item expanded>
 *     Work
 *     <win-tree-view-item>Budget</win-tree-view-item>
 *     <win-tree-view-item>Plan</win-tree-view-item>
 *   </win-tree-view-item>
 *   <win-tree-view-item>Read me</win-tree-view-item>
 * </win-tree-view>
 * ```
 *
 * ```js
 * tree.addEventListener('iteminvoked', (e) => open(e.detail.item));
 * ```
 *
 * The chevron opens and closes an item; a click on the row does not. To load children only when they are
 * needed, give their parent `has-unrealized-children` and add them on `expanding`.
 *
 * `selection-mode` says what can be selected:
 *
 * - `single`: one item, with a click. Ctrl+click takes the selection away.
 * - `multiple`: any items, each with a check box. The items in an item are selected with it, and a parent
 *   of which only some are selected shows a dash. A click on the row only fires `iteminvoked`.
 * - `none`: nothing.
 *
 * Up and Down move through the items that show, and in the single mode select. Right opens an item, or
 * goes to its first child when it is open; Left closes it, or goes to its parent. In a page from right to
 * left it is the other way around. Enter invokes an item, and Space does too or turns its check box on or
 * off. Home, End, Page Up and Page Down work as in a list.
 *
 * Give it a `height` or a `max-height` and the tree scrolls. Give it an `aria-label` too.
 *
 * @slot - The items at the top: `win-tree-view-item` elements.
 *
 * @csspart scroller - What scrolls. Its `padding` is WinUI's Padding.
 *
 * @fires {CustomEvent<TreeViewItemDetail>} iteminvoked - An item was clicked, or Enter or Space pressed on it. It comes before the selection changes. `detail`: `{ item }`.
 * @fires {CustomEvent<TreeViewSelectionChangedDetail>} selectionchanged - Other items are selected, by the user or by script. `detail`: `{ item, previous, added, removed }`.
 * @fires {CustomEvent<TreeViewItemDetail>} expanding - An item is about to show its children. `detail`: `{ item }`.
 * @fires {CustomEvent<TreeViewItemDetail>} collapsed - An item hid its children. `detail`: `{ item }`.
 */
export class WinTreeView extends WinElement implements TreeItemOwner {
  static override styles = [
    WinElement.styles,
    css`
      :host {
        display: flex;
        flex-direction: column;
      }
      .scroller {
        flex: 1 1 auto;
        min-height: 0;
        /* Room for the focus rings of the first and the last item, which are 1 outside them. */
        margin-block: -1px;
        overflow: hidden auto;
        border-radius: inherit;
        outline: none;
      }
      .items {
        padding-block: 1px;
      }
    `,
  ];

  static override properties = {
    selectionMode: { type: String, attribute: 'selection-mode', reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** `single` (default), `multiple` (with check boxes) or `none`. */
  declare selectionMode: TreeViewSelectionMode | undefined;
  /** Disables all items. */
  declare disabled: boolean;

  /** Every item as of the last update, and how much of it was selected. */
  #known = new Map<WinTreeViewItem, boolean | 'partly'>();
  #selection: WinTreeViewItem[] = [];
  /** What the user or the page has asked for since. */
  #asked = new Map<WinTreeViewItem, boolean>();
  /** The selection as it was before a change that is still to be reported. */
  #before: WinTreeViewItem[] | null = null;
  /** The items that show. */
  #visible: WinTreeViewItem[] = [];
  /** The item that has focus or had it last, and where it was. */
  #current: WinTreeViewItem | null = null;
  #currentIndex = -1;
  #currentParents: WinTreeViewItem[] = [];
  #hasFocus = false;

  constructor() {
    super();
    this.selectionMode = undefined;
    this.disabled = false;
    this.internals.role = 'tree';
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  /** The items at the top, in order. Each has the ones below it in its own `items`. */
  get items(): WinTreeViewItem[] {
    return [...this.children].filter((el): el is WinTreeViewItem => el instanceof WinTreeViewItem);
  }

  /** The selected item, the first one if there are several. Setting it selects only that item. */
  get selectedItem(): WinTreeViewItem | null {
    return this.#selection[0] ?? null;
  }
  set selectedItem(item: WinTreeViewItem | null) {
    for (const other of all(this.items)) other.selected = other === item;
    if (item) this.#asked.set(item, true);
    this.requestUpdate();
  }

  /** All selected items, from the top. An item of which only some children are selected is not one of them. */
  get selectedItems(): WinTreeViewItem[] {
    return [...this.#selection];
  }

  /** Select every item, in the multiple mode. */
  selectAll(): void {
    if (this.#mode === 'multiple') this.#checkAll(true);
  }

  /** Select nothing. */
  deselectAll(): void {
    this.#checkAll(false);
  }

  /** Focus the item where Tab stops: the selected one, the one that had focus last, or the first. */
  override focus(options?: FocusOptions): void {
    this.#visible = visible(this.items);
    this.#tabStop?.focus(options);
  }

  #checkAll(on: boolean): void {
    for (const item of all(this.items)) {
      item.selected = on;
      this.#asked.set(item, on);
    }
    this.requestUpdate();
  }

  get #mode(): TreeViewSelectionMode {
    return this.selectionMode === 'none' || this.selectionMode === 'multiple' ? this.selectionMode : 'single';
  }

  // --- For the items ---------------------------------------------------------------------------

  /** @internal */
  itemChanged(): void {
    this.requestUpdate();
  }

  /** @internal */
  itemsChanged(): void {
    this.requestUpdate();
  }

  /** @internal */
  itemChecked(item: WinTreeViewItem, on: boolean): void {
    this.#asked.set(item, on);
    this.requestUpdate();
  }

  /** @internal */
  itemExpanding(item: WinTreeViewItem): void {
    this.#emit('expanding', { item });
  }

  /** @internal */
  itemExpanded(item: WinTreeViewItem): void {
    if (!item.expanded) this.#emit('collapsed', { item });
  }

  #emit<T>(name: string, detail: T): void {
    this.dispatchEvent(new CustomEvent<T>(name, { detail }));
  }

  // --- Selection -------------------------------------------------------------------------------

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const roots = this.items;
    const known = this.#known;
    const states = (this.#known = this.#resolve(roots, known));
    this.#asked.clear();
    const before = this.#selection;
    const now = (this.#selection = [...states].flatMap(([item, state]) => (state === true ? [item] : [])));
    const same = now.length === before.length && now.every((item, i) => item === before[i]);
    if (!same && this.hasUpdated) this.#before ??= before;
    for (const item of known.keys()) if (!states.has(item)) item.place(null);

    this.#visible = visible(roots);
    const mode = this.#mode;
    const stop = this.#tabStop;
    const place = (items: WinTreeViewItem[], level: number): void => {
      const size = items.length;
      items.forEach((item, i) => {
        item.selected = states.get(item) === true;
        const partial = states.get(item) === 'partly';
        item.place(this, { disabled: this.disabled, tabStop: item === stop, mode, partial, level, position: i + 1, size });
        place(item.items, level + 1);
      });
    };
    place(roots, 1);
  }

  /** What is selected of each item, from the top. */
  #resolve(roots: WinTreeViewItem[], known: Map<WinTreeViewItem, boolean | 'partly'>): Map<WinTreeViewItem, boolean | 'partly'> {
    const states = new Map<WinTreeViewItem, boolean | 'partly'>();
    /** What has been asked for an item, by `selected` or by its check box. */
    const asked = (item: WinTreeViewItem): boolean | undefined => {
      const old = known.get(item);
      if (this.#asked.has(item)) return this.#asked.get(item);
      return item.selected !== (old === true) ? item.selected : undefined;
    };

    if (this.#mode !== 'multiple') {
      const items = all(roots);
      const marked = this.#mode === 'none' ? [] : items.filter((item) => asked(item) ?? known.get(item) === true);
      const one = marked.find((item) => known.get(item) !== true) ?? marked[0];
      for (const item of items) states.set(item, item === one);
      return states;
    }

    // An item takes its descendants along, and gets its own state from its children
    // (UpdateSelectionStateOfDescendants and SelectionStateBasedOnChildren in ViewModel.cpp).
    const visit = (item: WinTreeViewItem, taken: boolean | undefined): boolean | 'partly' => {
      const old = known.get(item);
      const to = asked(item) ?? taken;
      states.set(item, false);
      // A new child of a selected item is selected.
      const children = item.items.map((child) => visit(child, to ?? (old === true && !known.has(child) ? true : undefined)));
      const state = !children.length
        ? (to ?? old === true)
        : children.every((s) => s === true) || (children.some((s) => s !== false) && 'partly');
      states.set(item, state);
      return state;
    };
    for (const item of roots) visit(item, undefined);
    return states;
  }

  override render() {
    return html`<div part="scroller" class="scroller" tabindex="-1">
      <div class="items"><slot @slotchange=${this.itemsChanged}></slot></div>
    </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.internals.ariaMultiSelectable = this.#mode === 'multiple' ? 'true' : null;
    this.internals.ariaDisabled = this.disabled ? 'true' : null;
    this.#keepFocus();
    const before = this.#before;
    if (!before) return;
    this.#before = null;
    const now = this.#selection;
    const had = new Set(before);
    const has = new Set(now);
    const added = now.filter((item) => !had.has(item));
    const removed = before.filter((item) => !has.has(item));
    if (!added.length && !removed.length) return;
    this.#emit<TreeViewSelectionChangedDetail>('selectionchanged', { item: now[0] ?? null, previous: before[0] ?? null, added, removed });
  }

  // --- Focus -----------------------------------------------------------------------------------

  #focusable(): WinTreeViewItem[] {
    return this.disabled ? [] : this.#visible.filter((item) => !item.disabled);
  }

  /** Where Tab stops: where focus is, else the selected item, else where it was, else the first. */
  get #tabStop(): WinTreeViewItem | null {
    const items = this.#focusable();
    const able = (item: WinTreeViewItem | null | undefined) => (item && items.includes(item) ? item : null);
    if (this.#hasFocus && able(this.#current)) return this.#current;
    const selected = this.#mode === 'single' ? able(this.#selection[0]) : null;
    return selected ?? able(this.#current) ?? items[0] ?? null;
  }

  /** When the focused item no longer shows, its parent gets focus, or the item in its place. */
  #keepFocus(): void {
    const items = this.#visible;
    const current = this.#current;
    if (!current) return;
    const index = items.indexOf(current);
    if (index >= 0) {
      this.#remember(current, index);
      return;
    }
    const able = (item: WinTreeViewItem | undefined) => (item && items.includes(item) && !item.isDisabled ? item : undefined);
    const parent = this.contains(current) ? this.#currentParents.find((item) => able(item)) : undefined;
    const next = parent ?? able(items[Math.min(this.#currentIndex, items.length - 1)]) ?? null;
    const lost = this.#hasFocus && (current.matches(':focus') || (document.activeElement ?? document.body) === document.body);
    this.#current = next;
    if (lost && next) next.focus({ preventScroll: true });
    else this.#hasFocus = false;
    this.requestUpdate();
  }

  #remember(item: WinTreeViewItem, index: number): void {
    this.#current = item;
    this.#currentIndex = index;
    this.#currentParents = [];
    for (let parent = item.parentItem; parent; parent = parent.parentItem) this.#currentParents.push(parent);
  }

  readonly #onFocusIn = (e: FocusEvent): void => {
    const item = this.#itemOf(e);
    this.#hasFocus = !!item;
    if (item) this.#remember(item, visible(this.items).indexOf(item));
    this.requestUpdate();
  };

  readonly #onFocusOut = (): void => {
    // An item that is taken out loses focus first: see above.
    queueMicrotask(() => {
      const current = this.#current;
      if (!current || !this.contains(current) || current.matches(':focus-within')) return;
      // Nor does one that is hidden say so in all browsers.
      if (current.checkVisibility?.() === false) return;
      this.#hasFocus = false;
      this.requestUpdate();
    });
  };

  // --- Input -----------------------------------------------------------------------------------

  /** The item an event comes from, if it takes input. */
  #itemOf(e: Event): WinTreeViewItem | null {
    const path = e.composedPath();
    const item = path.slice(0, path.indexOf(this)).find((node) => node instanceof WinTreeViewItem);
    return item instanceof WinTreeViewItem && this.#known.has(item) && !item.isDisabled ? item : null;
  }

  /** The user selects an item, or with `toggle` takes the selection away from it. */
  #select(item: WinTreeViewItem, toggle = false): void {
    if (this.#mode !== 'single') return;
    const on = !(toggle && item.selected);
    for (const other of this.#known.keys()) other.selected = on && other === item;
  }

  readonly #onClick = (e: MouseEvent): void => {
    const item = this.#itemOf(e);
    if (!item || e.defaultPrevented || item.hit(e) !== 'row') return;
    if (!item.matches(':focus')) item.focus({ preventScroll: true });
    this.#emit('iteminvoked', { item });
    this.#select(item, e.ctrlKey || e.metaKey);
    if (item.isConnected) this.#reveal(item, 0);
  };

  readonly #onKeyDown = (e: KeyboardEvent): void => {
    const item = this.#itemOf(e);
    if (!item || e.target !== item || e.defaultPrevented || e.altKey) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (e.key === ' ' && this.#mode === 'multiple') {
      e.preventDefault();
      if (!e.repeat) this.itemChecked(item, !item.selected);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      this.#emit('iteminvoked', { item });
      this.#select(item, ctrl && e.key === ' ');
      return;
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !ctrl && !e.shiftKey) {
      const forward = (e.key === 'ArrowRight') === (getComputedStyle(item).direction !== 'rtl');
      if (this.#openOrClose(item, forward)) e.preventDefault();
      return;
    }
    const items = this.#focusable();
    const at = items.indexOf(item);
    let next: WinTreeViewItem | undefined;
    if (e.key === 'ArrowUp') next = items[Math.max(at - 1, 0)];
    else if (e.key === 'ArrowDown') next = items[Math.min(at + 1, items.length - 1)];
    else if (e.key === 'Home') next = items[0];
    else if (e.key === 'End') next = items[items.length - 1];
    else if (e.key === 'PageUp') next = this.#page(items, at, -1);
    else if (e.key === 'PageDown') next = this.#page(items, at, 1);
    if (!next) return;
    e.preventDefault();
    if (!ctrl) this.#select(next);
    this.#focusItem(next);
  };

  /** TreeViewItem::HandleExpandCollapse. It moves focus and leaves the selection. */
  #openOrClose(item: WinTreeViewItem, forward: boolean): boolean {
    if (forward !== item.expanded && item.canExpand) {
      item.expanded = forward;
      return true;
    }
    const next = forward ? (item.expanded ? item.items.find((child) => !child.isDisabled && !child.hidden) : null) : item.parentItem;
    if (!next || next.isDisabled) return false;
    this.#focusItem(next);
    return true;
  }

  #focusItem(item: WinTreeViewItem): void {
    this.#reveal(item, FOCUS_ROOM);
    item.focus({ preventScroll: true });
  }

  // --- Scrolling -------------------------------------------------------------------------------

  get #scroller(): HTMLElement {
    return this.renderRoot.querySelector<HTMLElement>('.scroller')!;
  }

  #reveal(item: WinTreeViewItem, room: number): void {
    const scroller = this.#scroller;
    if (scroller.scrollHeight > scroller.clientHeight) {
      const view = scroller.getBoundingClientRect();
      const box = item.row.getBoundingClientRect();
      // The margins of the row are the item's too.
      const above = box.top - 2 - room - view.top;
      const below = box.bottom + 2 + room - view.bottom;
      const by = above < 0 ? above : below > 0 ? Math.min(above, below) : 0;
      if (by) scroller.scrollTop += by;
    }
    item.row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /** To the last or first item that shows all of itself, and from there on by a page. */
  #page(items: WinTreeViewItem[], at: number, step: 1 | -1): WinTreeViewItem {
    const view = this.#scroller.getBoundingClientRect();
    const boxes = items.map((item) => item.row.getBoundingClientRect());
    const edge = (by: number): number => {
      const inView = boxes.flatMap((box, i) => (box.top >= view.top + by - 0.5 && box.bottom <= view.bottom + by + 0.5 ? [i] : []));
      return (step > 0 ? inView.at(-1) : inView[0]) ?? (step > 0 ? items.length - 1 : 0);
    };
    const further = (i: number): boolean => (step > 0 ? i > at : i < at);
    const shows = boxes[at].bottom > view.top && boxes[at].top < view.bottom;
    let to = shows ? edge(0) : at;
    if (!further(to)) to = edge((shows ? 0 : boxes[at].top - view.top) + step * view.height);
    return items[further(to) ? to : Math.max(0, Math.min(at + step, items.length - 1))];
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-tree-view': WinTreeView;
  }
}
