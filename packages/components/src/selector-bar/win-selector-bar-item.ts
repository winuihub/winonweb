import { html } from 'lit';
import { SelectorItemBase, selectorItemStyles } from '../base/selector-item-base.js';
import { selectorBarItemStyles } from './selector-bar.styles.js';

/**
 * An item of a `win-selector-bar`.
 *
 * @summary One of the views to choose from, with a label, an icon or both. Matches WinUI's SelectorBarItem.
 *
 * An item with only an icon needs a name: give it an `aria-label`.
 *
 * If the item shows a region of the page, name that region's id in `aria-controls`.
 *
 * @slot - The label (WinUI's Text).
 * @slot icon - A 16px icon, when a glyph from the `icon` attribute will not do (WinUI's Icon).
 *
 * @csspart content - The icon and the label, with the item's padding.
 * @csspart icon - The icon's box.
 * @csspart label - The label.
 * @csspart pill - The line under the selected item.
 */
export class WinSelectorBarItem extends SelectorItemBase {
  static override styles = [SelectorItemBase.styles, selectorItemStyles, selectorBarItemStyles];

  constructor() {
    super();
    this.internals.role = 'tab';
  }

  override render() {
    return html`<div class="layout ${this.isDisabled ? 'disabled' : 'enabled'}">
        <span part="content" class="content" ?hidden=${!this.hasIcon && !this.hasText}
          >${this.renderIcon()}${this.renderText()}</span
        >
        <span part="pill" class="pill"></span>
      </div>
      <span class="focus-ring"></span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-selector-bar-item': WinSelectorBarItem;
  }
}
