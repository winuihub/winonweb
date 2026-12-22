import { html } from 'lit';
import { WinElement } from '../base/win-element.js';
import { WinButtonBase } from '../base/button-base.js';
import { buttonStyles } from './button.styles.js';

export type ButtonAppearance = 'standard' | 'accent' | 'subtle';
export type ButtonType = 'button' | 'submit' | 'reset';

/**
 * A WinUI Button.
 *
 * @summary Runs a command. Matches WinUI's Button, AccentButtonStyle and SubtleButtonStyle.
 *
 * @slot - The button's label.
 * @slot icon - An optional 16px icon shown before the label (WinUI's FontIcon/SymbolIcon in a StackPanel with Spacing 8).
 *
 * @csspart base - The button surface: fill, border and content padding.
 * @csspart icon - Wrapper around the icon slot.
 * @csspart label - Wrapper around the default slot.
 *
 * @cssstate pressed - The button is held down with Space or Enter.
 *
 * @fires click - Native click, also fired on keyboard activation. Not fired while disabled. `preventDefault()` cancels the submit or reset, as on `<button>`.
 */
export class WinButton extends WinButtonBase {
  static override styles = [WinElement.styles, buttonStyles];

  static override properties = {
    appearance: { type: String, reflect: true },
    type: { type: String, reflect: true },
    value: { type: String },
    _hasIcon: { state: true, attribute: false },
  };

  /** Visual style: `standard` (DefaultButtonStyle), `accent` (AccentButtonStyle) or `subtle` (SubtleButtonStyle). */
  declare appearance: ButtonAppearance;
  /** Form behavior, as on `<button>`: `submit` submits the owning form, `reset` resets it. */
  declare type: ButtonType;
  /** Submitted as `name=value` when this button submits its form. */
  declare value: string;
  declare private _hasIcon: boolean;

  constructor() {
    super();
    this.appearance = 'standard';
    this.type = 'button';
    this.value = '';
    this._hasIcon = false;
    this.internals.role = 'button';
  }

  override render() {
    return html`<div part="base" class="base">
      <span class="focus-ring"></span>
      <span part="icon" class="icon" ?hidden=${!this._hasIcon}
        ><slot name="icon" @slotchange=${this.#onIconSlotChange}></slot
      ></span>
      <span part="label" class="label"><slot></slot></span>
    </div>`;
  }

  #onIconSlotChange(e: Event): void {
    this._hasIcon = (e.target as HTMLSlotElement).assignedNodes({ flatten: true }).length > 0;
  }

  protected override activate(e: MouseEvent): void {
    if (!this.form || this.type === 'button') return;
    this.afterClick(e, () => this.#runFormAction());
  }

  #runFormAction(): void {
    const form = this.form;
    if (!form) return;
    if (this.type === 'submit') {
      // A form-associated element cannot be a submitter, so contribute name=value for
      // exactly the duration of the submission, as a native submit button does.
      const submitsValue = !!this.name;
      if (submitsValue) this.internals.setFormValue(this.value);
      try {
        form.requestSubmit();
      } finally {
        if (submitsValue) this.internals.setFormValue(null);
      }
    } else if (this.type === 'reset') {
      form.reset();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-button': WinButton;
  }
}
