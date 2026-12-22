import { html, nothing, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { ceilToDevicePixel, roundUpHeights } from '../base/layout-round.js';
import { infoBarStyles } from './info-bar.styles.js';

export type InfoBarSeverity = 'informational' | 'success' | 'warning' | 'error';
export type InfoBarCloseReason = 'close-button' | 'programmatic';

/**
 * Segoe Fluent Icons code points, written as numbers so the source stays ASCII:
 * InfoBarIconBackgroundGlyph and the four InfoBar*IconGlyph resources, and Cancel (the
 * close button's SymbolIcon).
 */
const GLYPH_BACKGROUND = String.fromCharCode(0xf136);
const GLYPH: Record<InfoBarSeverity, string> = {
  informational: String.fromCharCode(0xf13f),
  success: String.fromCharCode(0xf13e),
  warning: String.fromCharCode(0xf13c),
  error: String.fromCharCode(0xf13d),
};
const GLYPH_CANCEL = String.fromCharCode(0xe711);

/** InfoBarSeverity{Informational,Success,Warning,Error}Name (en-US resources). */
const SEVERITY_NAME: Record<InfoBarSeverity, string> = {
  informational: 'Informational',
  success: 'Success',
  warning: 'Warning',
  error: 'Error',
};

function isSeverity(v: unknown): v is InfoBarSeverity {
  return v === 'informational' || v === 'success' || v === 'warning' || v === 'error';
}

/**
 * A WinUI InfoBar.
 *
 * @summary An inline notification of app-wide status: a severity icon, a bold title, a
 * message, an optional action and a close button. Matches WinUI's InfoBar.
 *
 * Like WinUI, it is hidden until `open` is set. Title, message and action sit on one line
 * when they fit and stack when they do not; the choice is remade as the bar resizes.
 *
 * @slot - Extra content under the text (WinUI's Content).
 * @slot action - An action, usually a `win-button` or `win-hyperlink-button` (WinUI's ActionButton).
 * @slot icon - A custom 16px icon in place of the severity icon (WinUI's IconSource).
 *
 * @csspart base - The bar: severity background, border and layout grid.
 * @csspart icon - The icon area.
 * @csspart title - The title text.
 * @csspart message - The message text.
 * @csspart close-button - The close button.
 *
 * @fires closebuttonclick - The close button was pressed (before `closing`).
 * @fires {CustomEvent<{ reason: InfoBarCloseReason }>} closing - The bar is about to close; `detail.reason` is `close-button` or `programmatic`. Cancelable: `preventDefault()` keeps it open.
 * @fires {CustomEvent<{ reason: InfoBarCloseReason }>} closed - The bar closed; `detail.reason` as for `closing`.
 */
export class WinInfoBar extends WinElement {
  static override styles = [WinElement.styles, infoBarStyles];

  static override properties = {
    open: { type: Boolean, reflect: true },
    severity: { type: String, reflect: true },
    heading: { type: String, reflect: true },
    message: { type: String, reflect: true },
    closable: {
      type: Boolean,
      attribute: 'no-close',
      reflect: true,
      converter: { fromAttribute: (v: string | null) => v === null, toAttribute: (v: boolean) => (v ? null : '') },
    },
    iconVisible: {
      type: Boolean,
      attribute: 'no-icon',
      reflect: true,
      converter: { fromAttribute: (v: string | null) => v === null, toAttribute: (v: boolean) => (v ? null : '') },
    },
    closeLabel: { type: String, attribute: 'close-label' },
    _hasAction: { state: true },
    _hasIcon: { state: true },
    _hasContent: { state: true },
  };

  /** Whether the bar is shown (WinUI's IsOpen). */
  declare open: boolean;
  /** `informational` (default), `success`, `warning` or `error`: the background and icon. */
  declare severity: InfoBarSeverity;
  /** The bold title (WinUI's Title). Named `heading` so it does not become a native tooltip. */
  declare heading: string;
  /** The message text. */
  declare message: string;
  /** Whether the close button shows (WinUI's IsClosable). Reflects as the inverted `no-close` attribute. */
  declare closable: boolean;
  /** Whether the severity icon shows (WinUI's IsIconVisible). Reflects as the inverted `no-icon` attribute. */
  declare iconVisible: boolean;
  /** Accessible name of the close button. */
  declare closeLabel: string;
  declare private _hasAction: boolean;
  declare private _hasIcon: boolean;
  declare private _hasContent: boolean;

  #closeReason: InfoBarCloseReason | null = null;
  #vertical: boolean | null = null;
  #lastWidth = -1;
  #resizeObserver: ResizeObserver | null = null;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.open = false;
    this.severity = 'informational';
    this.heading = '';
    this.message = '';
    this.closable = true;
    this.iconVisible = true;
    this.closeLabel = 'Close';
    this._hasAction = false;
    this._hasIcon = false;
    this._hasContent = false;
    this.internals.role = 'region';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.#observe();
    document.fonts?.ready.then(() => this.isConnected && this.#layout(true));
  }

  protected override firstUpdated(): void {
    this.#observe();
  }

  /**
   * Watch the bar's width through a zero-height sizer: relaying out changes the bar's
   * height, and observing the bar itself would notify again inside the same frame.
   */
  #observe(): void {
    const sizer = this.renderRoot?.querySelector('.sizer');
    if (!sizer || typeof ResizeObserver === 'undefined') return;
    this.#resizeObserver ??= new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width !== this.#lastWidth) this.#layout();
    });
    this.#resizeObserver.observe(sizer);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#resizeObserver?.disconnect();
    clearTimeout(this.#announceTimer);
  }

  get #severity(): InfoBarSeverity {
    return isSeverity(this.severity) ? this.severity : 'informational';
  }

  override render() {
    const severity = this.#severity;
    const hasBanner = !!this.heading || !!this.message || this._hasAction;
    return html`<div part="base" class="base">
      <div part="icon" class="icon" ?hidden=${!this.iconVisible} aria-hidden="true">
        ${this._hasIcon
          ? nothing
          : html`<span class="icon-bg">${GLYPH_BACKGROUND}</span><span class="icon-glyph">${GLYPH[severity]}</span>`}
        <span class="icon-custom" ?hidden=${!this._hasIcon}
          ><slot name="icon" @slotchange=${this.#onIconSlotChange}></slot
        ></span>
      </div>
      <div class="panel measure">
        ${this.heading ? html`<span part="title" class="title">${this.heading}</span>` : nothing}
        ${this.message ? html`<span part="message" class="message">${this.message}</span>` : nothing}
        <span class="action" ?hidden=${!this._hasAction}
          ><slot name="action" @slotchange=${this.#onActionSlotChange}></slot
        ></span>
      </div>
      <div class="content ${hasBanner ? '' : 'no-banner'}" ?hidden=${!this._hasContent}>
        <slot @slotchange=${this.#onContentSlotChange}></slot>
      </div>
      <button
        part="close-button"
        class="close"
        type="button"
        ?hidden=${!this.closable}
        aria-label=${this.closeLabel}
        @click=${this.#onCloseClick}
      >
        <span aria-hidden="true">${GLYPH_CANCEL}</span>
      </button>
      <span class="announcer" aria-live="polite"></span>
      <span class="sizer" aria-hidden="true"></span>
    </div>`;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('open') && changed.get('open') === true && !this.open) {
      // IsOpen = false raises Closing; cancelling it puts IsOpen back.
      const reason = this.#closeReason ?? 'programmatic';
      const closing = new CustomEvent('closing', { cancelable: true, detail: { reason } });
      if (!this.dispatchEvent(closing)) {
        this.#closeReason = null;
        this.open = true;
      }
    }
    this.internals.ariaLabel = this.heading || `${SEVERITY_NAME[this.#severity]} message`;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    // A cancelled close leaves `open` where it was: nothing to do.
    if (changed.has('open') && changed.get('open') !== this.open) {
      if (this.open) {
        this.#closeReason = null;
        this.#layout(true);
        this.#announce();
      } else if (changed.get('open') === true) {
        const reason = this.#closeReason ?? 'programmatic';
        this.#closeReason = null;
        this.dispatchEvent(new CustomEvent('closed', { detail: { reason } }));
      }
    } else if (
      changed.has('heading') ||
      changed.has('message') ||
      (changed as Map<PropertyKey, unknown>).has('_hasAction') ||
      changed.has('iconVisible') ||
      changed.has('closable')
    ) {
      this.#layout(true);
    }
  }

  #onCloseClick(): void {
    this.dispatchEvent(new Event('closebuttonclick'));
    this.#closeReason = 'close-button';
    this.open = false;
  }

  #onActionSlotChange(e: Event): void {
    this._hasAction = (e.target as HTMLSlotElement).assignedElements({ flatten: true }).length > 0;
  }

  #onIconSlotChange(e: Event): void {
    this._hasIcon = (e.target as HTMLSlotElement).assignedElements({ flatten: true }).length > 0;
  }

  #onContentSlotChange(e: Event): void {
    const nodes = (e.target as HTMLSlotElement).assignedNodes({ flatten: true });
    this._hasContent = nodes.some((n) => n.nodeType === Node.ELEMENT_NODE || !!n.textContent?.trim());
  }

  /**
   * On open, read out "<severity> <title> <message>", as InfoBar raises a notification
   * with its severity name, title and message. The live region is filled a moment after
   * the bar appears so screen readers see a change to an existing region.
   */
  #announce(): void {
    const region = this.renderRoot?.querySelector('.announcer');
    if (!region) return;
    region.textContent = '';
    clearTimeout(this.#announceTimer);
    const text = [`${SEVERITY_NAME[this.#severity]}:`, this.heading, this.message].filter(Boolean).join(' ');
    this.#announceTimer = setTimeout(() => {
      region.textContent = text;
    }, 150);
  }

  /**
   * InfoBarPanel::MeasureOverride: lay the children out in a row if they fit, otherwise
   * in a column. A single child always stacks. Widths include the leading margins
   * between children (12 before the message, 16 before the action); heights include the
   * horizontal top margins, and a row taller than the bar's 48px minimum also stacks.
   */
  #layout(force = false): void {
    const panel = this.renderRoot?.querySelector<HTMLElement>('.panel');
    if (!panel || !this.open) return;
    const width = this.getBoundingClientRect().width;
    if (!force && width === this.#lastWidth) return;
    this.#lastWidth = width;

    // Measure without the sizes rounded for the previous layout.
    const texts = [...panel.querySelectorAll<HTMLElement>('.title, .message')];
    for (const el of texts) {
      el.style.minHeight = '';
      el.style.minWidth = '';
    }
    const items = [...panel.children].filter((el): el is HTMLElement => !(el as HTMLElement).hidden) as HTMLElement[];
    let vertical = true;
    if (items.length > 1) {
      panel.classList.remove('horizontal', 'vertical');
      panel.classList.add('measure');
      // Text widths rounded up to the device pixel, as WinUI's TextBlocks report them to
      // InfoBarPanel. Applied before measuring, so a bar sized to its content grows to
      // the rounded row and the fit test sees the same widths the row will use.
      const natural = texts.map((el) => el.getBoundingClientRect().width);
      texts.forEach((el, i) => {
        const rounded = ceilToDevicePixel(natural[i]);
        if (rounded !== natural[i]) el.style.minWidth = `${rounded}px`;
      });
      const available = panel.getBoundingClientRect().width;
      let total = 0;
      let tallest = 0;
      items.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const lead = i === 0 ? 0 : el.classList.contains('message') ? 12 : el.classList.contains('action') ? 16 : 0;
        const top = el.classList.contains('action') ? 8 : 14;
        total += r.width + lead;
        tallest = Math.max(tallest, r.height + top);
      });
      vertical = total > available + 0.01 || tallest > 48;
    }
    panel.classList.remove('measure');
    this.#vertical = vertical;
    // Stacked, the text fills the bar: drop the row widths.
    if (vertical) for (const el of texts) el.style.minWidth = '';
    panel.classList.toggle('vertical', vertical);
    panel.classList.toggle('horizontal', !vertical);
    roundUpHeights(texts);
  }

  /** Whether the text currently stacks (for tests and tooling). */
  get isVertical(): boolean {
    return this.#vertical ?? true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-info-bar': WinInfoBar;
  }
}
