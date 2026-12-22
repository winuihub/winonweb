import { SelectorBase, selectorStyles } from '../base/selector-base.js';
import { selectorBarStyles } from './selector-bar.styles.js';
import { WinSelectorBarItem } from './win-selector-bar-item.js';

export interface SelectorBarSelectionChangedDetail {
  item: WinSelectorBarItem | null;
  previous: WinSelectorBarItem | null;
}

/**
 * A WinUI SelectorBar: a row of a few views to choose from, with a line under the selected one.
 *
 * @summary Switches between a few views of a page, such as Recent, Shared and Favorites. Matches WinUI's SelectorBar.
 *
 * ```html
 * <win-selector-bar aria-label="Files">
 *   <win-selector-bar-item icon="&#xE823;" selected>Recent</win-selector-bar-item>
 *   <win-selector-bar-item icon="&#xE72D;">Shared</win-selector-bar-item>
 *   <win-selector-bar-item icon="&#xE734;">Favorites</win-selector-bar-item>
 * </win-selector-bar>
 * ```
 *
 * The bar only tells what is selected. Show the view yourself:
 *
 * ```js
 * bar.addEventListener('selectionchanged', (e) => show(e.detail.item.value));
 * ```
 *
 * Use a tab view instead for pages that people open and close, and a navigation view for the
 * main sections of an app.
 *
 * Left and Right, Home and End select an item, or only move focus with Ctrl, and Space or
 * Enter then selects it. As in WinUI nothing is selected at first unless you say so, and the
 * first item that gets focus is then selected.
 *
 * It is as wide as its items. Where there is less room they scroll sideways.
 *
 * Give it an `aria-label`. Screen readers announce the items as tabs.
 *
 * @slot - The items: `win-selector-bar-item` elements (WinUI's Items).
 *
 * @csspart items - The row of items.
 *
 * @fires {CustomEvent<SelectorBarSelectionChangedDetail>} selectionchanged - Another item is selected, by the user or by script. `detail`: `{ item, previous }`.
 */
export class WinSelectorBar extends SelectorBase<WinSelectorBarItem> {
  static override styles = [SelectorBase.styles, selectorStyles, selectorBarStyles];

  /** WinUI selects something as soon as the bar has focus. */
  protected readonly focusSelects = true;
  protected readonly ringRoom = 2;

  constructor() {
    super();
    this.internals.role = 'tablist';
  }

  protected isItem(el: Element): el is WinSelectorBarItem {
    return el instanceof WinSelectorBarItem;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-selector-bar': WinSelectorBar;
  }
}
