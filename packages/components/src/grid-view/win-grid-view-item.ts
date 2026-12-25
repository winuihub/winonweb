import { html, type PropertyValues } from 'lit';
import { LayoutRounding } from '../base/layout-rounding.js';
import { WinElement } from '../base/win-element.js';
import { ListItemBase } from '../list-view/list-item-base.js';
import { gridViewItemStyles } from './grid-view-item.styles.js';

/**
 * An item of a `win-grid-view`.
 *
 * @summary One of the items of a grid view. Exposed as an option.
 *
 * ```html
 * <win-grid-view-item value="42"><img src="lake.jpg" alt="A lake" width="190" height="130"></win-grid-view-item>
 * ```
 *
 * All items are as large as the first one, as in WinUI, and at least 44 by 44. The content is in the
 * middle of the item, one element below the other, and what does not fit is cut off. To give the items
 * a size of your own, set `width` and `height` on all of them. An image can then have a `width` and a
 * `height` of 100%.
 *
 * `padding` on the item is WinUI's Padding, and `margin` the space around it: 4 at the end and below.
 *
 * @slot - The item's content: a picture, text, or any elements. A click on a button or a link inside it
 *   does not select the item. Give a picture an `alt` text: it is the item's name for screen readers.
 *
 * @csspart fill - The background, behind the content.
 * @csspart content - The room for the content.
 * @csspart border - The border over the content, under the pointer and when selected.
 * @csspart inner-border - The thin border inside that of a selected item.
 * @csspart check-box - The check box of `selection-mode="multiple"`.
 *
 * @cssstate disabled - The item or all of the grid is disabled.
 * @cssstate interactive - It can be selected or clicked.
 * @cssstate check-box - The item has a check box.
 * @cssstate control-pressed - A control inside the item is pressed, and not the item.
 * @cssstate measured - The other items have the size of this one.
 */
export class WinGridViewItem extends ListItemBase {
  static override styles = [WinElement.styles, gridViewItemStyles];

  static override properties = {
    _text: { state: true },
  };

  /** Nothing but text in it. */
  declare private _text: boolean;

  constructor() {
    super();
    this._text = false;
    new LayoutRounding(this, '.text', { heights: '.text', widths: '.text' });
  }

  /** Whether the others have the size of this one, which then has that of its content. @internal */
  setMeasured(on: boolean): void {
    this.setState('measured', on);
  }

  #onSlotChange(): void {
    this._text = this.childElementCount === 0;
  }

  override render() {
    return html`<span part="fill" class="fill"></span>
      <div part="content" class="content ${this._text ? 'only-text' : ''}"
        ><div class="text"><slot @slotchange=${this.#onSlotChange}></slot></div></div
      >
      <span part="inner-border" class="inner-border"></span>
      <span part="border" class="border"></span>
      <span part="check-box" class="box" aria-hidden="true"><span class="glyph">&#xE73E;</span></span>
      <span class="focus-ring"></span>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!this.hasUpdated) this._text = this.childElementCount === 0;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-grid-view-item': WinGridViewItem;
  }
}
