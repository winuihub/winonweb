import { html, nothing } from 'lit';
import { WinElement } from '../base/win-element.js';
import { ExpanderBase } from '../base/expander-base.js';
import { LayoutRounding } from '../base/layout-rounding.js';
import { ceilToDevicePixel, roundUpHeights, snapToDevicePixel } from '../base/layout-round.js';
import { upDownChevronPath } from '../base/animated-chevron-up-down.js';
import { expanderStyles } from './expander.styles.js';

export type ExpandDirection = 'down' | 'up';
export type ExpanderContentAlignment = 'left' | 'center' | 'right' | 'stretch';

/**
 * A WinUI Expander: a header that shows or hides a body of content.
 *
 * @summary Shows or hides more content under (or over) a header. Matches WinUI's Expander.
 *
 * It is as wide as its header, or its content when that is wider, as WinUI's
 * `HorizontalAlignment="Left"` default makes it. Give it a `width` (for example `100%`)
 * for a full-width row, and `horizontal-content-alignment="stretch"` for a form or a list.
 *
 * Opening takes the content's full height at once and slides the content in under the
 * header; closing slides it out first. Controls in the header (a switch, a button) keep
 * their own clicks and keys and do not toggle the expander.
 *
 * @slot - The content (WinUI's Content).
 * @slot header - Rich header content; overrides the `header` attribute (WinUI's Header).
 *
 * @csspart header - The header: a button with the fill, border and focus ring.
 * @csspart label - Wrapper around the header content; it fills the row up to the chevron.
 * @csspart chevron - The 32px box behind the chevron.
 * @csspart content - The content area: fill, border and padding.
 *
 * @cssprop [--win-expander-min-height=48px] - Minimum height of the header and of the content (WinUI's MinHeight).
 * @cssprop [--win-expander-content-padding=16px] - Padding around the content (WinUI's Padding).
 *
 * @fires expanding - The content is about to show. Not cancelable, as in WinUI; fill lazy content here.
 * @fires collapsed - The expander was closed; the content is sliding out.
 */
export class WinExpander extends ExpanderBase {
  static override styles = [WinElement.styles, expanderStyles];

  static override properties = {
    expandDirection: { type: String, attribute: 'expand-direction', reflect: true },
    horizontalContentAlignment: { type: String, attribute: 'horizontal-content-alignment', reflect: true },
    _headerIsText: { state: true },
    _contentIsText: { state: true },
  };

  /** Where the content goes: `down`, below the header (default), or `up`, above it. */
  declare expandDirection: ExpandDirection;
  /** `center` (default), `left`, `right` or `stretch` (WinUI's HorizontalContentAlignment). */
  declare horizontalContentAlignment: ExpanderContentAlignment;
  declare private _headerIsText: boolean;
  declare private _contentIsText: boolean;

  readonly #rounding = new LayoutRounding(this, '.root, .label, .body', { after: () => this.#round() });

  constructor() {
    super();
    this.expandDirection = 'down';
    this.horizontalContentAlignment = 'center';
    this._headerIsText = true;
    this._contentIsText = true;
  }

  protected override get opensUp(): boolean {
    return this.expandDirection === 'up';
  }

  protected override inHeader(slot: string): boolean {
    return slot === 'header';
  }

  override render() {
    const up = this.opensUp;
    const press = this.press;
    const align = this.horizontalContentAlignment;
    const alignClass = align === 'left' || align === 'right' || align === 'stretch' ? align : '';
    // ExpanderHeaderUpStyle swaps the chevron's states: it points where the content goes.
    const pointsUp = this.expanded !== up;
    return html`<div class="root ${up ? 'up' : ''} ${this.expanded ? 'expanded' : ''}">
      <div
        part="header"
        class="header surface ${this._pressed ? 'pressed' : ''}"
        role="button"
        tabindex=${this.disabled ? nothing : 0}
        aria-expanded=${this.expanded ? 'true' : 'false'}
        aria-controls="content"
        aria-disabled=${this.disabled ? 'true' : 'false'}
        @click=${press.onClick}
        @keydown=${press.onKeyDown}
        @keyup=${press.onKeyUp}
        @blur=${press.onBlur}
        @pointerdown=${press.onPointerDown}
        @pointerenter=${press.onPointerEnter}
        @pointerleave=${press.onPointerLeave}
      >
        <span class="ring"></span>
        <div part="label" class="label ${this._headerIsText ? 'text' : ''}"
          ><slot name="header" @slotchange=${this.#onHeaderSlotChange}>${this.header ?? ''}</slot></div
        >
        <span part="chevron" class="chevron-box" aria-hidden="true"
          ><svg class="chevron ${pointsUp ? 'points-up' : ''}" viewBox="-6 -6 12 12" focusable="false">
            ${upDownChevronPath}
          </svg></span
        >
      </div>
      <div class="clip">
        <div
          part="content"
          class="content ${alignClass}"
          id="content"
          ?hidden=${!this._contentShown}
          ?inert=${!this.expanded || this.disabled}
        >
          <div class="body ${this._contentIsText ? 'text' : ''}"
            ><slot @slotchange=${this.#onContentSlotChange}></slot
          ></div>
        </div>
      </div>
    </div>`;
  }

  // --- Slots and layout rounding -------------------------------------------------------

  #onHeaderSlotChange(e: Event): void {
    this._headerIsText = (e.target as HTMLSlotElement).assignedElements({ flatten: true }).length === 0;
    this.#rounding.queue();
  }

  #onContentSlotChange(e: Event): void {
    this._contentIsText = (e.target as HTMLSlotElement).assignedElements({ flatten: true }).length === 0;
    this.#rounding.queue();
  }

  /**
   * WinUI's layout rounding: text heights round up to the device pixel, and so does the
   * width of an expander that is as wide as its content (Gallery: 228.5 around 150.2 wide
   * text). An expander with a width of its own keeps it. Content that is centred moves to
   * the nearest device pixel.
   */
  #round(): void {
    const root = this.renderRoot?.querySelector<HTMLElement>('.root');
    if (!root) return;
    root.style.minWidth = '';
    const width = root.getBoundingClientRect().width;
    const rounded = ceilToDevicePixel(width);
    if (rounded !== width) {
      root.style.width = 'max-content';
      const natural = root.getBoundingClientRect().width;
      root.style.width = '';
      if (Math.abs(natural - width) < 0.05) root.style.minWidth = `${rounded}px`;
    }
    roundUpHeights(root.querySelectorAll<HTMLElement>('.label, .body'));

    const content = root.querySelector<HTMLElement>('.content');
    const body = root.querySelector<HTMLElement>('.body');
    if (!content || !body || content.hidden) return;
    body.style.left = '';
    const x = body.getBoundingClientRect().left - content.getBoundingClientRect().left;
    // The free space is split around the rounded up width, hence the half of the rounding.
    const bodyWidth = body.getBoundingClientRect().width;
    const centred = !content.matches('.left, .right, .stretch');
    const wanted = centred ? snapToDevicePixel(x - (ceilToDevicePixel(bodyWidth) - bodyWidth) / 2) : x;
    if (Math.abs(wanted - x) > 0.001) body.style.left = `${wanted - x}px`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-expander': WinExpander;
  }
}
