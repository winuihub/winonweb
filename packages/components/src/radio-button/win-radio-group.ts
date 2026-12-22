import { html, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { radioGroupStyles } from './radio-button.styles.js';
import type { WinRadioButton } from './win-radio-button.js';

/**
 * A WinUI RadioButtons control.
 *
 * @summary Groups `<win-radio-button>` children into one exclusive set with a header, laid out in up to `max-columns` columns. Exposed as a radiogroup.
 *
 * @slot - The `<win-radio-button>` options.
 * @slot header - Rich header content; overrides the `header` attribute.
 *
 * @csspart header - The header above the options.
 * @csspart items - The grid of options.
 *
 * @cssstate disabled - The group is inside a disabled `<fieldset>`.
 *
 * @fires change - Bubbles from the option the user selected.
 */
export class WinRadioGroup extends WinElement {
  static override styles = [WinElement.styles, radioGroupStyles];

  /* Form-associated only to learn about a disabled <fieldset>; it submits nothing itself. */
  static formAssociated = true;

  static override properties = {
    header: { type: String, reflect: true },
    maxColumns: { type: Number, reflect: true, attribute: 'max-columns' },
    _rows: { state: true, attribute: false },
    _hasHeaderSlot: { state: true, attribute: false },
  };

  /** Header text above the options (WinUI Header); also the group's accessible name. */
  declare header: string;
  /** Options fill columns top to bottom, at most this many columns (WinUI MaxColumns). */
  declare maxColumns: number;
  declare private _rows: number;
  declare private _hasHeaderSlot: boolean;

  /** A value or an index that had no option yet, and whether an attribute said so: a reset returns to that. */
  #pending: { wanted: string | number; fromAttribute: boolean } | null = null;
  #hasDefault = false;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'value', 'selected-index'];
  }

  constructor() {
    super();
    this.header = '';
    this.maxColumns = 1;
    this._rows = 1;
    this._hasHeaderSlot = false;
    this.internals.role = 'radiogroup';
    this.addEventListener('change', () => (this.#pending = null));
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if ((name !== 'value' && name !== 'selected-index') || old === value || value === null) return;
    // The value says more than the index.
    if (name === 'selected-index' && this.hasAttribute('value')) return;
    this.#pending = { wanted: name === 'value' ? value : Number(value), fromAttribute: true };
    // The options of the first markup are not there yet, or not ready.
    if (this.hasUpdated) this.#choosePending();
  }

  /** The options, in document order. */
  get options(): WinRadioButton[] {
    return [...this.querySelectorAll<WinRadioButton>('win-radio-button')].filter((r) => r.closest('win-radio-group') === this);
  }

  /**
   * The checked option's `value`, or `null`. Setting it checks the first option with that value. The attribute
   * is the one to start with, and an option with `checked` counts for more.
   * @attr value
   */
  get value(): string | null {
    return this.options.find((r) => r.checked)?.value ?? null;
  }
  set value(value: string | null) {
    this.#choose(value);
  }

  /**
   * Index of the checked option (WinUI SelectedIndex), or -1. The attribute is the one to start with.
   * @attr selected-index
   */
  get selectedIndex(): number {
    return this.options.findIndex((r) => r.checked);
  }
  set selectedIndex(index: number) {
    this.#choose(index >= 0 ? index : null);
  }

  #find(wanted: string | number): WinRadioButton | undefined {
    return typeof wanted === 'number' ? this.options[wanted] : this.options.find((r) => r.value === wanted);
  }

  #choose(wanted: string | number | null): void {
    const target = wanted === null ? undefined : this.#find(wanted);
    // Frameworks can set it before the options exist: it waits for its option.
    this.#pending = target || wanted === null ? null : { wanted, fromAttribute: false };
    for (const r of this.options) r.checked = r === target;
  }

  #choosePending(): void {
    const pending = this.#pending;
    const target = pending && this.#find(pending.wanted);
    if (!target) return;
    this.#pending = null;
    if (pending.fromAttribute) {
      if (!this.#hasDefault && this.options.some((r) => r.defaultChecked)) return;
      this.#hasDefault = true;
      for (const r of this.options) r.defaultChecked = r === target;
    }
    for (const r of this.options) r.checked = r === target;
  }

  formDisabledCallback(disabled: boolean): void {
    this.setState('disabled', disabled);
  }

  override render() {
    const showHeader = this._hasHeaderSlot || !!this.header;
    return html`<div part="header" class="header" ?hidden=${!showHeader}>
        <slot name="header" @slotchange=${this.#onHeaderSlotChange}>${this.header}</slot>
      </div>
      <div part="items" class="items" style="--_rows: ${this._rows}">
        <slot @slotchange=${this.#onSlotChange}></slot>
      </div>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has('maxColumns')) this.#layout();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('header')) this.internals.ariaLabel = this.header || null;
  }

  #onSlotChange(): void {
    this.#choosePending();
    this.#layout();
  }

  #onHeaderSlotChange(e: Event): void {
    // Without `flatten`: the fallback (the `header` text) does not count as slotted.
    this._hasHeaderSlot = (e.target as HTMLSlotElement).assignedNodes().length > 0;
  }

  /* ColumnMajorUniformToLargestGridLayout: rows = ceil(items / columns). */
  #layout(): void {
    const count = [...this.children].filter((c) => !c.slot).length;
    const columns = Math.max(1, Math.floor(this.maxColumns) || 1);
    this._rows = Math.max(1, Math.ceil(count / columns));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-radio-group': WinRadioGroup;
  }
}
