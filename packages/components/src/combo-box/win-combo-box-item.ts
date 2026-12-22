import { html, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { comboBoxItemStyles } from './combo-box-item.styles.js';

/**
 * An item in a `win-combo-box` drop-down (WinUI ComboBoxItem).
 *
 * @summary One choice of a combo box. Its text is what the closed box shows when it is selected. Exposed as an option.
 *
 * @slot - The item's text.
 *
 * @cssstate selected - The combo box's current selection.
 */
export class WinComboBoxItem extends WinElement {
  static override styles = [WinElement.styles, comboBoxItemStyles];

  static override properties = {
    value: { type: String, noAccessor: true },
    disabled: { type: Boolean, reflect: true },
    defaultSelected: { type: Boolean, attribute: 'selected' },
    selected: { type: Boolean, attribute: false },
  };

  /** Cannot be chosen; skipped by the keyboard. */
  declare disabled: boolean;
  /**
   * Selected when the page loads and after a form reset: the `selected` attribute, as on
   * `<option>`. The combo box's current choice is `selected`.
   */
  declare defaultSelected: boolean;
  /** Whether this is the combo box's current selection. Set by the combo box. */
  declare selected: boolean;

  #value: string | null = null;

  constructor() {
    super();
    this.disabled = false;
    this.defaultSelected = false;
    this.selected = false;
    this.internals.role = 'option';
  }

  /** The submitted value: the `value` attribute, else the text. */
  get value(): string {
    return this.#value ?? this.label;
  }
  set value(value: string | null) {
    const old = this.#value;
    this.#value = value;
    this.requestUpdate('value', old);
  }

  /** The item's text, whitespace collapsed. */
  get label(): string {
    return (this.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  override render() {
    return html`<span class="focus-ring"></span><span class="pill"></span><span class="label"><slot></slot></span>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.internals.ariaSelected = this.selected ? 'true' : 'false';
    this.internals.ariaDisabled = this.disabled ? 'true' : null;
    this.setState('selected', this.selected);
    // Focusable by the combo box's keyboard handling, never a Tab stop; disabled items not at all.
    if (this.disabled) this.removeAttribute('tabindex');
    else if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-combo-box-item': WinComboBoxItem;
  }
}
