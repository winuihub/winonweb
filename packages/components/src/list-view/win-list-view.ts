import { ListViewBase, type ListItemClickDetail, type ListSelectionChangedDetail } from './list-view-base.js';
import { WinListViewGroup } from './win-list-view-group.js';
import { WinListViewItem } from './win-list-view-item.js';

export type { ListViewSelectionMode } from './list-view-base.js';
export type ListViewSelectionChangedDetail = ListSelectionChangedDetail<WinListViewItem>;
export type ListViewItemClickDetail = ListItemClickDetail<WinListViewItem>;

/**
 * WinUI's ListView: a column of items to read, choose from or act on.
 *
 * @summary Shows items in a column, to select one or more of them or to click on. Matches WinUI ListView.
 *
 * ```html
 * <win-list-view aria-label="Contacts" selected-index="0">
 *   <win-list-view-item>Kendall Collins</win-list-view-item>
 *   <win-list-view-item>Henry Ross</win-list-view-item>
 * </win-list-view>
 * ```
 *
 * ```js
 * list.addEventListener('selectionchanged', (e) => show(e.detail.item));
 * ```
 *
 * Give it a `height` or a `max-height` and the list scrolls. It draws all of its items, so for
 * thousands of them show a page at a time.
 *
 * `selection-mode` says what a click does:
 *
 * - `single`: selects the item. Ctrl+click takes the selection away.
 * - `multiple`: turns the item on or off, with a check box in front of each. Shift+click does the
 *   same for a range.
 * - `extended`: selects only that item. Ctrl+click adds or removes one, Shift+click selects a range.
 * - `none`: nothing. Together with `item-click-enabled` the items are still commands.
 *
 * The keyboard does the same with Enter and Space (and Ctrl+Space). Up, Down, Home, End, Page Up
 * and Page Down move focus, and the selection with it in the single and the extended mode, unless
 * Ctrl is held. Shift extends a range. Ctrl+A selects everything, or nothing. Disabled items are
 * skipped.
 *
 * When items are added or removed, the others move to their new places, the new ones fade in and the
 * removed ones fade out. As in WinUI, changes less than a second after the last ones show at once. The
 * list does this on the page's own elements, whatever added or removed them. An item that is removed is
 * gone from the page at once: what fades out is a copy, for a tenth of a second, in the slot `win-leaving`.
 *
 * Give it an `aria-label`. Screen readers announce it as a list box, or as a plain list when its
 * items can be neither selected nor clicked.
 *
 * @slot - The items: `win-list-view-item` elements, or `win-list-view-group` elements with items.
 * @slot header - Above the items. It scrolls with them.
 * @slot footer - Below the items.
 *
 * @csspart scroller - What scrolls. Its `padding` is WinUI's Padding.
 * @csspart items - The items.
 *
 * @fires {CustomEvent<ListViewSelectionChangedDetail>} selectionchanged - Other items are selected, by the user or by script. `detail`: `{ item, previous, added, removed }`.
 * @fires {CustomEvent<ListViewItemClickDetail>} itemclick - With `item-click-enabled`: an item was clicked, or Enter or Space pressed on it. It comes before the selection changes. `detail`: `{ item }`.
 */
export class WinListView extends ListViewBase<WinListViewItem, WinListViewGroup> {
  /** The items, in order, those in groups too. */
  override get items(): WinListViewItem[] {
    return super.items;
  }

  /** The selected item, the first one if there are several. */
  override get selectedItem(): WinListViewItem | null {
    return super.selectedItem;
  }
  override set selectedItem(item: WinListViewItem | null) {
    super.selectedItem = item;
  }

  /** All selected items, in the order of the list. */
  override get selectedItems(): WinListViewItem[] {
    return super.selectedItems;
  }

  protected override readonly itemType = WinListViewItem;
  protected override readonly groupType = WinListViewGroup;

  protected override arrow(key: string, item: WinListViewItem, items: WinListViewItem[]): WinListViewItem | null {
    const at = items.indexOf(item);
    if (key === 'ArrowUp') return items[Math.max(at - 1, 0)];
    if (key === 'ArrowDown') return items[Math.min(at + 1, items.length - 1)];
    return null;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-list-view': WinListView;
  }
}
