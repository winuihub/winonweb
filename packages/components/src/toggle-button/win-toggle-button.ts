import { html, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { WinButtonBase } from '../base/button-base.js';
import { toggleButtonStyles } from './toggle-button.styles.js';

/**
 * A WinUI ToggleButton.
 *
 * @summary A button that stays pressed: unchecked looks like a Button, checked like an accent Button. Exposed as a button with `aria-pressed`.
 *
 * @slot - The label.
 * @slot icon - An optional 16px icon before the label.
 *
 * @csspart base - The button surface.
 * @csspart icon - Wrapper around the icon slot.
 * @csspart label - Wrapper around the default slot.
 *
 * @cssstate pressed - Held down with Space or Enter.
 *
 * @fires input - The user toggled the button.
 * @fires change - The user toggled the button.
 */
export class WinToggleButton extends WinButtonBase {
  static override styles = [WinElement.styles, toggleButtonStyles];

  static override properties = {
    checked: { type: Boolean, reflect: true },
    indeterminate: { type: Boolean, reflect: true },
    threeState: { type: Boolean, reflect: true, attribute: 'three-state' },
    value: { type: String },
    _hasIcon: { state: true, attribute: false },
  };

  /** Pressed in (WinUI IsChecked == true). */
  declare checked: boolean;
  /** Mixed state (WinUI IsChecked == null); looks unchecked. */
  declare indeterminate: boolean;
  /** Clicking cycles checked -> indeterminate -> unchecked (WinUI IsThreeState). */
  declare threeState: boolean;
  /** Submitted as `name=value` while checked. Defaults to `on`. */
  declare value: string;
  declare private _hasIcon: boolean;

  /** The state a form reset returns to: the `checked` attribute present at first connection. */
  defaultChecked = false;
  #defaultIndeterminate = false;
  #defaultsCaptured = false;

  constructor() {
    super();
    this.checked = false;
    this.indeterminate = false;
    this.threeState = false;
    this.value = 'on';
    this._hasIcon = false;
    this.internals.role = 'button';
  }

  override connectedCallback(): void {
    if (!this.#defaultsCaptured) {
      this.#defaultsCaptured = true;
      this.defaultChecked = this.hasAttribute('checked');
      this.#defaultIndeterminate = this.hasAttribute('indeterminate');
    }
    super.connectedCallback();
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

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('checked') || changed.has('indeterminate') || changed.has('value')) {
      this.internals.ariaPressed = this.indeterminate ? 'mixed' : this.checked ? 'true' : 'false';
      const on = this.checked && !this.indeterminate;
      this.internals.setFormValue(on ? this.value : null, on ? 'checked' : this.indeterminate ? 'mixed' : 'unchecked');
    }
  }

  formResetCallback(): void {
    this.checked = this.defaultChecked;
    this.indeterminate = this.#defaultIndeterminate;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state === 'checked';
    this.indeterminate = state === 'mixed';
  }

  /** Toggle as a click would (WinUI ToggleButton.OnToggle) and fire input/change. */
  toggle(): void {
    if (this.indeterminate) {
      this.indeterminate = false;
      this.checked = false;
    } else if (this.checked) {
      if (this.threeState) this.indeterminate = true;
      this.checked = false;
    } else {
      this.checked = true;
    }
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  protected override activate(): void {
    this.toggle();
  }

  #onIconSlotChange(e: Event): void {
    this._hasIcon = (e.target as HTMLSlotElement).assignedNodes({ flatten: true }).length > 0;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-toggle-button': WinToggleButton;
  }
}
