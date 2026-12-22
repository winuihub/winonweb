import type { PropertyValues } from 'lit';
import { SelectorBase, selectorStyles } from '../base/selector-base.js';
import { segmentedStyles } from './segmented.styles.js';
import { WinSegmentedItem, type SegmentedAppearance } from './win-segmented-item.js';

export interface SegmentedSelectionChangedDetail {
  /** The selected item: the first one if there are several. */
  item: WinSegmentedItem | null;
  previous: WinSegmentedItem | null;
  /** What has been selected, and what no longer is. */
  added: WinSegmentedItem[];
  removed: WinSegmentedItem[];
}

/**
 * The Windows Community Toolkit's Segmented: a few options side by side, one of them selected.
 *
 * @summary Chooses a view or a setting from a few options side by side. Matches the Windows Community Toolkit's Segmented.
 *
 * ```html
 * <win-segmented aria-label="Layout" selected-index="0">
 *   <win-segmented-item icon="&#xE8FD;">List</win-segmented-item>
 *   <win-segmented-item icon="&#xF0E2;">Grid</win-segmented-item>
 * </win-segmented>
 * ```
 *
 * ```js
 * segmented.addEventListener('selectionchanged', (e) => apply(e.detail.item.value));
 * ```
 *
 * It is best with two to five short options. Use a combo box for more of them.
 *
 * The items are all as wide as the widest. Give the control a width, such as `width: 100%`, and
 * they share it equally (the toolkit's HorizontalAlignment Stretch). In the pivot and the button
 * appearance each item has its own width. Where there is less room the items scroll sideways.
 *
 * Left and Right, Home and End move focus, and Space or Enter selects. As in the toolkit nothing
 * is selected at first unless you say so.
 *
 * Give it an `aria-label`. Screen readers announce it as a list.
 *
 * @slot - The items: `win-segmented-item` elements (the toolkit's Items).
 *
 * @csspart items - The row of items.
 *
 * @cssstate overflowing - The items do not fit and can be scrolled.
 *
 * @fires {CustomEvent<SegmentedSelectionChangedDetail>} selectionchanged - Another item is selected, by the user or by script. `detail`: `{ item, previous, added, removed }`.
 */
export class WinSegmented extends SelectorBase<WinSegmentedItem> {
  static override styles = [SelectorBase.styles, selectorStyles, segmentedStyles];

  static override properties = {
    appearance: { type: String, reflect: true },
    selectionMode: { type: String, attribute: 'selection-mode', reflect: true },
  };

  /**
   * `standard` (default), `pivot` (no background, for the views of a page: the toolkit's
   * PivotSegmentedStyle) or `button` (an accent fill: ButtonSegmentedStyle).
   */
  declare appearance: SegmentedAppearance | undefined;
  /** `single` (default), or `multiple`: each item can be turned on and off. */
  declare selectionMode: 'single' | 'multiple' | undefined;

  /** The toolkit sets SingleSelectionFollowsFocus to False. */
  protected readonly focusSelects = false;
  protected readonly ringRoom = 0;

  constructor() {
    super();
    this.appearance = undefined;
    this.selectionMode = undefined;
    this.internals.role = 'listbox';
  }

  protected isItem(el: Element): el is WinSegmentedItem {
    return el instanceof WinSegmentedItem;
  }

  protected override get selectsMany(): boolean {
    return this.selectionMode === 'multiple';
  }

  /** All selected items, in order. With `selection-mode="multiple"` there can be several. */
  get selectedItems(): WinSegmentedItem[] {
    return [...this.selection];
  }

  protected override changeDetail(
    now: readonly WinSegmentedItem[],
    before: readonly WinSegmentedItem[],
  ): SegmentedSelectionChangedDetail {
    return {
      item: now[0] ?? null,
      previous: before[0] ?? null,
      added: now.filter((item) => !before.includes(item)),
      removed: before.filter((item) => !now.includes(item)),
    };
  }

  protected override sizesChanged(scroller: HTMLElement, items: HTMLElement): void {
    // Half a pixel may be rounding.
    this.setState('overflowing', items.getBoundingClientRect().width > scroller.clientWidth + 0.5);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const { appearance } = this;
    const look = appearance === 'pivot' || appearance === 'button' ? appearance : 'standard';
    for (const item of this.items) item.look(look);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.internals.ariaMultiSelectable = this.selectsMany ? 'true' : null;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-segmented': WinSegmented;
  }
}
