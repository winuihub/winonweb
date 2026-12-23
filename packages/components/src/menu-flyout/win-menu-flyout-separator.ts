import { css, html } from 'lit';
import { brush } from '../base/brushes.js';
import { WinElement } from '../base/win-element.js';

/**
 * A line between groups of menu items (WinUI MenuFlyoutSeparator).
 *
 * A 1 DIP DividerStrokeColorDefault line with 1 DIP above and below (Padding -4,1,-4,1
 * on a 1 DIP Rectangle), the full width of the menu's interior: 3 DIP in all. Gallery:
 * #EAEAEA light, #3D3D3D dark over the menu fill.
 *
 * @summary Separates groups of items in a menu. Exposed as a separator.
 */
export class WinMenuFlyoutSeparator extends WinElement {
  static override styles = [
    WinElement.styles,
    css`
      :host {
        display: block;
        flex: none;
        padding: 1px 0;
      }
      .line {
        height: 1px;
        background-color: ${brush('menu-flyout-separator-background', 'divider-stroke-color-default')};
      }
      @media (forced-colors: active) {
        .line {
          forced-color-adjust: none;
          background-color: CanvasText;
        }
      }
    `,
  ];

  constructor() {
    super();
    this.internals.role = 'separator';
  }

  override render() {
    return html`<div part="line" class="line"></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-menu-flyout-separator': WinMenuFlyoutSeparator;
  }
}
