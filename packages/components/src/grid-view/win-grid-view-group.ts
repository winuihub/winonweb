import { css } from 'lit';
import { ListGroupBase } from '../list-view/list-group-base.js';
import { WinGridViewItem } from './win-grid-view-item.js';

/** The header is WinUI's GridViewHeaderItem, which has the same template and values as ListView's. */
const gridViewGroupStyles = css`
  :host {
    flex: 0 0 100%;
    min-width: 0;
    --_line: var(--win-grid-view-header-item-divider-stroke, light-dark(rgb(0 0 0 / 0.2), rgb(255 255 255 / 0.2)));
  }
  .items {
    flex-flow: row wrap;
    align-content: flex-start;
    align-items: flex-start;
  }
`;

/**
 * A group of items in a `win-grid-view`, with a header.
 *
 * @summary Puts items of a grid view under a header, which stays at the top while they scroll.
 *
 * ```html
 * <win-grid-view-group header="Fruit">
 *   <win-grid-view-item>Apple</win-grid-view-item>
 * </win-grid-view-group>
 * ```
 *
 * The header stays in view while the grid itself scrolls, so give the grid a height.
 *
 * @slot - The items: `win-grid-view-item` elements.
 * @slot header - The header, for more than text. Its text is the group's name for screen readers.
 *
 * @csspart header - The header and the line below it.
 * @csspart items - The items of the group.
 */
export class WinGridViewGroup extends ListGroupBase<WinGridViewItem> {
  static override styles = [...ListGroupBase.styles, gridViewGroupStyles];

  /** The items of the group, in order. */
  override get items(): WinGridViewItem[] {
    return super.items;
  }

  protected override readonly itemType = WinGridViewItem;
}

declare global {
  interface HTMLElementTagNameMap {
    'win-grid-view-group': WinGridViewGroup;
  }
}
