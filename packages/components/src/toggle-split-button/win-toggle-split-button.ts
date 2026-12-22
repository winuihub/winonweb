import type { PropertyDeclarations, PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { WinSplitButton } from '../split-button/win-split-button.js';
import { toggleSplitButtonStyles } from './toggle-split-button.styles.js';

/**
 * A WinUI ToggleSplitButton: a SplitButton whose primary half turns something on or off.
 *
 * @summary Turns a feature on or off, with a menu to choose how it works. Matches WinUI's ToggleSplitButton.
 *
 * ```html
 * <win-toggle-split-button checked>
 *   Bullets
 *   <win-menu-flyout slot="flyout">...</win-menu-flyout>
 * </win-toggle-split-button>
 * ```
 *
 * A click on the primary half, or Space or Enter, toggles `checked` and then fires `click`. The
 * chevron half, F4 or Alt+Down opens the menu and toggles nothing. WinUI's usual companion to
 * that: choosing something in the menu sets `checked` too, in your own listener.
 *
 * One accessible button with `aria-pressed` for the toggle and `aria-expanded` for the menu, as
 * WinUI exposes one element with Toggle and ExpandCollapse.
 *
 * @slot - The primary half's content: text, or an element such as an icon of 20.
 * @slot flyout - The `win-menu-flyout` (or `win-flyout`) the chevron half opens.
 *
 * @csspart base - The two halves.
 * @csspart primary - The primary half: padding 6 11 7.
 * @csspart label - Wrapper around the default slot.
 * @csspart secondary - The chevron half, 35 wide.
 * @csspart chevron - The 12px chevron.
 *
 * @cssstate pressed - Held down with Space or Enter: both halves pressed.
 * @cssstate touch-pressed - Held down by touch: both halves pressed.
 * @cssstate open - The menu is open: both halves pressed.
 *
 * @fires input - The user toggled the button.
 * @fires change - The user toggled the button (WinUI IsCheckedChanged).
 * @fires click - The primary half was clicked, after it toggled. Not fired while disabled.
 */
export class WinToggleSplitButton extends WinSplitButton {
  static override styles = [WinElement.styles, toggleSplitButtonStyles];

  static override properties: PropertyDeclarations = {
    checked: { type: Boolean, reflect: true },
    value: { type: String },
  };

  /** Turned on (WinUI IsChecked). */
  declare checked: boolean;
  /** Submitted as `name=value` while checked. Defaults to `on`. */
  declare value: string;

  /** The state a form reset returns to: the `checked` attribute present at first connection. */
  defaultChecked = false;
  #defaultCaptured = false;

  constructor() {
    super();
    this.checked = false;
    this.value = 'on';
  }

  override connectedCallback(): void {
    if (!this.#defaultCaptured) {
      this.#defaultCaptured = true;
      this.defaultChecked = this.hasAttribute('checked');
    }
    super.connectedCallback();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('checked') || changed.has('value')) {
      this.internals.setFormValue(this.checked ? this.value : null, this.checked ? 'checked' : 'unchecked');
    }
  }

  formResetCallback(): void {
    this.checked = this.defaultChecked;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state === 'checked';
  }

  /** Toggle as a click on the primary half would, and fire `input` and `change`. */
  toggle(): void {
    this.checked = !this.checked;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  protected override get pressed(): boolean {
    return this.checked;
  }

  protected override primaryAction(): void {
    this.toggle();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-toggle-split-button': WinToggleSplitButton;
  }
}
