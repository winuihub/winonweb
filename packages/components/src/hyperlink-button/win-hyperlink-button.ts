import { html } from 'lit';
import { WinElement } from '../base/win-element.js';
import { WinLinkButtonBase } from '../base/link-button-base.js';
import { hyperlinkButtonStyles } from './hyperlink-button.styles.js';

/**
 * A WinUI HyperlinkButton.
 *
 * @summary A button that looks like a link. With `href` it navigates (WinUI's NavigateUri) and is exposed as a link; without, it is a button that fires `click`.
 *
 * @slot - The label.
 * @slot icon - An optional 16px icon before the label.
 *
 * @csspart base - The surface: fill, transparent border and padding.
 * @csspart icon - Wrapper around the icon slot.
 * @csspart label - Wrapper around the default slot.
 *
 * @cssstate pressed - Held down with Space or Enter.
 *
 * @fires click - On every activation, before navigation. Call `preventDefault()` to stop the navigation.
 */
export class WinHyperlinkButton extends WinLinkButtonBase {
  static override styles = [WinElement.styles, hyperlinkButtonStyles];

  static override properties = {
    ...WinLinkButtonBase.properties,
    _hasIcon: { state: true, attribute: false },
  };

  declare private _hasIcon: boolean;

  constructor() {
    super();
    this._hasIcon = false;
  }

  override render() {
    return html`<div part="base" class="base">
        <span class="focus-ring"></span>
        <span part="icon" class="icon" ?hidden=${!this._hasIcon}
          ><slot name="icon" @slotchange=${this.#onIconSlotChange}></slot
        ></span>
        <span part="label" class="label"><slot></slot></span>
      </div>
      ${this.renderLink()}`;
  }

  #onIconSlotChange(e: Event): void {
    this._hasIcon = (e.target as HTMLSlotElement).assignedNodes({ flatten: true }).length > 0;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-hyperlink-button': WinHyperlinkButton;
  }
}
