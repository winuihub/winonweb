import { html, nothing, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { ExpanderBase } from '../base/expander-base.js';
import { upDownChevronPath } from '../base/animated-chevron-up-down.js';
import { SettingsRow } from '../settings-card/settings-row.js';
import { settingsRowStyles } from '../settings-card/settings-row.styles.js';
import { WinSettingsCard } from '../settings-card/win-settings-card.js';
import { settingsExpanderStyles } from './settings-expander.styles.js';

const CARD = 'win-settings-card';

/** Whether a slot holds nothing, content with a settings card at the edge, or other content. */
type Filling = '' | 'cards' | 'cut';

/**
 * A settings card that opens to show more of them: the toolkit's SettingsExpander.
 *
 * @summary A settings row that expands to a list of related settings. Matches the Windows Community Toolkit's SettingsExpander.
 *
 * Put the main control in the default slot, where it stays in the header, and a
 * `<win-settings-card slot="items">` for each setting under it. As items the cards lose
 * their corners and their own border and line up with the header's text.
 *
 * It fills the width it is given, and the header and each item wrap on their own below
 * 476px. Controls in the header keep their own clicks and keys and do not toggle it.
 *
 * @slot - The content of the header: usually one control, or text (WinUI's Content).
 * @slot header - Rich header content; overrides the `header` attribute (WinUI's Header).
 * @slot description - Rich description; overrides the `description` attribute (WinUI's Description).
 * @slot icon - An icon of up to 20px, when a glyph from the `icon` attribute will not do (WinUI's HeaderIcon).
 * @slot items - The settings that show when it is expanded: `win-settings-card` elements (WinUI's Items).
 * @slot items-header - Content above the items, such as an info bar (WinUI's ItemsHeader).
 * @slot items-footer - Content below the items (WinUI's ItemsFooter).
 *
 * @csspart toggle - The header: the fill, the border and everything in it.
 * @csspart header-icon - The icon's box.
 * @csspart header - The header text.
 * @csspart description - The description.
 * @csspart content - The box of the header's content.
 * @csspart chevron - The 32px box around the chevron.
 * @csspart items - The area under the header: border, items, items header and footer.
 *
 * @fires expanding - The items are about to show (WinUI's Expanded). Not cancelable; fill lazy items here.
 * @fires collapsed - The expander was closed; the items are sliding out.
 */
export class WinSettingsExpander extends ExpanderBase {
  static override styles = [WinElement.styles, settingsRowStyles, settingsExpanderStyles];

  static override properties = {
    description: { type: String, reflect: true },
    icon: { type: String, reflect: true },
    chevronTooltip: { type: String, attribute: 'chevron-tooltip' },
    _itemsHeader: { state: true },
    _itemsFooter: { state: true },
  };

  /** Smaller text under the header. For anything richer use the `description` slot. */
  declare description: string | undefined;
  /** A glyph of the icon font, for example `\uE80F`. For anything else use the `icon` slot. */
  declare icon: string | undefined;
  /** The chevron's tooltip, "Show all settings". Set it to translate it, or to '' for none. */
  declare chevronTooltip: string;
  declare private _itemsHeader: Filling;
  declare private _itemsFooter: Filling;

  #row = new SettingsRow(this, ', .body', () => this.#placeItems());
  #cards: WinSettingsCard[] = [];

  constructor() {
    super();
    this.description = undefined;
    this.icon = undefined;
    this.chevronTooltip = 'Show all settings';
    this._itemsHeader = '';
    this._itemsFooter = '';
  }

  protected override inHeader(slot: string): boolean {
    return !slot.startsWith('items');
  }

  override render() {
    const { expanded, disabled } = this;
    const row = this.#row;
    const press = this.press;
    return html`<div
      class="root ${expanded ? 'expanded' : ''}"
      role=${row.hasHeader ? 'group' : nothing}
      aria-labelledby=${row.labelledBy}
    >
      <div
        part="toggle"
        class="toggle ${this._pressed ? 'pressed' : ''}"
        @click=${press.onClick}
        @pointerdown=${press.onPointerDown}
        @pointerenter=${press.onPointerEnter}
        @pointerleave=${press.onPointerLeave}
      >
        <div
          class="surface"
          role="button"
          tabindex=${disabled ? nothing : 0}
          aria-expanded=${expanded ? 'true' : 'false'}
          aria-controls="items"
          aria-disabled=${disabled ? 'true' : 'false'}
          aria-labelledby=${row.labelledBy}
          aria-describedby=${row.describedBy}
          @keydown=${press.onKeyDown}
          @keyup=${press.onKeyUp}
          @blur=${press.onBlur}
        ></div>
        <div class="fit"><div class=${row.classes('right', 'right')}>${row.render(disabled)}</div></div>
        <span part="chevron" class="chevron-box" id="chevron" aria-hidden="true"
          ><svg class="chevron ${expanded ? 'points-up' : ''}" viewBox="-6 -6 12 12" focusable="false">
            ${upDownChevronPath}
          </svg></span
        >
        ${this.chevronTooltip && !disabled ? html`<win-tooltip for="chevron">${this.chevronTooltip}</win-tooltip>` : nothing}
      </div>
      <div class="clip">
        <div part="items" class="content" id="items" ?hidden=${!this._contentShown} ?inert=${!expanded || disabled}>
          <div class="body">
            <div class="items-header ${this._itemsHeader}" ?hidden=${!this._itemsHeader}
              ><slot name="items-header" @slotchange=${this.#onItemsChange}></slot
            ></div>
            <slot name="items" @slotchange=${this.#onItemsChange}></slot>
            <div class="items-footer ${this._itemsFooter}" ?hidden=${!this._itemsFooter}
              ><slot name="items-footer" @slotchange=${this.#onItemsChange}></slot
            ></div>
          </div>
        </div>
      </div>
    </div>`;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.#placeItems();
  }

  /** What is in the items header, the items and the items footer. */
  #itemElements(): Element[][] {
    const slots = [...this.renderRoot.querySelectorAll<HTMLSlotElement>('.body slot')];
    return slots.map((slot) => slot.assignedElements({ flatten: true }));
  }

  #onItemsChange(): void {
    const [header = [], , footer = []] = this.#itemElements();
    const fills = (end: Element | undefined): Filling => (!end ? '' : end.localName === CARD ? 'cards' : 'cut');
    this._itemsHeader = fills(header[0]);
    this._itemsFooter = fills(footer[footer.length - 1]);
    this.#placeItems();
  }

  /**
   * Tell the cards that they are items, and which of them meet the header's edge and the
   * bottom corners. A hidden card does neither.
   */
  #placeItems(): void {
    // Cards in an expander within this one are that one's.
    const inside = (el: Element): Element[] => [...el.querySelectorAll(CARD)].filter((c) => !el.contains(c.closest(this.localName)));
    const cards = this.#itemElements()
      .flat()
      .flatMap((el) => (el.localName === CARD ? [el] : inside(el)))
      .filter((el): el is WinSettingsCard => el instanceof WinSettingsCard);
    const shown = cards.filter((card) => (this._contentShown ? card.offsetHeight > 0 : !card.hidden));
    const first = this._itemsHeader === 'cut' ? undefined : shown[0];
    const last = this._itemsFooter === 'cut' ? undefined : shown[shown.length - 1];
    const { disabled } = this;
    for (const card of cards) card.place({ first: card === first, last: card === last, disabled });
    for (const card of this.#cards) if (!cards.includes(card) && card.closest(this.localName) === this) card.place(null);
    this.#cards = cards;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-settings-expander': WinSettingsExpander;
  }
}
