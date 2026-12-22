import { html, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { autoSuggestBoxItemStyles } from './auto-suggest-box-item.styles.js';

/**
 * A suggestion in a `win-auto-suggest-box`.
 *
 * @summary One of the suggestions under the box. Choosing it puts its text in the box. Exposed as an option.
 *
 * @slot - The suggestion: text, or more than that with a `value`.
 *
 * @cssstate selected - The suggestion the arrow keys are on.
 */
export class WinAutoSuggestBoxItem extends WinElement {
  static override styles = [WinElement.styles, autoSuggestBoxItemStyles];

  static override properties = {
    value: { type: String, noAccessor: true },
    selected: { type: Boolean, attribute: false },
  };

  /** Whether the arrow keys are on this suggestion. Set by the box. */
  declare selected: boolean;

  #value: string | null = null;
  #data: unknown;

  constructor() {
    super();
    this.selected = false;
    this.internals.role = 'option';
  }

  /** The text that goes into the box: the `value` attribute, else the item's own text. */
  get value(): string {
    return this.#value ?? (this.textContent ?? '').replace(/\s+/g, ' ').trim();
  }
  set value(value: string | null) {
    const old = this.#value;
    this.#value = value;
    this.requestUpdate('value', old);
  }

  /** What the box's events report as the suggestion: anything you set here, else `value`. */
  get data(): unknown {
    return this.#data === undefined ? this.value : this.#data;
  }
  set data(data: unknown) {
    this.#data = data;
  }

  override render() {
    return html`<span class="fill"></span><span class="indicator" ?hidden=${!this.selected}></span
      ><span class="content"><slot></slot></span>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.internals.ariaSelected = String(this.selected);
    this.setState('selected', this.selected);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-auto-suggest-box-item': WinAutoSuggestBoxItem;
  }
}
