import { html, nothing, type PropertyValues } from 'lit';
import { inverted } from '../base/inverted.js';
import { WinElement } from '../base/win-element.js';
import { PressRegion } from '../base/press-region.js';
import { settingsCardStyles } from './settings-card.styles.js';
import { settingsRowStyles } from './settings-row.styles.js';
import { SettingsRow, type SettingsContentAlignment, type SettingsHorizontalContentAlignment } from './settings-row.js';

/** SettingsCard's default ActionIcon, ChevronRight. */
const CHEVRON_RIGHT = '\uE974';

/** What an item of a SettingsExpander knows of its place. */
export interface SettingsItemPlacement {
  first: boolean;
  last: boolean;
  disabled: boolean;
}

/**
 * A setting in a row of its own, as on the pages of Windows Settings: the toolkit's
 * SettingsCard.
 *
 * @summary A settings row: an icon, a header, a description and a control at the end. Matches the Windows Community Toolkit's SettingsCard.
 *
 * It fills the width it is given. Below 476px the content goes under the header, and below
 * 286px the icon goes away; that follows the card's own width, not the window's. Space
 * cards 4px apart, as Settings does.
 *
 * A control in the content without a name of its own gets the header as its `aria-label`,
 * and a toggle switch has its On and Off text before the switch.
 *
 * With `click-enabled` the whole card is a button that fires `invoked`. Controls in it keep
 * their own clicks and keys. (Prefer `invoked` to `click`, which the card's controls fire
 * through it too.)
 *
 * @slot - The content: usually one control, or text (WinUI's Content).
 * @slot header - Rich header content; overrides the `header` attribute (WinUI's Header).
 * @slot description - Rich description, for example a hyperlink button; overrides the `description` attribute (WinUI's Description).
 * @slot icon - An icon of up to 20px, when a glyph from the `icon` attribute will not do (WinUI's HeaderIcon).
 * @slot action-icon - An icon of up to 13px instead of the `action-icon` glyph (WinUI's ActionIcon).
 *
 * @csspart base - The card: fill, border and padding.
 * @csspart header-icon - The icon's box.
 * @csspart header - The header.
 * @csspart description - The description.
 * @csspart content - The content's box.
 * @csspart action-icon - The action icon's box.
 *
 * @fires invoked - The card was clicked, or Enter or Space was pressed on it (WinUI's Click). Needs `click-enabled`.
 */
export class WinSettingsCard extends WinElement {
  static override styles = [WinElement.styles, settingsRowStyles, settingsCardStyles];

  static override properties = {
    header: { type: String, reflect: true },
    description: { type: String, reflect: true },
    icon: { type: String, reflect: true },
    clickEnabled: { type: Boolean, attribute: 'click-enabled', reflect: true },
    contentAlignment: { type: String, attribute: 'content-alignment', reflect: true },
    horizontalContentAlignment: { type: String, attribute: 'horizontal-content-alignment', reflect: true },
    actionIcon: { type: String, attribute: 'action-icon', reflect: true },
    actionIconVisible: { attribute: 'no-action-icon', converter: inverted, reflect: true },
    actionIconTooltip: { type: String, attribute: 'action-icon-tooltip', reflect: true },
    disabled: { type: Boolean, reflect: true },
    _pressed: { state: true },
    _placement: { state: true },
  };

  /** The header text. For anything richer use the `header` slot. */
  declare header: string | undefined;
  /** Smaller text under the header. For anything richer use the `description` slot. */
  declare description: string | undefined;
  /** A glyph of the icon font, for example `\uE80F`. For anything else use the `icon` slot. */
  declare icon: string | undefined;
  /** Makes the whole card a button (WinUI's IsClickEnabled). */
  declare clickEnabled: boolean;
  /**
   * Where the content goes: `right`, at the end of the row (default); `left`, alone and
   * without header, for a checkbox; or `vertical`, under the header.
   */
  declare contentAlignment: SettingsContentAlignment;
  /** Where vertical content goes across the card: `right` (default), `left`, `center` or `stretch`. */
  declare horizontalContentAlignment: SettingsHorizontalContentAlignment;
  /** The glyph at the end of a card that can be clicked. A chevron by default. */
  declare actionIcon: string | undefined;
  /** Whether a card that can be clicked has the action icon. The `no-action-icon` attribute hides it. */
  declare actionIconVisible: boolean;
  /** A tooltip for the action icon. */
  declare actionIconTooltip: string | undefined;
  /** Greys the card and disables its content. Also disable the control in it, for its look. */
  declare disabled: boolean;
  declare private _pressed: boolean;
  declare private _placement: SettingsItemPlacement | null;

  #row = new SettingsRow(this);
  #press = new PressRegion({
    surface: () => this.#surface,
    disabled: () => !this.clickEnabled || this.#disabled,
    pressed: (on) => (this._pressed = on),
    click: () => this.dispatchEvent(new Event('invoked')),
  });

  constructor() {
    super();
    this.header = undefined;
    this.description = undefined;
    this.icon = undefined;
    this.clickEnabled = false;
    this.contentAlignment = 'right';
    this.horizontalContentAlignment = 'right';
    this.actionIcon = undefined;
    this.actionIconVisible = true;
    this.actionIconTooltip = undefined;
    this.disabled = false;
    this._pressed = false;
    this._placement = null;
  }

  /** @internal For the settings expander this is an item of. */
  place(placement: SettingsItemPlacement | null): void {
    const now = this._placement;
    if (now && placement && now.first === placement.first && now.last === placement.last && now.disabled === placement.disabled)
      return;
    this._placement = placement;
  }

  get #disabled(): boolean {
    return this.disabled || !!this._placement?.disabled;
  }

  get #surface(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.surface') ?? null;
  }

  /** Focus the card, if it can be clicked. */
  override focus(options?: FocusOptions): void {
    this.#surface?.focus(options);
  }

  override blur(): void {
    this.#surface?.blur();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#press.end();
    this._placement = null;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if ((changed.has('disabled') || changed.has('clickEnabled') || changed.has('_placement')) && this._pressed) {
      if (this.#disabled || !this.clickEnabled) this.#press.end();
    }
  }

  override render() {
    const { clickEnabled, _placement: placement } = this;
    const disabled = this.#disabled;
    const row = this.#row;
    const press = this.#press;
    const classes = [
      'root',
      row.classes(this.contentAlignment, this.horizontalContentAlignment),
      clickEnabled ? 'clickable' : '',
      disabled ? 'disabled' : '',
      this._pressed ? 'pressed' : '',
      placement?.first ? 'first' : '',
      placement?.last ? 'last' : '',
    ];
    return html`<div
      class="fit ${placement ? 'item' : ''}"
      role=${clickEnabled || !row.hasHeader ? nothing : 'group'}
      aria-labelledby=${clickEnabled ? nothing : row.labelledBy}
      @click=${press.onClick}
      @pointerdown=${press.onPointerDown}
      @pointerenter=${press.onPointerEnter}
      @pointerleave=${press.onPointerLeave}
    >
      ${clickEnabled
        ? html`<div
            class="surface"
            role="button"
            tabindex=${disabled ? nothing : 0}
            aria-disabled=${disabled ? 'true' : 'false'}
            aria-labelledby=${row.labelledBy}
            aria-describedby=${row.describedBy}
            @keydown=${press.onKeyDown}
            @keyup=${press.onKeyUp}
            @blur=${press.onBlur}
          ></div>`
        : nothing}
      <div part="base" class=${classes.filter(Boolean).join(' ')}>
        ${row.render(disabled)} ${clickEnabled && this.actionIconVisible ? this.#renderActionIcon() : nothing}
      </div>
    </div>`;
  }

  #renderActionIcon() {
    const tip = this.actionIconTooltip;
    return html`<span
        part="action-icon"
        class="action ${this.actionIcon ? '' : 'chevron'}"
        id="action"
        aria-hidden="true"
        ><slot name="action-icon">${this.actionIcon || CHEVRON_RIGHT}</slot></span
      >${tip ? html`<win-tooltip for="action">${tip}</win-tooltip>` : nothing}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-settings-card': WinSettingsCard;
  }
}
