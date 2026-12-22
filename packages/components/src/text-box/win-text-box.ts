import type { PropertyDeclarations } from 'lit';
import { WinTextControl } from './text-control-base.js';

export type TextBoxType = 'text' | 'search' | 'email' | 'url' | 'tel' | 'password' | 'number';

/**
 * A WinUI TextBox.
 *
 * @summary Single-line text entry with an optional header, placeholder and description, and WinUI's clear button. Wraps a native `<input>`, so editing, IME, autofill and spellcheck are the browser's own.
 *
 * @slot header - Rich header content; overrides the `header` attribute.
 * @slot description - Rich description content; overrides the `description` attribute.
 *
 * @csspart header - The header label above the box.
 * @csspart base - The box: fill, border and focus underline.
 * @csspart input - The native `<input>`.
 * @csspart placeholder - The placeholder text, drawn over the empty input as WinUI does.
 * @csspart clear-button - The delete button shown while focused and not empty.
 * @csspart description - The description below the box.
 *
 * @fires input - The value changed by typing, pasting or the clear button (composed, from the inner input).
 * @fires change - The value was committed (blur after an edit, or the clear button).
 */
export class WinTextBox extends WinTextControl {
  static override properties: PropertyDeclarations = {
    value: { type: String },
    type: { type: String, reflect: true },
  };

  /**
   * The text (WinUI Text). The `value` attribute sets it and is what a form reset
   * returns to; typing changes the property only, as on `<input>`.
   */
  declare value: string;
  /** The native input type. `password` hides the clear button; prefer `<win-password-box>`. */
  declare type: TextBoxType;

  constructor() {
    super();
    this.value = '';
    this.type = 'text';
  }

  /** The value a form reset returns to: the `value` attribute. */
  get defaultValue(): string {
    return this.getAttribute('value') ?? '';
  }
  set defaultValue(value: string) {
    this.setAttribute('value', value);
  }

  protected get text(): string {
    return this.value;
  }
  protected set text(value: string) {
    this.value = value;
  }

  protected override get inputType(): string {
    return this.type || 'text';
  }

  protected override get showClearButton(): boolean {
    return super.showClearButton && this.type !== 'password';
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-text-box': WinTextBox;
  }
}
