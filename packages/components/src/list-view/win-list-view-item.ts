import { html, type PropertyValues } from 'lit';
import { LayoutRounding } from '../base/layout-rounding.js';
import { WinElement } from '../base/win-element.js';
import { ListItemBase, still } from './list-item-base.js';
import { listViewItemStyles } from './list-view-item.styles.js';

/**
 * An item of a `win-list-view`.
 *
 * @summary One of the items of a list view. Exposed as an option.
 *
 * ```html
 * <win-list-view-item value="42">Kendall Collins</win-list-view-item>
 * ```
 *
 * The item is at least 40 high and adds no space above or below its content: give content of more
 * than one line some padding. Text is cut off where it does not fit. Set `white-space: normal` on
 * the item to wrap it.
 *
 * `padding`, `min-height` and `min-width` on the item are WinUI's Padding, MinHeight and MinWidth.
 *
 * @slot - The item's content: text, or any elements. A click on a button or a link inside it
 *   does not select the item.
 *
 * @csspart fill - The background, 4 from the sides and 2 from the items above and below.
 * @csspart content - The room for the content.
 * @csspart indicator - The bar at the start of a selected item.
 * @csspart check-box - The check box of `selection-mode="multiple"`.
 *
 * @cssstate disabled - The item or all of the list is disabled.
 * @cssstate interactive - It can be selected or clicked.
 * @cssstate indicator - Selected items have the indicator.
 * @cssstate check-box - The item has a check box.
 * @cssstate control-pressed - A control inside the item is pressed, and not the item.
 */
export class WinListViewItem extends ListItemBase {
  static override styles = [WinElement.styles, listViewItemStyles];

  static override properties = {
    _text: { state: true },
  };

  /** Nothing but text in it. */
  declare private _text: boolean;

  constructor() {
    super();
    this._text = false;
    new LayoutRounding(this, '.content', { heights: '.content' });
  }

  #onSlotChange(): void {
    this._text = this.childElementCount === 0;
  }

  override render() {
    return html`<span part="fill" class="fill"></span>
      <div part="content" class="content ${this._text ? 'text' : ''}"><slot @slotchange=${this.#onSlotChange}></slot></div>
      <span part="indicator" class="indicator"></span>
      <span class="box-clip" aria-hidden="true"
        ><span part="check-box" class="box"><span class="glyph">&#xE73E;</span></span></span
      >
      <span class="focus-ring"></span>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!this.hasUpdated) this._text = this.childElementCount === 0;
  }

  /** The check box slides in from its own edge, or out, and the content makes room for it. */
  protected override checkBoxChanged(entering: boolean): void {
    const box = this.renderRoot.querySelector<HTMLElement>('.box')!;
    const content = this.renderRoot.querySelector<HTMLElement>('.content')!;
    for (const el of [box, content]) for (const running of el.getAnimations?.() ?? []) running.cancel();
    if (still() || typeof box.animate !== 'function') return;
    const side = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    const shifted = (px: number) => ({ transform: `translateX(${px * side}px)`, visibility: 'visible' });
    const timing = entering
      ? { duration: 250, easing: 'cubic-bezier(0, 0, 0, 1)' }
      : { duration: 167, easing: 'cubic-bezier(1, 0, 1, 1)' };
    box.animate(entering ? [shifted(-20), shifted(0)] : [shifted(0), shifted(-20)], timing);
    content.animate([shifted(entering ? -28 : 28), shifted(0)], timing);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-list-view-item': WinListViewItem;
  }
}
