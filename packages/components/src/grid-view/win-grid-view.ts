import { css, html, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit';
import { ListViewBase, type ListItemClickDetail, type ListSelectionChangedDetail, type ListViewSelectionMode } from '../list-view/list-view-base.js';
import { WinGridViewGroup } from './win-grid-view-group.js';
import { WinGridViewItem } from './win-grid-view-item.js';

export type GridViewSelectionMode = ListViewSelectionMode;
export type GridViewSelectionChangedDetail = ListSelectionChangedDetail<WinGridViewItem>;
export type GridViewItemClickDetail = ListItemClickDetail<WinGridViewItem>;

/** A focus ring is this much outside its item, and WinUI does not cut it off at the edges of the grid. */
const RING = 3;

/**
 * WinUI's GridView style (generic.xaml, WinAppSDK WinUI 2.3.9): Padding 0,0,0,10, and the items in an
 * ItemsWrapGrid with Orientation Horizontal, which gives each the size of the first.
 */
const gridViewStyles = css`
  /* Items have a margin at their end and below, so there the ring has room. */
  .scroller {
    margin-block-start: -${unsafeCSS(RING)}px;
    margin-inline-start: -${unsafeCSS(RING)}px;
    padding-block-start: ${unsafeCSS(RING)}px;
    padding-inline-start: ${unsafeCSS(RING)}px;
  }
  /* Items that have scrolled out do not show in that room. */
  .scroller.scrolled {
    clip-path: inset(${unsafeCSS(RING)}px 0 0);
  }
  .content {
    padding-block-end: 10px;
  }
  .items {
    flex-flow: row wrap;
    align-content: flex-start;
    align-items: flex-start;
  }
  /* A copy has the place and the size of its item. */
  ::slotted([slot='win-leaving']) {
    inset-inline: auto;
  }
`;

/**
 * WinUI's GridView: pictures or tiles in rows, to choose from or act on.
 *
 * @summary Shows items in rows that wrap, to select one or more of them or to click on. Matches WinUI GridView.
 *
 * ```html
 * <win-grid-view aria-label="Photos" selected-index="0">
 *   <win-grid-view-item><img src="lake.jpg" alt="A lake" width="190" height="130"></win-grid-view-item>
 *   <win-grid-view-item><img src="hill.jpg" alt="A hill" width="190" height="130"></win-grid-view-item>
 * </win-grid-view>
 * ```
 *
 * ```js
 * grid.addEventListener('selectionchanged', (e) => show(e.detail.item));
 * ```
 *
 * All items are as large as the first one, and as many are next to each other as fit. Give the grid a
 * `height` or a `max-height` and it scrolls. It draws all of its items, so for thousands of them show
 * a page at a time.
 *
 * `selection-mode` says what a click does:
 *
 * - `single`: selects the item. Ctrl+click takes the selection away.
 * - `multiple`: turns the item on or off, with a check box in the corner of each. Shift+click does the
 *   same for a range.
 * - `extended`: selects only that item. Ctrl+click adds or removes one, Shift+click selects a range.
 * - `none`: nothing. Together with `item-click-enabled` the items are still commands.
 *
 * The keyboard does the same with Enter and Space (and Ctrl+Space). Left and Right go to the item
 * before or after, also from one row to the next, and Up and Down to the one in the same place of the
 * row above or below. They, Home, End, Page Up and Page Down move focus, and the selection with it in
 * the single and the extended mode, unless Ctrl is held. Shift extends a range. Ctrl+A selects
 * everything, or nothing. Disabled items are skipped.
 *
 * When items are added or removed, the others move to their new places, the new ones fade in and the
 * removed ones fade out. An item that goes to another row leaves its own at one end and comes into the
 * other at the opposite one. As in WinUI, changes less than a second after the last ones show at once.
 * The items on their way out are copies, in the slot `win-leaving`.
 *
 * Give it an `aria-label`. Screen readers announce it as a list box, or as a plain list when its
 * items can be neither selected nor clicked.
 *
 * @slot - The items: `win-grid-view-item` elements, or `win-grid-view-group` elements with items.
 * @slot header - Above the items. It scrolls with them.
 * @slot footer - Below the items.
 *
 * @csspart content - The header, the items and the footer. Its `padding` is WinUI's Padding: 10 below the items.
 * @csspart items - The items.
 *
 * @fires {CustomEvent<GridViewSelectionChangedDetail>} selectionchanged - Other items are selected, by the user or by script. `detail`: `{ item, previous, added, removed }`.
 * @fires {CustomEvent<GridViewItemClickDetail>} itemclick - With `item-click-enabled`: an item was clicked, or Enter or Space pressed on it. It comes before the selection changes. `detail`: `{ item }`.
 */
export class WinGridView extends ListViewBase<WinGridViewItem, WinGridViewGroup> {
  static override styles = [...ListViewBase.styles, gridViewStyles];

  /** The items, in order, those in groups too. */
  override get items(): WinGridViewItem[] {
    return super.items;
  }

  /** The selected item, the first one if there are several. */
  override get selectedItem(): WinGridViewItem | null {
    return super.selectedItem;
  }
  override set selectedItem(item: WinGridViewItem | null) {
    super.selectedItem = item;
  }

  /** All selected items, in the order of the grid. */
  override get selectedItems(): WinGridViewItem[] {
    return super.selectedItems;
  }

  protected override readonly itemType = WinGridViewItem;
  protected override readonly groupType = WinGridViewGroup;
  protected override readonly inRows = true;
  protected override readonly roomAbove = RING;

  /** The item that the others have the size of. */
  #first: WinGridViewItem | null = null;
  #size: ResizeObserver | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.#first) this.#size?.observe(this.#first);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#size?.disconnect();
  }

  protected override renderContent(): TemplateResult {
    return html`<div part="content" class="content">${super.renderContent()}</div>`;
  }

  protected override updated(changed: PropertyValues): void {
    const first = this.items.find((item) => !item.hidden) ?? null;
    if (first !== this.#first) {
      this.#size ??= new ResizeObserver(([entry]) => {
        const [box] = entry.borderBoxSize;
        // Not shown, for now.
        if (box.inlineSize) this.#setCells(box.inlineSize, box.blockSize);
      });
      this.#size.disconnect();
      this.#first?.setMeasured(false);
      this.#first = first;
      first?.setMeasured(true);
      if (first) this.#size.observe(first);
    }
    super.updated(changed);
  }

  #setCells(width: number, height: number): void {
    const { style } = this.renderRoot.querySelector<HTMLElement>('.items')!;
    style.setProperty('--_cell-width', `${width}px`);
    style.setProperty('--_cell-height', `${height}px`);
  }

  protected override arrow(key: string, item: WinGridViewItem, items: WinGridViewItem[]): WinGridViewItem | null {
    const back = getComputedStyle(this).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const at = items.indexOf(item) + (key === back ? -1 : 1);
      return items[Math.max(0, Math.min(at, items.length - 1))];
    }
    if (key !== 'ArrowUp' && key !== 'ArrowDown') return null;
    return this.#inLine(item, items, key === 'ArrowUp' ? -1 : 1);
  }

  /**
   * The item above or below. Without one in the same place focus stays, but in a grid with groups it goes
   * to the last one of the shorter row (WrappingLayoutStrategyImpl.cpp).
   */
  #inLine(item: WinGridViewItem, able: WinGridViewItem[], step: 1 | -1): WinGridViewItem {
    const rows: { top: number; items: WinGridViewItem[] }[] = [];
    for (const each of this.items) {
      if (each.hidden) continue;
      const top = each.getBoundingClientRect().top;
      const last = rows.at(-1);
      if (last && Math.abs(last.top - top) < 1) last.items.push(each);
      else rows.push({ top, items: [each] });
    }
    const grouped = item.parentElement instanceof WinGridViewGroup;
    const from = rows.findIndex((row) => row.items.includes(item));
    const column = rows[from].items.indexOf(item);
    for (let i = from + step; i >= 0 && i < rows.length; i += step) {
      const row = rows[i].items;
      const next = row[grouped ? Math.min(column, row.length - 1) : column];
      if (next && able.includes(next)) return next;
    }
    return item;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-grid-view': WinGridView;
  }
}
