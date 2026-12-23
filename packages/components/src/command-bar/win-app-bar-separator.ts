import { css, html } from 'lit';
import { brush } from '../base/brushes.js';
import { WinElement } from '../base/win-element.js';
import type { AppBarPlacement } from './win-app-bar-button.js';

/**
 * WinUI DefaultAppBarSeparatorStyle: a Rectangle 1 wide, RadiusX/Y 0.5, filled with
 * AppBarSeparatorForeground (DividerStrokeColorDefault; HC ButtonText), inside Padding 2,8,2,8.
 * In the bar it is 5 wide and as tall as the commands, but 48 in a closed bar whose labels go
 * under the icons (WinUI's Compact state). In the "..." menu it is a full-width line 1 tall with
 * a margin of 4 above and below.
 */
const styles = css`
  :host {
    display: inline-block;
    flex: none;
    vertical-align: top;
    align-self: stretch;
    width: 5px;
    min-height: 48px;
    padding: 8px 2px;
  }
  :host(:state(compact)) {
    align-self: flex-start;
    height: 48px;
  }
  .line {
    display: block;
    width: 1px;
    height: 100%;
    border-radius: 0.5px;
    background: ${brush('app-bar-separator-foreground', 'divider-stroke-color-default')};
  }
  :host(:state(overflow)) {
    display: block;
    width: auto;
    min-height: 0;
    height: 9px;
    padding: 4px 0;
  }
  :host(:state(overflow)) .line {
    width: 100%;
    height: 1px;
  }
  @media (forced-colors: active) {
    .line {
      forced-color-adjust: none;
      background: ButtonText;
    }
  }
`;

/**
 * A line between groups of commands in a `win-command-bar` (WinUI AppBarSeparator).
 *
 * @summary A line between groups of commands: upright in the bar, across in the "..." menu. Matches WinUI's AppBarSeparator.
 *
 * ```html
 * <win-app-bar-separator></win-app-bar-separator>
 * ```
 *
 * @csspart line - The line.
 */
export class WinAppBarSeparator extends WinElement {
  static override styles = [WinElement.styles, styles];

  static override properties = {
    dynamicOverflowOrder: { type: Number, reflect: true, attribute: 'dynamic-overflow-order' },
  };

  /** As on a command: when it goes into the "..." menu, where it is not shown (WinUI DynamicOverflowOrder). */
  declare dynamicOverflowOrder: number | undefined;

  constructor() {
    super();
    this.internals.role = 'separator';
    this.internals.ariaOrientation = 'vertical';
  }

  /**
   * Lay it out where a command bar has put it.
   * @internal
   */
  place(placement: AppBarPlacement): void {
    this.setState('overflow', placement.overflow);
    this.setState('compact', !placement.overflow && placement.compact);
    this.internals.ariaOrientation = placement.overflow ? 'horizontal' : 'vertical';
  }

  override render() {
    return html`<span part="line" class="line"></span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-app-bar-separator': WinAppBarSeparator;
  }
}
