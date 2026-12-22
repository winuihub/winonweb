import { css, html, unsafeCSS, type PropertyDeclarations, type PropertyValues } from 'lit';
import { WinTextControl, type InputAria } from '../text-box/text-control-base.js';
import { MASK_FONT_FAMILY, MASK_FONT_URL } from './mask-font.js';

/** Segoe Fluent Icons RedEye, WinUI's RevealButton glyph. */
const REVEAL_GLYPH = '\uF78D';

const maskFontDocuments = new WeakSet<Document>();

/**
 * Register the mask font in a document. `@font-face` does not work inside a shadow root
 * in Chromium, so it goes to the document, limited by unicode-range to the two mask
 * characters: no other text can pick it up. Where a CSP refuses data: fonts, the
 * browser's own bullet shows instead.
 */
function registerMaskFont(doc: Document): void {
  const Sheet = doc.defaultView?.CSSStyleSheet;
  if (maskFontDocuments.has(doc) || !Sheet || !('adoptedStyleSheets' in doc)) return;
  maskFontDocuments.add(doc);
  try {
    const sheet = new Sheet();
    sheet.replaceSync(
      `@font-face { font-family: '${MASK_FONT_FAMILY}'; src: url(${MASK_FONT_URL}) format('truetype'); ` +
        `unicode-range: U+2022, U+25CF; font-display: block; }`,
    );
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
  } catch {
    // Constructable stylesheets unavailable: the native bullet stays.
  }
}

/**
 * WinUI draws the mask as U+25CF from Segoe UI Variable: 6 DIP dots every 8.591 DIP at
 * 14px (Gallery 2x). Browsers mask with their own character in the input's font
 * (Chromium and WebKit a 3.45px U+2022), so the masked input puts the mask font first.
 */
const passwordBoxStyles = css`
  .input[type='password'] {
    font-family: '${unsafeCSS(MASK_FONT_FAMILY)}', var(--win-font-family-small);
  }
`;

/** WinUI PasswordRevealMode. */
export type PasswordRevealMode = 'peek' | 'hidden' | 'visible';

/**
 * A WinUI PasswordBox.
 *
 * @summary Masked text entry with WinUI's reveal button. Wraps a native `<input type="password">`, so password managers, autofill and IME work as in any password field.
 *
 * The reveal button follows WinUI's rules (PasswordBox.cpp): it is offered only for a
 * password typed into an empty box, never for one put there by code or already there
 * when the box gets focus; it shows while the box is focused and wider than 5em, and
 * the password shows only while the button is held. Activating it without a pointer (a
 * screen reader, as UIA's Toggle) reveals until the text changes.
 *
 * @slot header - Rich header content; overrides the `header` attribute.
 * @slot description - Rich description content; overrides the `description` attribute.
 *
 * @csspart header - The header label above the box.
 * @csspart base - The box: fill, border and focus underline.
 * @csspart input - The native `<input>`.
 * @csspart placeholder - The placeholder text, drawn over the empty input as WinUI does.
 * @csspart reveal-button - The reveal ("Show password") button.
 * @csspart description - The description below the box.
 *
 * @fires input - The password changed (composed, from the inner input).
 * @fires change - The password was committed (blur after an edit).
 */
export class WinPasswordBox extends WinTextControl {
  static override styles = [WinTextControl.styles, passwordBoxStyles];

  static override properties: PropertyDeclarations = {
    value: { type: String },
    revealMode: { type: String, reflect: true, attribute: 'reveal-mode' },
    _canReveal: { state: true, attribute: false },
    _revealed: { state: true, attribute: false },
    _pressed: { state: true, attribute: false },
    _roomForReveal: { state: true, attribute: false },
  };

  /**
   * The password (WinUI Password). The `value` attribute sets it and is what a form
   * reset returns to; typing changes the property only.
   */
  declare value: string;
  /**
   * WinUI PasswordRevealMode: `peek` (default) offers the reveal button, `hidden` never
   * does, `visible` shows the password as plain text.
   */
  declare revealMode: PasswordRevealMode;
  declare private _canReveal: boolean;
  declare private _revealed: boolean;
  declare private _pressed: boolean;
  declare private _roomForReveal: boolean;

  /** The last value the user typed, to tell typing from a value set by code. */
  #typed = '';
  #resizeObserver?: ResizeObserver;

  constructor() {
    super();
    this.value = '';
    this.revealMode = 'peek';
    this._canReveal = false;
    this._revealed = false;
    this._pressed = false;
    this._roomForReveal = true;
    // WinUI: "Password reveal button should not appear if focus got moved to the
    // PasswordBox". Focus never leaves the input while the reveal button is pressed.
    this.addEventListener('focusin', () => {
      this._canReveal = false;
      this._revealed = false;
    });
  }

  /** The value a form reset returns to: the `value` attribute. */
  get defaultValue(): string {
    return this.getAttribute('value') ?? '';
  }
  set defaultValue(value: string) {
    this.setAttribute('value', value);
  }

  /** Whether the password is showing as plain text right now. */
  get passwordRevealed(): boolean {
    return this.revealMode === 'visible' || (this.revealMode === 'peek' && this._revealed);
  }

  protected get text(): string {
    return this.value;
  }
  /** Called by the base for the user's edits only. */
  protected set text(value: string) {
    // Offered only on the transition from empty to non-empty, withdrawn when emptied.
    if (!this.value && value) {
      this._canReveal = true;
      // The observer's first report can lag the first keystroke.
      this.#measureRoom();
    }
    if (!value) this._canReveal = false;
    // A toggle reveal (not a held press) ends when the content changes.
    if (this._revealed && !this._pressed && value !== this.value) this._revealed = false;
    this.value = value;
    this.#typed = value;
  }

  protected override get inputType(): string {
    return this.passwordRevealed ? 'text' : 'password';
  }

  protected override get showClearButton(): boolean {
    return false;
  }

  protected override inputAria(): InputAria {
    return { spellcheck: 'false', autocapitalize: 'off' };
  }

  get #showRevealButton(): boolean {
    return (
      this.revealMode === 'peek' && this._canReveal && this._roomForReveal && !this.isDisabled && !!this.value
    );
  }

  protected override renderTrailing(): unknown {
    return html`<button
      part="reveal-button"
      class="inner-button reveal ${this._pressed ? 'pressed' : ''}"
      type="button"
      tabindex="-1"
      aria-label="Show password"
      aria-pressed=${this._revealed ? 'true' : 'false'}
      ?hidden=${!this.#showRevealButton}
      @pointerdown=${this.#onRevealDown}
      @pointerup=${this.#onRevealUp}
      @pointercancel=${this.#onRevealUp}
      @lostpointercapture=${this.#onRevealUp}
      @mousedown=${this.keepFocus}
      @click=${this.#onRevealClick}
    >
      <span class="inner-button-visual" aria-hidden="true">${REVEAL_GLYPH}</span>
    </button>`;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    registerMaskFont(this.ownerDocument);
    // WinUI: "Minimum width for PasswordBox with RevealButton visible is 5em."
    if (typeof ResizeObserver !== 'undefined') {
      this.#resizeObserver ??= new ResizeObserver(() => this.#measureRoom());
      this.#resizeObserver.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#resizeObserver?.disconnect();
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    // A password set by code is never offered for reveal.
    if (changed.has('value') && this.value !== this.#typed) {
      this._canReveal = false;
      this._revealed = false;
      this.#typed = this.value;
    }
    if (changed.has('revealMode') && this.revealMode !== 'peek') this._revealed = false;
    if (!this.#showRevealButton && !this._pressed) this._revealed = false;
  }

  #selection: [number | null, number | null] | null = null;

  protected override update(changed: PropertyValues): void {
    // Switching the input between password and text must not move the caret.
    const input = this.input;
    this.#selection = input ? [input.selectionStart, input.selectionEnd] : null;
    super.update(changed);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const input = this.input;
    const sel = this.#selection;
    if (input && sel && this.matches(':focus-within') && (input.selectionStart !== sel[0] || input.selectionEnd !== sel[1])) {
      input.setSelectionRange(sel[0], sel[1]);
    }
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  #measureRoom(): void {
    const fontSize = parseFloat(getComputedStyle(this).fontSize) || 14;
    this._roomForReveal = this.getBoundingClientRect().width > fontSize * 5;
  }

  #onRevealDown = (e: PointerEvent): void => {
    e.preventDefault();
    if (e.button !== 0 || this.revealMode !== 'peek') return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // No active pointer with that id (a synthetic event): pointerup still ends the peek.
    }
    this._pressed = true;
    this._revealed = true;
  };

  #onRevealUp = (): void => {
    if (!this._pressed) return;
    this._pressed = false;
    this._revealed = false;
  };

  /** A click with no pointer press behind it: a screen reader or `click()`. */
  #onRevealClick = (e: MouseEvent): void => {
    if (e.detail > 0 || this.revealMode !== 'peek') return;
    this._revealed = !this._revealed;
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-password-box': WinPasswordBox;
  }
}
