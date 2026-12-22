import { html, type PropertyValues } from 'lit';
import { WinElement, WinFormElement } from '../base/win-element.js';
import { roundUpHeights } from '../base/layout-round.js';
import { LayoutRounding } from '../base/layout-rounding.js';
import { radioButtonStyles } from './radio-button.styles.js';

const GROUP_TAG = 'win-radio-group';

/**
 * A WinUI RadioButton.
 *
 * @summary One option of a mutually exclusive set. Radios in the same `<win-radio-group>`, or with the same `name` in the same form (or document), form a group, as `<input type=radio>` does.
 *
 * @slot - The label (WinUI's Content). Wraps; clicking it selects the option.
 *
 * @csspart base - Root row: ring and label.
 * @csspart control - The 20px ring.
 * @csspart dot - The inner dot shown when checked.
 * @csspart label - Wrapper around the label slot.
 *
 * @cssstate pressed - Held down with Space.
 *
 * @fires input - The user selected this option.
 * @fires change - The user selected this option.
 */
export class WinRadioButton extends WinFormElement {
  static override styles = [WinElement.styles, radioButtonStyles];

  static override properties = {
    checked: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    value: { type: String },
    _hasLabel: { state: true, attribute: false },
  };

  /** Selected (WinUI IsChecked). Checking one option clears the others in its group. */
  declare checked: boolean;
  /** The form cannot be submitted until an option of the group is checked. */
  declare required: boolean;
  /** Submitted as `name=value` while checked. Defaults to `on`, as for `<input type=radio>`. */
  declare value: string;
  declare private _hasLabel: boolean;

  /** The state a form reset returns to: the `checked` attribute present at first connection. */
  defaultChecked = false;
  #defaultsCaptured = false;
  #spacePressed = false;
  #lastGroup: WinRadioButton[] = [];
  #ready = false;

  constructor() {
    super();
    new LayoutRounding(this, '.label', () => roundUpHeights([this.renderRoot.querySelector<HTMLElement>('.label')]));
    this.checked = false;
    this.required = false;
    this.value = 'on';
    this._hasLabel = false;
    this.internals.role = 'radio';
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('keyup', this.#onKeyUp);
    this.addEventListener('blur', this.#clearKeyPress);
  }

  override connectedCallback(): void {
    if (!this.#defaultsCaptured) {
      this.#defaultsCaptured = true;
      this.defaultChecked = this.hasAttribute('checked');
    }
    super.connectedCallback();
    this.#ready = true;
    // A checked newcomer wins, as when a checked radio is inserted into a group.
    if (this.checked) this.#uncheckOthers();
    this.#syncGroup();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#ready = false;
    // Detached, the radio can no longer find a name-based group: use the last one seen.
    const peers = this.#lastGroup.filter((r) => r !== this);
    this.#lastGroup = [];
    queueMicrotask(() => peers.forEach((r) => r.#syncSelf()));
  }

  override render() {
    return html`<div part="base" class="base">
      <span class="focus-ring"></span>
      <span part="control" class="ring">
        <span class="pressed-dot"></span>
        <span part="dot" class="dot"></span>
      </span>
      <span part="label" class="label" ?hidden=${!this._hasLabel}
        ><span><slot @slotchange=${this.#onSlotChange}></slot></span
      ></span>
    </div>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('checked') && this.checked && this.isConnected) this.#uncheckOthers();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('checked') || changed.has('value') || changed.has('name')) {
      this.internals.ariaChecked = this.checked ? 'true' : 'false';
      this.internals.setFormValue(this.checked ? this.value : null, this.checked ? 'checked' : 'unchecked');
    }
    if (changed.has('checked') || changed.has('required') || changed.has('name') || changed.has('disabled')) {
      // After a rename, the group it left needs a new tab stop too.
      const left = changed.has('name') ? this.#lastGroup.filter((r) => r !== this) : [];
      this.#syncGroup();
      for (const r of left) r.#syncSelf();
    }
  }

  formResetCallback(): void {
    this.checked = this.defaultChecked;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state === 'checked';
  }

  /**
   * The radios this one is exclusive with, itself included, in document order. Elements
   * not upgraded yet are left out; they sync the group when they upgrade.
   */
  get group(): WinRadioButton[] {
    const isRadio = (r: Element): r is WinRadioButton => r instanceof WinRadioButton;
    const container = this.closest(GROUP_TAG);
    if (container) {
      return [...container.querySelectorAll(this.localName)].filter(isRadio).filter((r) => r.closest(GROUP_TAG) === container);
    }
    if (!this.name || !this.isConnected) return [this];
    const root = this.getRootNode() as Document | ShadowRoot;
    const form = this.form;
    return [...root.querySelectorAll(this.localName)]
      .filter(isRadio)
      .filter((r) => r.name === this.name && r.form === form && !r.closest(GROUP_TAG));
  }

  /** Roving tab stop: the checked option, or the first enabled one when none is checked. */
  protected override get isTabStop(): boolean {
    const group = this.group;
    if (group.length < 2) return true;
    const enabled = group.filter((r) => !r.isDisabled);
    const checked = enabled.find((r) => r.checked);
    return (checked ?? enabled[0]) === this;
  }

  #peers(): WinRadioButton[] {
    return this.group.filter((r) => r !== this);
  }

  #uncheckOthers(): void {
    for (const r of this.#peers()) if (r.checked) r.checked = false;
  }

  /** Re-derive tab stops and group validity for every member. */
  #syncGroup(): void {
    for (const r of this.group) r.#syncSelf();
  }

  #syncSelf(): void {
    /*
     * Parsed markup constructs every radio before any connectedCallback runs, so a peer
     * can be in the document but not set up yet. Touching it then would put our tabindex
     * where its connectedCallback reads the author's. It syncs itself when it connects.
     */
    if (!this.#ready) return;
    this.syncFocusability();
    const group = this.group;
    this.#lastGroup = group;
    const required = group.some((r) => r.required);
    const missing = required && !group.some((r) => r.checked);
    this.internals.ariaRequired = required ? 'true' : null;
    const anchor = this.renderRoot.querySelector<HTMLElement>('.ring') ?? undefined;
    this.internals.setValidity(missing ? { valueMissing: true } : {}, missing ? 'Select one of these options.' : '', anchor);
  }

  /** Check this option as a user would, firing input and change if it was not checked. */
  select(): void {
    if (this.checked) return;
    this.checked = true;
    // Now, and not with the next rendering: handlers read the group's value.
    this.#uncheckOthers();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #onSlotChange(e: Event): void {
    const nodes = (e.target as HTMLSlotElement).assignedNodes({ flatten: true });
    this._hasLabel = nodes.some((n) => n.nodeType === Node.ELEMENT_NODE || !!n.textContent?.trim());
  }

  #onClick = (e: MouseEvent): void => {
    if (this.isDisabled || e.defaultPrevented) return;
    this.select();
  };

  /*
   * Arrow keys move focus and selection to the next or previous enabled option,
   * wrapping (WinUI RadioButtons; also what <input type=radio> does). Space presses.
   */
  #onKeyDown = (e: KeyboardEvent): void => {
    if (this.isDisabled || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      this.#spacePressed = true;
      this.setState('pressed', true);
      return;
    }
    const rtl = getComputedStyle(this).direction === 'rtl';
    const step =
      e.key === 'ArrowDown' ? 1
      : e.key === 'ArrowUp' ? -1
      : e.key === 'ArrowRight' ? (rtl ? -1 : 1)
      : e.key === 'ArrowLeft' ? (rtl ? 1 : -1)
      : 0;
    if (!step) return;
    const options = this.group.filter((r) => !r.isDisabled);
    if (options.length < 2) return;
    e.preventDefault();
    const next = options[(options.indexOf(this) + step + options.length) % options.length];
    next.focus();
    next.select();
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
    'win-radio-button': WinRadioButton;
  }
}
