import { LitElement, type CSSResultGroup, type CSSResultOrNative, type PropertyDeclarations, type PropertyValues } from 'lit';
import { accessibleText, referencedText } from './accessible-text.js';
import { systemColorsOnly } from './brushes.js';
import { baseStyles } from './styles.js';

/** What names or describes a control from the page. They are on the host. */
const NAMING = ['aria-label', 'aria-labelledby', 'aria-describedby'];

/**
 * Base for every `win-*` control.
 *
 * - The host is the focusable element and carries the ARIA role and states through
 *   `ElementInternals`, so the accessibility tree has one node per control and no
 *   `role`/`aria-*` attributes sprout on the light DOM.
 * - Transient visual states (pressed by keyboard) are exposed as custom states, e.g.
 *   `:host(:state(pressed))`.
 *
 * Properties are declared with `static properties` rather than decorators, so the
 * sources compile with any TypeScript-aware bundler without decorator transforms.
 */
export class WinElement extends LitElement {
  static override styles: CSSResultGroup = baseStyles;

  protected static override finalizeStyles(styles?: CSSResultGroup): CSSResultOrNative[] {
    const sheets = super.finalizeStyles(styles);
    const last = systemColorsOnly(sheets.map((sheet) => ('cssText' in sheet ? sheet.cssText : '')).join(''));
    return last ? [...sheets, last] : sheets;
  }

  protected readonly internals: ElementInternals;

  /**
   * `internals.states`, held for as long as the element lives. WebKit (27.2) otherwise
   * collects the set's wrapper as garbage, and a new one forgets its contents: `has()`
   * is false for states that `:state()` still matches.
   */
  protected readonly customStates: CustomStateSet | undefined;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.customStates = this.internals.states as CustomStateSet | undefined;
  }

  /** Toggle a custom state (`:state(name)`), ignoring engines without CustomStateSet. */
  protected setState(name: string, on: boolean): void {
    const states = this.customStates;
    if (!states) return;
    try {
      if (on) states.add(name);
      else states.delete(name);
    } catch {
      // Older engines only accept the legacy `--name` form; the state is cosmetic.
    }
  }
}

/**
 * Base for form-associated controls (`<form>`, `<fieldset disabled>`, `<label for>`,
 * FormData, form reset).
 *
 * `disabled` is honored by the platform for form-associated custom elements: it
 * matches `:disabled`, and a disabled ancestor `<fieldset>` disables it too. Style with
 * `:host(:disabled)` and read `isDisabled` in code.
 */
export class WinFormElement extends WinElement {
  static formAssociated = true;

  static override properties: PropertyDeclarations = {
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
  };

  /**
   * Where an inner element has the focus and the role (`delegatesFocus`), a name or description that the
   * page gives the host has to be handed on to it: `hostLabel()` and `hostDescription()`, read in render().
   */
  static override get observedAttributes(): string[] {
    const own = super.observedAttributes;
    return this.shadowRootOptions.delegatesFocus ? [...own, ...NAMING] : own;
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (NAMING.includes(name) && old !== value) this.requestUpdate();
  }

  /** Disables the control: no focus, no interaction, excluded from form data. */
  declare disabled: boolean;
  /** Name under which the value is submitted with the form. */
  declare name: string | null;

  #fieldsetDisabled = false;
  #authorTabIndex: string | null = null;

  constructor() {
    super();
    this.disabled = false;
    this.name = null;
    // A disabled control must not activate. Capture at the host runs before any
    // listener a consumer adds to the element itself.
    this.addEventListener(
      'click',
      (e) => {
        if (this.isDisabled) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      { capture: true },
    );
    // The text of a label or a tooltip can have changed since, and nothing says so.
    if ((this.constructor as typeof LitElement).shadowRootOptions.delegatesFocus) {
      this.addEventListener('focusin', () => this.requestUpdate());
    }
  }

  /** The name the page gives the host: `aria-labelledby`, `aria-label` or a `<label>`. */
  protected hostLabel(): string | undefined {
    if (!this.isConnected) return undefined;
    const label = referencedText(this, 'aria-labelledby') || this.getAttribute('aria-label')?.trim();
    if (label) return label;
    const labels = [...this.internals.labels].map((l) => accessibleText(l as Element, this));
    return labels.filter(Boolean).join(' ') || undefined;
  }

  /** The description the page gives the host: `aria-describedby`, which a `win-tooltip` sets. */
  protected hostDescription(): string | undefined {
    return (this.isConnected && referencedText(this, 'aria-describedby')) || undefined;
  }

  /** The form this control belongs to, if any. */
  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  /** True when disabled directly or through a disabled `<fieldset>`. */
  get isDisabled(): boolean {
    return this.disabled || this.#fieldsetDisabled;
  }

  get validity(): ValidityState {
    return this.internals.validity;
  }

  get validationMessage(): string {
    return this.internals.validationMessage;
  }

  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  override connectedCallback(): void {
    if (this.#authorTabIndex === null && this.hasAttribute('tabindex')) {
      this.#authorTabIndex = this.getAttribute('tabindex');
    }
    super.connectedCallback();
    this.syncFocusability();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#fieldsetDisabled = disabled;
    this.syncFocusability();
    this.requestUpdate();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('disabled')) this.syncFocusability();
  }

  /**
   * Whether Tab stops here when enabled. Controls that rove focus inside a group (radio
   * buttons) return false for every member but one; focus still reaches them by script
   * and by the group's arrow keys.
   */
  protected get isTabStop(): boolean {
    return true;
  }

  /**
   * Re-apply disabled and tab-stop state: `tabindex` and `aria-disabled`.
   *
   * A control whose shadow root delegates focus (a text box wrapping `<input>`) leaves
   * the host's tabindex alone: the inner element is the tab stop and follows `disabled`
   * itself, and a negative host tabindex would hide it from Tab.
   */
  protected syncFocusability(): void {
    const disabled = this.isDisabled;
    this.internals.ariaDisabled = disabled ? 'true' : null;
    if ((this.constructor as typeof LitElement).shadowRootOptions.delegatesFocus) return;
    if (disabled) {
      this.removeAttribute('tabindex');
      if (this.matches(':focus')) this.blur();
    } else {
      this.setAttribute('tabindex', this.#authorTabIndex ?? (this.isTabStop ? '0' : '-1'));
    }
  }
}
