import { css, html, unsafeCSS, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { WinListViewItem } from './win-list-view-item.js';

/** What a group asks of the list it is in. */
export interface ListViewGroupOwner {
  /** Other items are in the group now. */
  itemsChanged(): void;
}

const HEADER_SPACE = 4;

/**
 * WinUI's ListViewHeaderItem (generic.xaml, WinAppSDK WinUI 2.3.9): FontSize 20, Padding
 * 12,8,12,0, MinHeight 44, and a line of 1 below the text with Margin 12,8,12,0
 * (SystemControlForegroundBaseLowBrush, which has no token of its own). 4 between it and the items.
 */
const listViewGroupStyles = css`
  :host {
    display: block;
    --_line: var(--win-list-view-header-item-divider-stroke, light-dark(rgb(0 0 0 / 0.2), rgb(255 255 255 / 0.2)));
  }
  /* It has no background: what would be behind it is cut off instead (see cover). */
  .header {
    position: sticky;
    top: 0;
    z-index: 1;
    min-height: 44px;
    margin-block-end: ${unsafeCSS(HEADER_SPACE)}px;
    padding: 8px 12px 0;
    font: var(--win-type-subtitle);
    font-weight: 400;
    line-height: 27px;
  }
  /* The half pixel is DirectWrite's baseline (see info-bar.styles.ts). */
  .title {
    position: relative;
    top: 0.5px;
    min-height: 27px;
  }
  .header[hidden] {
    display: none;
  }
  .header::after {
    content: '';
    display: block;
    height: 1px;
    margin-block-start: 8px;
    background: var(--_line);
  }
  .items {
    display: flex;
    flex-direction: column;
  }

  @media (forced-colors: active) {
    .header::after {
      forced-color-adjust: none;
      background: ButtonText;
    }
  }
`;

/**
 * A group of items in a `win-list-view`, with a header.
 *
 * @summary Puts items of a list view under a header, which stays at the top while they scroll.
 *
 * ```html
 * <win-list-view-group header="Fruit">
 *   <win-list-view-item>Apple</win-list-view-item>
 * </win-list-view-group>
 * ```
 *
 * The header stays in view while the list itself scrolls, so give the list a height.
 *
 * @slot - The items: `win-list-view-item` elements.
 * @slot header - The header, for more than text. Its text is the group's name for screen readers.
 *
 * @csspart header - The header and the line below it.
 * @csspart items - The items of the group.
 */
export class WinListViewGroup extends WinElement {
  static override styles = [WinElement.styles, listViewGroupStyles];

  static override properties = {
    header: { type: String, reflect: true },
  };

  /** The text of the header. Use the `header` slot for more than text. */
  declare header: string | undefined;

  #owner: ListViewGroupOwner | null = null;
  #size: ResizeObserver | null = null;

  constructor() {
    super();
    this.header = undefined;
    this.internals.role = 'group';
  }

  /** The items of the group, in order. */
  get items(): WinListViewItem[] {
    return [...this.children].filter((el): el is WinListViewItem => el instanceof WinListViewItem);
  }

  /** What moves in the group when items are added or removed. @internal */
  get rows(): WinListViewItem[] {
    return this.items;
  }

  /** The height of the header with the space below it, which covers that much of the list. @internal */
  get headerRoom(): number {
    return this.#header?.offsetHeight ? this.#header.offsetHeight + HEADER_SPACE : 0;
  }

  /** From the list, or null when the group is no longer in it. @internal */
  place(owner: ListViewGroupOwner | null): void {
    this.#owner = owner;
  }

  /** Cut the items off below the header, where they have scrolled behind it. @internal */
  cover(): void {
    const header = this.#header;
    const items = this.renderRoot.querySelector<HTMLElement>('.items');
    if (!header || !items) return;
    const covered = header.hidden
      ? 0
      : header.getBoundingClientRect().bottom + HEADER_SPACE - items.getBoundingClientRect().top;
    const clip = covered > 0.01 ? `inset(${covered}px -100vmax -100vmax)` : '';
    if (items.style.clipPath !== clip) items.style.clipPath = clip;
  }

  get #header(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>('.header');
  }

  get #slotted(): Element[] {
    return [...this.children].filter((el) => el.slot === 'header');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.#watch();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#size?.disconnect();
  }

  override render() {
    return html`<div part="header" class="header" ?hidden=${!this.header && !this.#slotted.length}
        ><div class="title"
          ><slot name="header" @slotchange=${() => this.requestUpdate()}>${this.header ?? ''}</slot></div
        ></div
      >
      <div part="items" class="items"><slot @slotchange=${() => this.#owner?.itemsChanged()}></slot></div>`;
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.#watch();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const slotted = this.#slotted.map((el) => el.textContent ?? '').join(' ');
    this.internals.ariaLabel = (slotted || this.header || '').replace(/\s+/g, ' ').trim() || null;
  }

  /** Scrolling an item into view leaves room for the header. */
  #watch(): void {
    const items = this.renderRoot.querySelector<HTMLElement>('.items')!;
    this.#size ??= new ResizeObserver(() => items.style.setProperty('--_header-room', `${this.headerRoom}px`));
    this.#size.observe(this.#header!);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-list-view-group': WinListViewGroup;
  }
}
