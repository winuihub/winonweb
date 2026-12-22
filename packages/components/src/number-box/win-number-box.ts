import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { WinTextControl, type InputAria } from '../text-box/text-control-base.js';
import { evaluateExpression } from './expression.js';
import { numberBoxStyles } from './number-box.styles.js';

/** Segoe Fluent Icons ChevronUp / ChevronDown, WinUI's spin button glyphs. */
const UP_GLYPH = '\uE70E';
const DOWN_GLYPH = '\uE70D';
/** Segoe Fluent Icons, WinUI's compact-mode PopupIndicator. */
const POPUP_INDICATOR_GLYPH = '\uEC8F';

/** RepeatButton defaults (Microsoft Learn): Delay 250 ms, Interval 250 ms. */
const REPEAT_DELAY = 250;
const REPEAT_INTERVAL = 250;

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

/** WinUI NumberBoxSpinButtonPlacementMode. */
export type NumberBoxSpinButtons = 'hidden' | 'inline' | 'compact';
/** WinUI NumberBoxValidationMode: `overwrite` is InvalidInputOverwritten, `none` is Disabled. */
export type NumberBoxValidation = 'overwrite' | 'none';

/** Turns values into text and back (WinUI NumberFormatter: INumberFormatter2 + INumberParser). */
export interface NumberBoxFormatter {
  format(value: number): string;
  /** The number the text stands for, or null when it is not one. */
  parse(text: string): number | null;
}

/**
 * The default formatter, as WinUI's: the user's locale, no grouping, at least one integer
 * digit, no forced fraction digits, values rounded to 10 significant digits for display.
 */
export function defaultNumberFormatter(locale?: string): NumberBoxFormatter {
  const fmt = new Intl.NumberFormat(locale, { useGrouping: false, maximumSignificantDigits: 10 });
  const parts = new Intl.NumberFormat(locale).formatToParts(-12345.6);
  const decimal = parts.find((p) => p.type === 'decimal')?.value ?? '.';
  const group = parts.find((p) => p.type === 'group')?.value;
  const minus = parts.find((p) => p.type === 'minusSign')?.value ?? '-';
  return {
    format: (value) => fmt.format(Object.is(value, -0) ? 0 : value),
    parse: (text) => {
      let t = text.trim();
      if (group) t = t.split(group).join('');
      t = t.replace(/[\s\u00A0\u202F]/g, '');
      if (minus !== '-') t = t.split(minus).join('-');
      if (decimal !== '.') t = t.split(decimal).join('.');
      if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t)) return null;
      const n = Number(t);
      return Number.isFinite(n) ? n : null;
    },
  };
}

const numberOrNaN = {
  fromAttribute: (v: string | null) => (v === null || v.trim() === '' ? NaN : Number(v)),
  toAttribute: (v: number) => (Number.isNaN(v) ? null : String(v)),
};

/**
 * A WinUI NumberBox.
 *
 * @summary Numeric entry with WinUI's value semantics: the text is committed on Enter, on blur and before a step; arrows, Page Up/Down, the wheel and optional spin buttons step it; values clamp to min/max; empty is NaN. Optional expression input (`1 + 2^2`).
 *
 * `value` changes when text is committed, not on every keystroke, as in WinUI: typing
 * fires `input` with the value unchanged, and a committed change fires `change`.
 *
 * @slot header - Rich header content; overrides the `header` attribute.
 * @slot description - Rich description content; overrides the `description` attribute.
 *
 * @csspart header - The header label above the box.
 * @csspart base - The box: fill, border and focus underline.
 * @csspart input - The native `<input>` (role spinbutton).
 * @csspart placeholder - The placeholder text.
 * @csspart clear-button - The delete button shown while focused and not empty.
 * @csspart spin-up - The inline up spin button.
 * @csspart spin-down - The inline down spin button.
 * @csspart popup-indicator - The compact-mode indicator glyph.
 * @csspart popup - The compact-mode spin popup.
 * @csspart description - The description below the box.
 *
 * @fires input - The text was edited (composed, from the inner input); `value` is not yet updated.
 * @fires change - `value` changed through the user (commit, step, spin button, wheel).
 */
export class WinNumberBox extends WinTextControl {
  static override styles = [WinTextControl.styles, numberBoxStyles];

  static override properties: PropertyDeclarations = {
    value: { type: Number, converter: numberOrNaN },
    // Not reflected: the defaults are +-Number.MAX_VALUE (WinUI's +-DBL_MAX).
    min: { type: Number },
    max: { type: Number },
    step: { type: Number, reflect: true },
    largeChange: { type: Number, reflect: true, attribute: 'large-change' },
    spinButtons: { type: String, reflect: true, attribute: 'spin-buttons' },
    wrap: { type: Boolean, reflect: true },
    acceptsExpression: { type: Boolean, reflect: true, attribute: 'accepts-expression' },
    validation: { type: String, reflect: true },
    formatter: { attribute: false },
    _text: { state: true, attribute: false },
    _popupOpen: { state: true, attribute: false },
    _pressed: { state: true, attribute: false },
  };

  /** The number (WinUI Value); NaN when empty. */
  declare value: number;
  /** WinUI Minimum. */
  declare min: number;
  /** WinUI Maximum. */
  declare max: number;
  /** WinUI SmallChange: a spin button, arrow key or wheel step. */
  declare step: number;
  /** WinUI LargeChange: a Page Up / Page Down step. */
  declare largeChange: number;
  /** WinUI SpinButtonPlacementMode. */
  declare spinButtons: NumberBoxSpinButtons;
  /** WinUI IsWrapEnabled: stepping past one bound lands on the other. */
  declare wrap: boolean;
  /** WinUI AcceptsExpression: `+ - * / ^` and parentheses are evaluated on commit. */
  declare acceptsExpression: boolean;
  /** WinUI ValidationMode: `overwrite` reverts invalid text and clamps; `none` keeps it. */
  declare validation: NumberBoxValidation;
  /** WinUI NumberFormatter. Defaults to the user's locale, no grouping, 10 significant digits. */
  declare formatter: NumberBoxFormatter | undefined;
  declare private _text: string;
  declare private _popupOpen: boolean;
  declare private _pressed: 'up' | 'down' | null;

  #defaultFormatter?: NumberBoxFormatter;
  #repeatTimer?: ReturnType<typeof setTimeout>;
  #initialized = false;

  constructor() {
    super();
    this.value = NaN;
    this.min = -Number.MAX_VALUE;
    this.max = Number.MAX_VALUE;
    this.step = 1;
    this.largeChange = 10;
    this.spinButtons = 'hidden';
    this.wrap = false;
    this.acceptsExpression = false;
    this.validation = 'overwrite';
    this._text = '';
    this._popupOpen = false;
    this._pressed = null;
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('wheel', this.#onWheel, { passive: false });
  }

  /** The value a form reset returns to: the `value` attribute. */
  get defaultValue(): number {
    return numberOrNaN.fromAttribute(this.getAttribute('value'));
  }
  set defaultValue(value: number) {
    const attr = numberOrNaN.toAttribute(value);
    if (attr === null) this.removeAttribute('value');
    else this.setAttribute('value', attr);
  }

  /** Add `n` steps (SmallChange), as the up spin button does. */
  stepUp(n = 1): void {
    this.#stepValue(this.step * n, false);
  }

  /** Subtract `n` steps (SmallChange), as the down spin button does. */
  stepDown(n = 1): void {
    this.#stepValue(-this.step * n, false);
  }

  protected get text(): string {
    return this._text;
  }
  protected set text(value: string) {
    this._text = value;
  }

  protected override get defaultInputMode(): string {
    return this.acceptsExpression ? 'text' : 'decimal';
  }

  protected override inputAria(): InputAria {
    const finite = (n: number) => (Number.isFinite(n) && Math.abs(n) !== Number.MAX_VALUE ? n : undefined);
    return {
      role: 'spinbutton',
      valueNow: Number.isNaN(this.value) ? undefined : this.value,
      valueMin: finite(this.min),
      valueMax: finite(this.max),
      valueText: Number.isNaN(this.value) ? undefined : this.#format(this.value),
      spellcheck: 'false',
    };
  }

  protected override formValue(): string {
    return Number.isNaN(this.value) ? '' : String(this.value);
  }

  /** WinUI commits on Enter, blur and steps, not on the input's own change event. */
  protected override commitText(): void {}

  protected override onInputKeyDown(e: KeyboardEvent): void {
    if (e.isComposing) return;
    const steps: Record<string, number> = {
      ArrowUp: this.step,
      ArrowDown: -this.step,
      PageUp: this.largeChange,
      PageDown: -this.largeChange,
    };
    if (e.key in steps && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      if (!this.readOnly) this.#stepValue(steps[e.key], true);
    } else if (e.key === 'Enter') {
      this.#validateInput();
    } else if (e.key === 'Escape') {
      this.#updateTextToValue();
    }
  }

  get #enabledSpin(): { up: boolean; down: boolean } {
    const v = this.value;
    if (Number.isNaN(v) || this.isDisabled || this.readOnly) return { up: false, down: false };
    if (this.wrap || this.validation !== 'overwrite') return { up: true, down: true };
    return { up: v < this.max, down: v > this.min };
  }

  #renderSpin(dir: 'up' | 'down', enabled: boolean, inPopup: boolean) {
    return html`<button
      part=${inPopup ? nothing : `spin-${dir}`}
      class="spin ${dir} ${this._pressed === dir ? 'pressed' : ''}"
      type="button"
      tabindex="-1"
      aria-label=${dir === 'up' ? 'Increase' : 'Decrease'}
      ?disabled=${!enabled}
      @pointerdown=${(e: PointerEvent) => this.#onSpinDown(e, dir)}
      @pointerup=${this.#stopRepeat}
      @pointercancel=${this.#stopRepeat}
      @lostpointercapture=${this.#stopRepeat}
      @mousedown=${this.keepFocus}
      @click=${(e: MouseEvent) => this.#onSpinClick(e, dir)}
    >
      <span aria-hidden="true">${dir === 'up' ? UP_GLYPH : DOWN_GLYPH}</span>
    </button>`;
  }

  protected override renderTrailing(): unknown {
    const { up, down } = this.#enabledSpin;
    if (this.spinButtons === 'inline') {
      return html`${this.#renderSpin('up', up, false)}${this.#renderSpin('down', down, false)}`;
    }
    if (this.spinButtons === 'compact') {
      return html`<span part="popup-indicator" class="indicator" aria-hidden="true">${POPUP_INDICATOR_GLYPH}</span>`;
    }
    return nothing;
  }

  protected override renderAfterBox(): unknown {
    if (this.spinButtons !== 'compact') return nothing;
    const { up, down } = this.#enabledSpin;
    return html`<div part="popup" class="popup ${this._popupOpen ? 'open' : ''}" popover="manual">
      ${this.#renderSpin('up', up, true)}${this.#renderSpin('down', down, true)}
    </div>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!this.#initialized) {
      this.#initialized = true;
      this.#coerceValue();
      this._text = this.#textFor(this.value);
      return;
    }
    if (changed.has('min') && this.min > this.max) this.max = this.min;
    if (changed.has('max') && this.max < this.min) this.min = this.max;
    if (changed.has('value') || changed.has('min') || changed.has('max') || changed.has('validation')) this.#coerceValue();
    if (changed.has('value') || changed.has('formatter')) this._text = this.#textFor(this.value);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('_popupOpen')) this.#syncPopup();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#stopRepeat();
    this.#unlistenViewport();
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
    this._text = this.#textFor(this.value);
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state === '' ? NaN : Number(state);
  }

  // --- WinUI NumberBox.cpp ---------------------------------------------------------

  #format(value: number): string {
    return (this.formatter ?? (this.#defaultFormatter ??= defaultNumberFormatter())).format(value);
  }

  #parse(text: string): number | null {
    return (this.formatter ?? (this.#defaultFormatter ??= defaultNumberFormatter())).parse(text);
  }

  #textFor(value: number): string {
    return Number.isNaN(value) ? '' : this.#format(value);
  }

  /** CoerceValue: clamp to [min, max] when invalid input is overwritten. */
  #coerceValue(): void {
    const v = this.value;
    if (Number.isNaN(v) || this.validation !== 'overwrite') return;
    if (v > this.max) this.value = this.max;
    else if (v < this.min) this.value = this.min;
  }

  #clamp(v: number): number {
    if (Number.isNaN(v) || this.validation !== 'overwrite') return v;
    return Math.min(this.max, Math.max(this.min, v));
  }

  /** Set the value from the user: clamp, update the text, fire change if it changed. */
  #commitValue(v: number): void {
    const next = this.#clamp(v);
    const prev = this.value;
    this.value = next;
    this._text = this.#textFor(next);
    // The text may be unchanged while the input shows something else (1 + 2 -> 3).
    const input = this.input;
    if (input) input.value = this._text;
    if (next !== prev && !(Number.isNaN(next) && Number.isNaN(prev))) {
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  /** UpdateTextToValue: show the formatted value (Escape, invalid input). */
  #updateTextToValue(): void {
    this._text = this.#textFor(this.value);
    const input = this.input;
    if (input) input.value = this._text;
  }

  /** ValidateInput: parse the text (or evaluate it) and commit. */
  #validateInput(): void {
    const text = this._text.trim();
    if (!text) {
      this.#commitValue(NaN);
      return;
    }
    const parsed = this.acceptsExpression ? evaluateExpression(text, (t) => this.#parse(t)) : this.#parse(text);
    if (parsed === null) {
      if (this.validation === 'overwrite') this.#updateTextToValue();
      return;
    }
    this.#commitValue(parsed);
  }

  /** StepValue: validate, add, wrap, commit, caret to the end. */
  #stepValue(change: number, fromUser: boolean): void {
    this.#validateInput();
    let v = this.value;
    if (Number.isNaN(v)) return;
    v += change;
    if (this.wrap) {
      if (v > this.max) v = this.min;
      else if (v < this.min) v = this.max;
    }
    if (fromUser) this.#commitValue(v);
    else {
      this.value = this.#clamp(v);
      this._text = this.#textFor(this.value);
    }
    const input = this.input;
    if (input && this.matches(':focus-within')) {
      input.value = this._text;
      input.setSelectionRange(this._text.length, this._text.length);
    }
  }

  // --- Events ------------------------------------------------------------------------

  #onFocusIn = (e: FocusEvent): void => {
    // Focus arriving from outside (not a move within the shadow root).
    if (e.relatedTarget && this.contains(e.relatedTarget as Node)) return;
    this.input?.select();
    if (this.spinButtons === 'compact' && !this.isDisabled) this._popupOpen = true;
  };

  #onFocusOut = (e: FocusEvent): void => {
    const to = e.relatedTarget as Node | null;
    if (to && (this.contains(to) || this.shadowRoot?.contains(to))) return;
    this.#stopRepeat();
    this.#validateInput();
    this._popupOpen = false;
  };

  #onWheel = (e: WheelEvent): void => {
    if (!this.matches(':focus-within') || this.isDisabled || this.readOnly || e.deltaY === 0) return;
    e.preventDefault();
    this.#stepValue(e.deltaY < 0 ? this.step : -this.step, true);
  };

  /** RepeatButton (ClickMode Press): step on press, then repeat while held. */
  #onSpinDown(e: PointerEvent, dir: 'up' | 'down'): void {
    e.preventDefault();
    if (e.button !== 0) return;
    const button = e.currentTarget as HTMLButtonElement;
    if (button.disabled) return;
    try {
      button.setPointerCapture(e.pointerId);
    } catch {
      // A synthetic event has no active pointer; pointerup still ends the repeat.
    }
    this._pressed = dir;
    const step = () => {
      const { up, down } = this.#enabledSpin;
      if ((dir === 'up' && !up) || (dir === 'down' && !down)) return this.#stopRepeat();
      this.#stepValue(dir === 'up' ? this.step : -this.step, true);
    };
    step();
    const repeat = () => {
      step();
      if (this._pressed) this.#repeatTimer = setTimeout(repeat, REPEAT_INTERVAL);
    };
    clearTimeout(this.#repeatTimer);
    this.#repeatTimer = setTimeout(repeat, REPEAT_DELAY);
  }

  #stopRepeat = (): void => {
    clearTimeout(this.#repeatTimer);
    this.#repeatTimer = undefined;
    this._pressed = null;
  };

  /** A click with no pointer press behind it: assistive tech or `click()`. */
  #onSpinClick(e: MouseEvent, dir: 'up' | 'down'): void {
    if (e.detail > 0) return;
    this.#stepValue(dir === 'up' ? this.step : -this.step, true);
  }

  // --- Compact popup -------------------------------------------------------------------

  get #popup(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null;
  }

  #syncPopup(): void {
    const popup = this.#popup;
    if (!popup) return;
    if (this._popupOpen) {
      if (supportsPopover && !popup.matches(':popover-open')) popup.showPopover();
      this.#positionPopup();
      window.addEventListener('scroll', this.#positionPopup, true);
      window.addEventListener('resize', this.#positionPopup);
    } else {
      this.#unlistenViewport();
      if (supportsPopover && popup.matches(':popover-open')) popup.hidePopover();
    }
  }

  #unlistenViewport(): void {
    window.removeEventListener('scroll', this.#positionPopup, true);
    window.removeEventListener('resize', this.#positionPopup);
  }

  /** Popup HorizontalOffset -21 and VerticalOffset -27 from the box's top-right corner. */
  #positionPopup = (): void => {
    const popup = this.#popup;
    const base = this.renderRoot?.querySelector<HTMLElement>('.base');
    if (!popup || !base) return;
    const box = base.getBoundingClientRect();
    popup.style.left = `${box.right - 21}px`;
    popup.style.top = `${box.top - 27}px`;
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-number-box': WinNumberBox;
  }
}
