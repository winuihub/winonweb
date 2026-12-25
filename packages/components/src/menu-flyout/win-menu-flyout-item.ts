import { html, nothing, type PropertyValues } from 'lit';
import { WinMenuFlyoutItemBase } from './menu-flyout-item-base.js';

/** Segoe Fluent Icons CheckMark, ToggleMenuFlyoutItem's CheckGlyph. */
const CHECK_GLYPH = '\uE73E';
/** Segoe Fluent Icons RadioBullet, RadioMenuFlyoutItem's CheckGlyph. */
const RADIO_GLYPH = '\uE915';

export type MenuFlyoutItemType = 'normal' | 'toggle' | 'radio';

/**
 * A command in a `win-menu-flyout` (WinUI MenuFlyoutItem, ToggleMenuFlyoutItem and
 * RadioMenuFlyoutItem).
 *
 * @summary One command in a menu. Choosing it closes the menu. `type="toggle"` adds a
 * check mark that turns on and off; `type="radio"` makes it one of a group of which one is
 * on. Exposed as a menuitem, menuitemcheckbox or menuitemradio.
 *
 * @slot - The item's text.
 * @slot icon - An icon for the icon column; overrides the `icon` attribute.
 *
 * @csspart base - The row (WinUI LayoutRoot).
 * @csspart check - The check mark or radio bullet.
 * @csspart icon - The icon.
 * @csspart label - The text.
 * @csspart accelerator - The keyboard accelerator text.
 *
 * @cssstate checked - A toggle or radio item that is on.
 * @cssstate pressed - Being pressed.
 *
 * @fires click - The item was chosen, by pointer or by Enter/Space.
 * @fires change - A toggle or radio item changed `checked` because the user chose it.
 */
export class WinMenuFlyoutItem extends WinMenuFlyoutItemBase {
  static override properties = {
    ...WinMenuFlyoutItemBase.properties,
    type: { type: String, reflect: true },
    checked: { type: Boolean, reflect: true },
    group: { type: String, reflect: true },
    accelerator: { type: String, reflect: true },
    value: { type: String, reflect: true },
  };

  /** `normal` (MenuFlyoutItem), `toggle` (ToggleMenuFlyoutItem) or `radio` (RadioMenuFlyoutItem). */
  declare type: MenuFlyoutItemType;
  /** Whether a toggle or radio item is on (WinUI IsChecked). */
  declare checked: boolean;
  /**
   * The radio group (WinUI GroupName). Radio items with the same group in one menu are
   * exclusive; items with no group are grouped with their ungrouped radio siblings.
   */
  declare group: string | undefined;
  /** Shortcut text shown at the end of the row, e.g. "Ctrl+S" (WinUI KeyboardAcceleratorTextOverride). It is display only. */
  declare accelerator: string | undefined;
  /** A value for the click handler to read. Not used by the menu. */
  declare value: string | undefined;

  constructor() {
    super();
    this.type = 'normal';
    this.checked = false;
    this.addEventListener('click', this.#onClick);
  }

  override get needsCheck(): boolean {
    return this.type === 'toggle' || this.type === 'radio';
  }

  override render() {
    const glyph = this.type === 'radio' ? RADIO_GLYPH : CHECK_GLYPH;
    return html`<span class="focus-ring"></span>
      <div part="base" class="base">
        <span part="check" class="check" aria-hidden="true">${this.needsCheck ? glyph : nothing}</span>
        <span part="icon" class="icon" aria-hidden="true"
          ><slot name="icon" @slotchange=${this.onIconSlotChange}>${this.icon ?? nothing}</slot></span
        >
        <span part="label" class="label"><slot></slot></span>
        <span part="accelerator" class="accelerator" aria-hidden="true">${this.accelerator ?? ''}</span>
      </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const role = this.type === 'toggle' ? 'menuitemcheckbox' : this.type === 'radio' ? 'menuitemradio' : 'menuitem';
    this.internals.role = role;
    this.internals.ariaChecked = this.needsCheck ? (this.checked ? 'true' : 'false') : null;
    // ARIA spells modifiers out: "Ctrl+S" is "Control+S".
    this.internals.ariaKeyShortcuts = this.accelerator ? this.accelerator.replace(/\bCtrl\b/gi, 'Control') : null;
    this.setState('checked', this.needsCheck && this.checked);
    this.setState('plain', !this.needsCheck);
  }

  /** The radio items this one is exclusive with, itself included. */
  #radioGroup(): WinMenuFlyoutItem[] {
    const scope = this.closest('win-menu-flyout, win-menu-bar-item') ?? this.parentElement;
    if (!scope) return [this];
    const candidates = this.group
      ? [...scope.querySelectorAll<WinMenuFlyoutItem>('win-menu-flyout-item[type="radio"]')].filter(
          (i) => i.group === this.group,
        )
      : [...(this.parentElement?.children ?? [])].filter(
          (i): i is WinMenuFlyoutItem => i instanceof WinMenuFlyoutItem && i.type === 'radio' && !i.group,
        );
    return candidates.includes(this) ? candidates : [...candidates, this];
  }

  #onClick = (): void => {
    if (this.disabled) return;
    if (this.type === 'toggle') {
      this.checked = !this.checked;
      this.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (this.type === 'radio' && !this.checked) {
      for (const other of this.#radioGroup()) if (other !== this) other.checked = false;
      this.checked = true;
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-menu-flyout-item': WinMenuFlyoutItem;
  }
}
