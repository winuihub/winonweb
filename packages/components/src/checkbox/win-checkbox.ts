import { html, type PropertyValues } from 'lit';
import { WinElement, WinFormElement } from '../base/win-element.js';
import { roundUpHeights } from '../base/layout-round.js';
import { LayoutRounding } from '../base/layout-rounding.js';
import { checkboxStyles } from './checkbox.styles.js';

/**
 * A WinUI CheckBox.
 *
 * @summary Selects or clears an option; optionally shows a mixed (indeterminate) state.
 *
 * @slot - The label (WinUI's Content). Wraps; clicking it toggles the box.
 *
 * @csspart base - Root row: box and label.
 * @csspart control - The 20x20 box.
 * @csspart glyph - The check mark / indeterminate dash (inline SVG).
 * @csspart label - Wrapper around the label slot.
 *
 * @cssstate pressed - The box is held down with Space.
 *
 * @fires input - The user changed the state.
 * @fires change - The user changed the state.
 */
export class WinCheckbox extends WinFormElement {
  static override styles = [WinElement.styles, checkboxStyles];

  static override properties = {
    checked: { type: Boolean, reflect: true },
    indeterminate: { type: Boolean, reflect: true },
    threeState: { type: Boolean, reflect: true, attribute: 'three-state' },
    required: { type: Boolean, reflect: true },
    value: { type: String },
    _hasLabel: { state: true, attribute: false },
  };

  /** Checked (WinUI IsChecked == true). */
  declare checked: boolean;
  /** Mixed state (WinUI IsChecked == null). Takes visual precedence over `checked`. */
  declare indeterminate: boolean;
  /** Clicking cycles checked -> indeterminate -> unchecked (WinUI IsThreeState). */
  declare threeState: boolean;
  /** The form cannot be submitted unless the box is checked. */
  declare required: boolean;
  /** Submitted as `name=value` while checked. Defaults to `on`, as for `<input type=checkbox>`. */
  declare value: string;
  declare private _hasLabel: boolean;

  /** The state a form reset returns to: the `checked` attribute present at first connection. */
  defaultChecked = false;
  #defaultIndeterminate = false;
  #defaultsCaptured = false;
  #spacePressed = false;

  constructor() {
    super();
    new LayoutRounding(this, '.label', () => roundUpHeights([this.renderRoot.querySelector<HTMLElement>('.label')]));
    this.checked = false;
    this.indeterminate = false;
    this.threeState = false;
    this.required = false;
    this.value = 'on';
    this._hasLabel = false;
    this.internals.role = 'checkbox';
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('keyup', this.#onKeyUp);
    this.addEventListener('blur', this.#clearKeyPress);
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
      <span part="control" class="box">
        <svg part="glyph" class="glyph" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path class="check" pathLength="1" d="M5.375 10.625 8.5 13.75 14.875 7.375" stroke-width="1.25" />
          <path class="dash" d="M5.75 9.9H14.25" stroke-width="1.25" stroke-linecap="butt" />
        </svg>
      </span>
      <span part="label" class="label" ?hidden=${!this._hasLabel}
        ><span><slot @slotchange=${this.#onSlotChange}></slot></span
      ></span>
    </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('checked') || changed.has('indeterminate') || changed.has('value')) {
      this.internals.ariaChecked = this.indeterminate ? 'mixed' : this.checked ? 'true' : 'false';
      const on = this.checked && !this.indeterminate;
      this.internals.setFormValue(on ? this.value : null, on ? 'checked' : this.indeterminate ? 'mixed' : 'unchecked');
    }
    if (changed.has('checked') || changed.has('indeterminate') || changed.has('required')) {
      this.internals.ariaRequired = this.required ? 'true' : null;
      const missing = this.required && !(this.checked && !this.indeterminate);
      const anchor = this.renderRoot.querySelector<HTMLElement>('.box') ?? undefined;
      this.internals.setValidity(missing ? { valueMissing: true } : {}, missing ? 'Check this box to continue.' : '', anchor);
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

  #onSlotChange(e: Event): void {
    const nodes = (e.target as HTMLSlotElement).assignedNodes({ flatten: true });
    this._hasLabel = nodes.some((n) => n.nodeType === Node.ELEMENT_NODE || !!n.textContent?.trim());
  }

  #onClick = (e: MouseEvent): void => {
    if (this.isDisabled || e.defaultPrevented) return;
    this.toggle();
  };

  // ButtonBase: Space shows the pressed state on KeyDown and toggles on KeyUp.
  #onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== ' ' || this.isDisabled || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (e.repeat) return;
    this.#spacePressed = true;
    this.setState('pressed', true);
  };

  #onKeyUp = (e: KeyboardEvent): void => {
    if (e.key !== ' ' || !this.#spacePressed) return;
    e.preventDefault();
    this.#clearKeyPress();
    if (!this.isDisabled) this.click();
  };

  #clearKeyPress = (): void => {
    this.#spacePressed = false;
    this.setState('pressed', false);
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-checkbox': WinCheckbox;
  }
}
