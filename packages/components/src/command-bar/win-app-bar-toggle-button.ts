import type { PropertyDeclarations, PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { appBarButtonStyles, appBarToggleButtonStyles } from './app-bar-button.styles.js';
import { WinAppBarButton } from './win-app-bar-button.js';

/** Segoe Fluent Icons CheckMark, AppBarToggleButton's OverflowCheckGlyph. */
const CHECK_GLYPH = '';

/**
 * A command in a `win-command-bar` that is on or off (WinUI AppBarToggleButton).
 *
 * @summary A command that stays on: the accent fill in the bar, a check mark in the "..." menu. Matches WinUI's AppBarToggleButton.
 *
 * ```html
 * <win-app-bar-toggle-button icon="&#xE8DD;" label="Bold"></win-app-bar-toggle-button>
 * ```
 *
 * It is a button with `aria-pressed` in the bar and a `menuitemcheckbox` in the "..." menu.
 *
 * @slot icon - An icon of your own (an `<svg>` or `<img>`, 16 by 16) in place of the `icon` glyph.
 *
 * @csspart base - The background (WinUI's AppBarToggleButtonInnerBorder).
 * @csspart check - The check mark in the "..." menu.
 * @csspart icon - The icon.
 * @csspart label - The label.
 * @csspart accelerator - The shortcut text, shown in the "..." menu.
 *
 * @cssstate overflow - In the "..." menu.
 * @cssstate compact - In a closed bar, with the label hidden.
 * @cssstate label-right - The label is beside the icon.
 * @cssstate label-collapsed - The label is not shown.
 * @cssstate pressed - Held down with Space or Enter.
 *
 * @fires input - The user turned it on or off.
 * @fires change - The user turned it on or off.
 * @fires click - The command was chosen; `checked` has already changed. A command bar closes.
 */
export class WinAppBarToggleButton extends WinAppBarButton {
  static override styles = [WinElement.styles, appBarButtonStyles, appBarToggleButtonStyles];

  static override properties: PropertyDeclarations = {
    checked: { type: Boolean, reflect: true },
    value: { type: String },
  };

  /** On (WinUI IsChecked). */
  declare checked: boolean;
  /** Submitted as `name=value` while checked, in a form. Defaults to `on`. */
  declare value: string;

  /** The state a form reset returns to: the `checked` attribute present at first connection. */
  defaultChecked = false;
  #defaultsCaptured = false;

  constructor() {
    super();
    this.checked = false;
    this.value = 'on';
  }

  /** @internal */
  override get needsCheck(): boolean {
    return true;
  }

  override connectedCallback(): void {
    if (!this.#defaultsCaptured) {
      this.#defaultsCaptured = true;
      this.defaultChecked = this.hasAttribute('checked');
    }
    super.connectedCallback();
  }

  protected override renderCheck(): unknown {
    return CHECK_GLYPH;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('checked') || changed.has('value')) {
      this.syncRole();
      this.internals.setFormValue(this.checked ? this.value : null, this.checked ? 'checked' : 'unchecked');
    }
  }

  protected override syncRole(): void {
    const overflow = this.placement.overflow;
    this.internals.role = overflow ? 'menuitemcheckbox' : 'button';
    this.internals.ariaPressed = overflow ? null : String(this.checked);
    this.internals.ariaChecked = overflow ? String(this.checked) : null;
  }

  formResetCallback(): void {
    this.checked = this.defaultChecked;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state === 'checked';
  }

  /** Turn it on or off as a click would (WinUI ToggleButton.OnToggle), and fire input and change. */
  toggle(): void {
    this.checked = !this.checked;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  protected override activate(): void {
    this.toggle();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-app-bar-toggle-button': WinAppBarToggleButton;
  }
}
