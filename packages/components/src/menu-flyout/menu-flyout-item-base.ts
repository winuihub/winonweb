import { type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { menuFlyoutItemStyles } from './menu-flyout-item.styles.js';
import type { MenuEntry } from './menu-level.js';

/**
 * What `win-menu-flyout-item` and `win-menu-flyout-sub-item` share: the row's states,
 * the icon, disabled handling and the pressed state.
 *
 * Items are focusable by script only (tabindex -1): the menu moves focus with the arrow
 * keys, and Tab leaves the menu.
 */
export class WinMenuFlyoutItemBase extends WinElement implements MenuEntry {
  static override styles = [WinElement.styles, menuFlyoutItemStyles];

  static override properties = {
    disabled: { type: Boolean, reflect: true },
    icon: { type: String, reflect: true },
    _hasIconSlot: { state: true, attribute: false },
  };

  /** Cannot be invoked; skipped by the keyboard. */
  declare disabled: boolean;
  /**
   * A Segoe Fluent Icons glyph shown in the icon column (WinUI Icon with a FontIcon),
   * e.g. "&#xE74E;". For any other icon, put an element in the `icon` slot.
   */
  declare icon: string | undefined;
  declare protected _hasIconSlot: boolean;
  /** The padding of the menu it is in. */
  protected narrow = true;

  constructor() {
    super();
    this.disabled = false;
    this._hasIconSlot = false;
    this.addEventListener('pointerdown', this.#onPointerDown);
    // A disabled item does not invoke. Capture at the host runs before a listener added
    // to the element itself.
    this.addEventListener(
      'click',
      (e) => {
        if (this.disabled) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      { capture: true },
    );
  }

  get needsCheck(): boolean {
    return false;
  }

  get hasIcon(): boolean {
    return !!this.icon || this._hasIconSlot || !!this.querySelector(':scope > [slot="icon"]');
  }

  /** The text, whitespace collapsed. */
  get label(): string {
    return (this.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  /** @internal Set by the menu: shared columns and padding (WinUI CheckPlaceholderStates, PaddingSizeStates). */
  applyMenuLayout(check: boolean, icon: boolean, narrow: boolean): void {
    this.narrow = narrow;
    this.setState('has-check', check);
    this.setState('has-icon', icon);
    this.setState('narrow', narrow);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.internals.ariaDisabled = this.disabled ? 'true' : null;
    if (changed.has('disabled')) {
      if (this.disabled) {
        this.removeAttribute('tabindex');
        if (this.matches(':focus')) this.blur();
      } else if (!this.hasAttribute('tabindex')) {
        this.tabIndex = -1;
      }
    }
  }

  protected onIconSlotChange(e: Event): void {
    this._hasIconSlot = (e.target as HTMLSlotElement).assignedElements().length > 0;
  }

  #onPointerDown = (e: PointerEvent): void => {
    if (this.disabled || e.button !== 0) return;
    this.setState('pressed', true);
    const release = (): void => {
      this.setState('pressed', false);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  };
}
