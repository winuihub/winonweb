import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { WinElement, WinFormElement } from '../base/win-element.js';
import { textBoxStyles } from './text-box.styles.js';

/** Segoe Fluent Icons Cancel, WinUI's DeleteButton glyph. */
export const CANCEL_GLYPH = '\uE894';

/**
 * Extra attributes for the inner `<input>`: ARIA when it is more than a textbox (NumberBox:
 * a spinbutton; AutoSuggestBox: a combobox), and editing hints (PasswordBox: no spellcheck
 * when revealed).
 */
export interface InputAria {
  role?: string;
  valueNow?: number;
  valueMin?: number;
  valueMax?: number;
  valueText?: string;
  spellcheck?: 'true' | 'false';
  autocapitalize?: string;
  enterKeyHint?: string;
  /** A combobox's list: what `aria-autocomplete`, `aria-expanded` and `aria-controls` say. */
  autocomplete?: 'list' | 'none' | 'inline' | 'both';
  expanded?: 'true' | 'false';
  controls?: string;
}

/**
 * What TextBox, PasswordBox, NumberBox and AutoSuggestBox share: WinUI's TextBox chrome around a native
 * `<input>` (header, the 32px box, placeholder, delete button, description), form
 * participation, validity mirrored from the input, and the accessible name.
 *
 * Subclasses own the text through the `text` accessor and add their own buttons after
 * the delete button with `renderTrailing()`.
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
 */
export abstract class WinTextControl extends WinFormElement {
  static override styles = [WinElement.styles, textBoxStyles];
  static override shadowRootOptions: ShadowRootInit = { ...WinFormElement.shadowRootOptions, delegatesFocus: true };

  static override properties: PropertyDeclarations = {
    placeholder: { type: String, reflect: true },
    header: { type: String, reflect: true },
    description: { type: String, reflect: true },
    label: { type: String, reflect: true },
    readOnly: { type: Boolean, reflect: true, attribute: 'readonly' },
    required: { type: Boolean, reflect: true },
    minLength: { type: Number, reflect: true, attribute: 'minlength' },
    maxLength: { type: Number, reflect: true, attribute: 'maxlength' },
    pattern: { type: String, reflect: true },
    autocomplete: { type: String, reflect: true },
    inputMode: { type: String, reflect: true, attribute: 'inputmode' },
    _hasHeaderSlot: { state: true, attribute: false },
    _hasDescriptionSlot: { state: true, attribute: false },
  };

  /** Hint shown while empty (WinUI PlaceholderText). */
  declare placeholder: string | undefined;
  /** Text above the box (WinUI Header); it labels the input. */
  declare header: string | undefined;
  /** Text below the box (WinUI Description); it describes the input. */
  declare description: string | undefined;
  /** Accessible name when there is no visible header. */
  declare label: string | undefined;
  /** Not editable, still focusable and submitted (WinUI IsReadOnly). */
  declare readOnly: boolean;
  declare required: boolean;
  declare minLength: number | undefined;
  declare maxLength: number | undefined;
  declare pattern: string | undefined;
  declare autocomplete: AutoFill | undefined;
  declare inputMode: string;
  declare private _hasHeaderSlot: boolean;
  declare private _hasDescriptionSlot: boolean;

  constructor() {
    super();
    this.readOnly = false;
    this.required = false;
    this.inputMode = '';
    this._hasHeaderSlot = false;
    this._hasDescriptionSlot = false;
  }

  /** The text in the box. */
  protected abstract get text(): string;
  protected abstract set text(value: string);

  /** The inner `<input>`'s type. */
  protected get inputType(): string {
    return 'text';
  }

  /** The virtual keyboard when the `inputmode` attribute is not set. */
  protected get defaultInputMode(): string | undefined {
    return undefined;
  }

  /** The browser's autofill when the `autocomplete` attribute is not set. */
  protected get defaultAutocomplete(): AutoFill | undefined {
    return undefined;
  }

  /** Whether the delete button may show (it also needs focus). */
  protected get showClearButton(): boolean {
    return !!this.text && !this.readOnly && !this.isDisabled;
  }

  /** Extra ARIA and editing hints for the inner input. */
  protected inputAria(): InputAria | undefined {
    return undefined;
  }

  /** Buttons after the delete button, inside the box. */
  protected renderTrailing(): unknown {
    return nothing;
  }

  /** Content after the box (a popup, for instance). */
  protected renderAfterBox(): unknown {
    return nothing;
  }

  /** The value submitted with the form. */
  protected formValue(): string {
    return this.text;
  }

  /** Keys pressed in the input. */
  protected onInputKeyDown(_e: KeyboardEvent): void {}

  /** The user changed the text (typing, pasting, the delete button). */
  protected onTextInput(_e: Event): void {}

  /**
   * The text was committed: the input's `change` (blur after an edit) or the delete
   * button. The default re-fires `change` from the host, since the native one is not
   * composed.
   */
  protected commitText(): void {
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** The inner `<input>`. */
  get input(): HTMLInputElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement>('input') ?? null;
  }

  override render() {
    const showHeader = this._hasHeaderSlot || !!this.header;
    const showDescription = this._hasDescriptionSlot || !!this.description;
    const disabled = this.isDisabled;
    const aria = this.inputAria();
    const hostDescription = this.hostDescription();
    return html`<label part="header" class="header" for="input" ?hidden=${!showHeader}
        ><slot name="header" @slotchange=${this.#onHeaderSlotChange}>${this.header ?? ''}</slot></label
      >
      <div part="base" class="base">
        <span part="placeholder" class="placeholder" aria-hidden="true" ?hidden=${!this.placeholder || !!this.text}
          >${this.placeholder ?? ''}</span
        >
        <input
          part="input"
          class="input"
          id="input"
          .value=${live(this.text)}
          type=${this.inputType}
          placeholder=${ifDefined(this.placeholder)}
          ?disabled=${disabled}
          ?readonly=${this.readOnly}
          ?required=${this.required}
          minlength=${ifDefined(this.minLength)}
          maxlength=${ifDefined(this.maxLength)}
          pattern=${ifDefined(this.pattern)}
          autocomplete=${ifDefined(this.autocomplete ?? this.defaultAutocomplete)}
          inputmode=${ifDefined(this.inputMode || this.defaultInputMode)}
          spellcheck=${ifDefined(aria?.spellcheck)}
          autocapitalize=${ifDefined(aria?.autocapitalize)}
          enterkeyhint=${ifDefined(aria?.enterKeyHint)}
          role=${ifDefined(aria?.role)}
          aria-autocomplete=${ifDefined(aria?.autocomplete)}
          aria-expanded=${ifDefined(aria?.expanded)}
          aria-controls=${ifDefined(aria?.controls)}
          aria-valuenow=${ifDefined(aria?.valueNow)}
          aria-valuemin=${ifDefined(aria?.valueMin)}
          aria-valuemax=${ifDefined(aria?.valueMax)}
          aria-valuetext=${ifDefined(aria?.valueText)}
          aria-label=${ifDefined(showHeader ? undefined : this.accessibleLabel())}
          aria-describedby=${[showDescription && 'description', hostDescription && 'host-description'].filter(Boolean).join(' ') || nothing}
          @input=${this.#onInput}
          @change=${this.#onChange}
          @keydown=${this.onInputKeyDown}
        />
        <button
          part="clear-button"
          class="inner-button clear"
          type="button"
          tabindex="-1"
          aria-label="Clear"
          ?hidden=${!this.showClearButton}
          @pointerdown=${this.keepFocus}
          @mousedown=${this.keepFocus}
          @click=${this.#onClear}
        >
          <span class="inner-button-visual clear-visual" aria-hidden="true">${CANCEL_GLYPH}</span>
        </button>
        ${this.renderTrailing()}
      </div>
      ${this.renderAfterBox()}
      <div part="description" class="description" id="description" ?hidden=${!showDescription}>
        <slot name="description" @slotchange=${this.#onDescriptionSlotChange}>${this.description ?? ''}</slot>
      </div>
      ${hostDescription ? html`<span id="host-description" hidden>${hostDescription}</span>` : nothing}`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const value = this.formValue();
    this.internals.setFormValue(value, value);
    this.syncValidity();
  }

  /** Select all text, as `HTMLInputElement.select()`. */
  select(): void {
    this.input?.select();
  }

  setSelectionRange(start: number | null, end: number | null, direction?: 'forward' | 'backward' | 'none'): void {
    this.input?.setSelectionRange(start, end, direction);
  }

  /** The accessible name when no header labels the input. */
  protected accessibleLabel(): string | undefined {
    return this.label || this.hostLabel();
  }

  /** Mirror the inner input's validity on the host. */
  protected syncValidity(): void {
    const input = this.input;
    if (!input) return;
    if (input.validity.valid) this.internals.setValidity({});
    else this.internals.setValidity(input.validity, input.validationMessage, input);
  }

  /** Keep focus in the input while a button inside the box is pressed. */
  protected keepFocus(e: Event): void {
    e.preventDefault();
  }

  #onInput = (e: Event): void => {
    this.text = (e.target as HTMLInputElement).value;
    // The native input event is composed and already reaches the host's listeners.
    this.onTextInput(e);
  };

  #onChange = (): void => {
    this.commitText();
  };

  #onClear = (): void => {
    if (this.isDisabled || this.readOnly) return;
    this.text = '';
    const input = this.input;
    if (input) {
      input.value = '';
      input.focus();
    }
    const e = new InputEvent('input', { bubbles: true, composed: true, inputType: 'deleteContent' });
    this.dispatchEvent(e);
    this.onTextInput(e);
    this.commitText();
  };

  #onHeaderSlotChange(e: Event): void {
    this._hasHeaderSlot = (e.target as HTMLSlotElement).assignedNodes().length > 0;
  }

  #onDescriptionSlotChange(e: Event): void {
    this._hasDescriptionSlot = (e.target as HTMLSlotElement).assignedNodes().length > 0;
  }
}
