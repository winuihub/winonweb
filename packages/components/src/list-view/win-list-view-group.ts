import { ListGroupBase } from './list-group-base.js';
import { WinListViewItem } from './win-list-view-item.js';

/**
 * A group of items in a `win-list-view`, with a header.
 *
 * @summary Puts items of a list view under a header, which stays at the top while they scroll.
 *
 * ```html
 * <win-list-view-group header="Fruit">
 *   <win-list-view-item>Apple</win-list-view-item>
 * </win-list-view-group>
 * ```
 *
 * The header stays in view while the list itself scrolls, so give the list a height.
 *
 * @slot - The items: `win-list-view-item` elements.
 * @slot header - The header, for more than text. Its text is the group's name for screen readers.
 *
 * @csspart header - The header and the line below it.
 * @csspart items - The items of the group.
 */
export class WinListViewGroup extends ListGroupBase<WinListViewItem> {
  /** The items of the group, in order. */
  override get items(): WinListViewItem[] {
    return super.items;
  }

  protected override readonly itemType = WinListViewItem;
}

declare global {
  interface HTMLElementTagNameMap {
    'win-list-view-group': WinListViewGroup;
  }
}
