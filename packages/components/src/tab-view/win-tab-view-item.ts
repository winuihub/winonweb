import { css, html, type PropertyValues } from 'lit';
import { inverted } from '../base/inverted.js';
import { WinElement } from '../base/win-element.js';

/** What a tab asks of the tab view it is in. */
export interface TabOwner extends HTMLElement {
  /** A property that the tab strip shows has changed. */
  tabChanged(item: WinTabViewItem): void;
  closeTab(item: WinTabViewItem): void;
}

const SHOWN_IN_STRIP = ['header', 'icon', 'iconSrc', 'headerSlot', 'iconSlot', 'closable', 'disabled', 'tooltip'] as const;

/**
 * A tab of a `win-tab-view`: what its tab shows, and the page it opens.
 *
 * @summary One tab and its page. Matches WinUI's TabViewItem.
 *
 * The element itself is the page. The tab view draws its tab from the attributes, and
 * shows the page while the tab is selected; the pages of other tabs stay in the document,
 * hidden, and keep their state.
 *
 * The tab can show markup instead of the `header` text or the icon: put it in the tab view
 * under a slot name of your choice, and give the item that name as `header-slot` or
 * `icon-slot`. Set `header` as well, for the tab's accessible name and tooltip.
 *
 * @slot - The page (WinUI's Content).
 *
 * @fires closerequested - The tab's close button, a middle click or Ctrl+F4 asks to close it. Nothing closes by itself: remove the element.
 */
export class WinTabViewItem extends WinElement {
  static override styles = [
    WinElement.styles,
    css`
      :host {
        display: none;
        min-width: 0;
        min-height: 0;
        -webkit-user-select: text;
        user-select: text;
        cursor: auto;
      }
      :host([selected]) {
        display: block;
      }
    `,
  ];

  static override properties = {
    header: { type: String, reflect: true },
    icon: { type: String, reflect: true },
    iconSrc: { type: String, attribute: 'icon-src', reflect: true },
    headerSlot: { type: String, attribute: 'header-slot', reflect: true },
    iconSlot: { type: String, attribute: 'icon-slot', reflect: true },
    closable: { attribute: 'no-close', converter: inverted, reflect: true },
    disabled: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
    tooltip: { type: String, reflect: true },
  };

  /** The tab's title (WinUI's Header). */
  declare header: string;
  /** A glyph of the icon font, for example `\uE8A5` (WinUI's IconSource). */
  declare icon: string | undefined;
  /** The URL of an image to show as the icon, 16px in size. */
  declare iconSrc: string | undefined;
  /** Name of a slot of the tab view whose content shows in place of the title. */
  declare headerSlot: string | undefined;
  /** Name of a slot of the tab view whose content shows in place of the icon, up to 16px. */
  declare iconSlot: string | undefined;
  /** Whether the tab can be closed (WinUI's IsClosable). The `no-close` attribute takes its close button away. */
  declare closable: boolean;
  /** The tab takes no input and the keyboard skips it. */
  declare disabled: boolean;
  /** Whether this is the tab view's selected tab. Set it to select the tab. */
  declare selected: boolean;
  /** The tab's tooltip. Its title by default; an empty string for none. */
  declare tooltip: string | undefined;

  constructor() {
    super();
    this.header = '';
    this.icon = undefined;
    this.iconSrc = undefined;
    this.headerSlot = undefined;
    this.iconSlot = undefined;
    this.closable = true;
    this.disabled = false;
    this.selected = false;
    this.tooltip = undefined;
    this.internals.role = 'tabpanel';
  }

  get #owner(): TabOwner | null {
    const parent = this.parentElement;
    return parent && 'tabChanged' in parent ? (parent as TabOwner) : null;
  }

  /** Ask to close the tab, as its close button does. */
  requestClose(): void {
    this.#owner?.closeTab(this);
  }

  override render() {
    return html`<slot></slot>`;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has('header')) this.internals.ariaLabel = this.header || null;
    if (changed.has('selected') || SHOWN_IN_STRIP.some((name) => changed.has(name))) this.#owner?.tabChanged(this);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-tab-view-item': WinTabViewItem;
  }
}
