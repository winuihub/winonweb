import { html, nothing, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { roundUpHeights } from '../base/layout-round.js';
import { contentDialogStyles } from './content-dialog.styles.js';

export type ContentDialogResult = 'primary' | 'secondary' | 'none';
export type ContentDialogButton = 'none' | 'primary' | 'secondary' | 'close';

type ButtonKind = 'primary' | 'secondary' | 'close';

/** WinUI allows one open ContentDialog per window; showing a second one throws. */
let openDialog: WinContentDialog | null = null;

/** Focused elements that handle Enter themselves, so it does not invoke the default button. */
const HANDLES_ENTER =
  'textarea, button, a[href], select, summary, [contenteditable=""], [contenteditable="true"], ' +
  '[role="button"], [role="link"], [role="menuitem"], [role="option"], ' +
  'win-button, win-toggle-button, win-hyperlink-button, win-combo-box';

const FOCUSABLE =
  'a[href], button, input, select, textarea, [tabindex], [contenteditable=""], [contenteditable="true"], summary';

function durationOf(el: Element, token: string, fallback: number): number {
  const value = getComputedStyle(el).getPropertyValue(token).trim();
  const ms = value.endsWith('ms') ? parseFloat(value) : value.endsWith('s') ? parseFloat(value) * 1000 : NaN;
  return Number.isFinite(ms) ? ms : fallback;
}

/**
 * A WinUI ContentDialog.
 *
 * @summary A modal dialog with a title, content and up to three buttons (primary,
 * secondary, close). Matches WinUI's ContentDialog.
 *
 * ```js
 * const result = await dialog.show(); // 'primary' | 'secondary' | 'none'
 * ```
 *
 * Built on a native `<dialog>` opened with `showModal()`: the page behind is inert, the
 * dialog is in the top layer over a smoke backdrop, and focus returns to where it was
 * when the dialog closes. Escape acts as the close button; Enter invokes the
 * `default-button` unless the focused control handles Enter itself.
 *
 * Buttons share the command row as WinUI's star-sized columns do: equal widths, except
 * that a button wider than its share keeps its width and the others split what is left.
 * One button alone takes the right half.
 *
 * Differences from WinUI: content taller than the dialog scrolls rather than being
 * clipped; `show()` while another dialog is open rejects (WinUI throws).
 *
 * @slot - The dialog content.
 * @slot heading - Rich title content, in place of the `heading` attribute.
 *
 * @csspart dialog - The `<dialog>` surface.
 * @csspart heading - The title.
 * @csspart body - The scrolling area holding title and content.
 * @csspart commands - The button row.
 * @csspart primary-button - The primary button (a `win-button`).
 * @csspart secondary-button - The secondary button.
 * @csspart close-button - The close button.
 *
 * @fires opened - The dialog finished opening.
 * @fires primarybuttonclick - The primary button was invoked. Cancelable: `preventDefault()` keeps the dialog open.
 * @fires secondarybuttonclick - The secondary button was invoked. Cancelable.
 * @fires closebuttonclick - The close button was invoked, or Escape pressed. Cancelable.
 * @fires {CustomEvent<{ result: ContentDialogResult }>} closing - The dialog is about to close; `detail.result` says why. Cancelable.
 * @fires {CustomEvent<{ result: ContentDialogResult }>} closed - The dialog closed; `detail.result` as for `closing`.
 */
export class WinContentDialog extends WinElement {
  static override styles = [WinElement.styles, contentDialogStyles];

  static override properties = {
    open: { type: Boolean, reflect: true },
    heading: { type: String, reflect: true },
    primaryButtonText: { type: String, attribute: 'primary-button-text', reflect: true },
    secondaryButtonText: { type: String, attribute: 'secondary-button-text', reflect: true },
    closeButtonText: { type: String, attribute: 'close-button-text', reflect: true },
    defaultButton: { type: String, attribute: 'default-button', reflect: true },
    primaryButtonDisabled: { type: Boolean, attribute: 'primary-button-disabled', reflect: true },
    secondaryButtonDisabled: { type: Boolean, attribute: 'secondary-button-disabled', reflect: true },
    fullSize: { type: Boolean, attribute: 'full-size', reflect: true },
    _hasHeadingSlot: { state: true },
  };

  /** Whether the dialog is showing. Setting it is `show()` / `hide()` without the promise. */
  declare open: boolean;
  /** The title (WinUI's Title). Named `heading` so it does not become a native tooltip. */
  declare heading: string;
  /** Text of the primary button; empty hides it. */
  declare primaryButtonText: string;
  /** Text of the secondary button; empty hides it. */
  declare secondaryButtonText: string;
  /** Text of the close button; empty hides it. */
  declare closeButtonText: string;
  /** The button Enter invokes, drawn with the accent style: `none` (default), `primary`, `secondary` or `close`. */
  declare defaultButton: ContentDialogButton;
  /** Disables the primary button (WinUI's IsPrimaryButtonEnabled = false). */
  declare primaryButtonDisabled: boolean;
  /** Disables the secondary button. */
  declare secondaryButtonDisabled: boolean;
  /** Stretch to the maximum height (WinUI's FullSizeDesired). */
  declare fullSize: boolean;
  declare private _hasHeadingSlot: boolean;

  #resolve: ((result: ContentDialogResult) => void) | null = null;
  #result: ContentDialogResult = 'none';
  #shown = false;
  #closing = false;
  #uncancelableCancel = false;
  #animations: Animation[] = [];
  #resizeObserver: ResizeObserver | null = null;
  #lastBodyWidth = -1;

  constructor() {
    super();
    this.open = false;
    this.heading = '';
    this.primaryButtonText = '';
    this.secondaryButtonText = '';
    this.closeButtonText = '';
    this.defaultButton = 'none';
    this.primaryButtonDisabled = false;
    this.secondaryButtonDisabled = false;
    this.fullSize = false;
    this._hasHeadingSlot = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('resize', this.#onWindowResize);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('resize', this.#onWindowResize);
    this.#resizeObserver?.disconnect();
    if (this.#shown) this.#finishClose('none', false);
  }

  get #dialog(): HTMLDialogElement | null {
    return this.renderRoot?.querySelector('dialog') ?? null;
  }

  /** The buttons that have text, in WinUI's order. */
  get #buttons(): ButtonKind[] {
    const kinds: ButtonKind[] = [];
    if (this.primaryButtonText) kinds.push('primary');
    if (this.secondaryButtonText) kinds.push('secondary');
    if (this.closeButtonText) kinds.push('close');
    return kinds;
  }

  override render() {
    const buttons = this.#buttons;
    const hasHeading = !!this.heading || this._hasHeadingSlot;
    const text: Record<ButtonKind, string> = {
      primary: this.primaryButtonText,
      secondary: this.secondaryButtonText,
      close: this.closeButtonText,
    };
    const disabled: Record<ButtonKind, boolean> = {
      primary: this.primaryButtonDisabled,
      secondary: this.secondaryButtonDisabled,
      close: false,
    };
    return html`<dialog
      part="dialog"
      class="dialog"
      aria-labelledby=${hasHeading ? 'heading' : nothing}
      aria-describedby="content"
      @cancel=${this.#onCancel}
      @close=${this.#onNativeClose}
      @keydown=${this.#onKeyDown}
    >
      <div part="body" class="body ${buttons.length ? '' : 'last'}">
        <div part="heading" id="heading" class="heading" ?hidden=${!hasHeading}>
          <slot name="heading" @slotchange=${this.#onHeadingSlotChange}>${this.heading}</slot>
        </div>
        <div id="content" class="content"><slot @slotchange=${this.#relayout}></slot></div>
        <div class="sizer" aria-hidden="true"></div>
      </div>
      <div part="commands" class="commands count-${buttons.length}" ?hidden=${!buttons.length}>
        ${buttons.map(
          (kind) =>
            html`<win-button
              part="${kind}-button"
              data-kind=${kind}
              appearance=${this.defaultButton === kind ? 'accent' : 'standard'}
              ?disabled=${disabled[kind]}
              @click=${() => this.#invoke(kind)}
              >${text[kind]}</win-button
            >`,
        )}
      </div>
    </dialog>`;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has('open') && changed.get('open') !== undefined) {
      if (this.open && !this.#shown) this.#startShow();
      else if (!this.open && this.#shown && !this.#closing) this.#requestClose('none');
    } else if (changed.has('open') && this.open && !this.#shown) {
      // Rendered with `open` already set.
      this.#startShow();
    }
    if (
      this.#shown &&
      (changed.has('primaryButtonText') ||
        changed.has('secondaryButtonText') ||
        changed.has('closeButtonText') ||
        changed.has('heading') ||
        changed.has('fullSize') ||
        changed.has('defaultButton'))
    ) {
      this.#layoutCommands();
    }
  }

  /**
   * Show the dialog. Resolves with `primary` or `secondary` for those buttons and `none`
   * for the close button, Escape or `hide()`. Rejects when another dialog is open.
   */
  show(): Promise<ContentDialogResult> {
    if (openDialog && openDialog !== this) {
      return Promise.reject(new DOMException('Only one win-content-dialog can be open at a time.', 'InvalidStateError'));
    }
    if (this.#shown && !this.#closing) {
      return new Promise((resolve) => {
        const previous = this.#resolve;
        this.#resolve = (r) => {
          previous?.(r);
          resolve(r);
        };
      });
    }
    return new Promise((resolve) => {
      this.#resolve = resolve;
      this.open = true;
    });
  }

  /** Close the dialog with result `none`. Raises `closing`, which can cancel it. */
  hide(): void {
    if (this.#shown) this.#requestClose('none');
    else this.open = false;
  }

  // ---- opening ------------------------------------------------------------------------

  #startShow(): void {
    const dialog = this.#dialog;
    if (!dialog) return;
    if (openDialog && openDialog !== this) {
      this.open = false;
      this.#resolve?.('none');
      this.#resolve = null;
      return;
    }
    openDialog = this;
    this.#shown = true;
    this.#closing = false;
    this.#cancelAnimations();
    if (!dialog.open) dialog.showModal();
    this.#layoutCommands();
    if (typeof ResizeObserver !== 'undefined') {
      this.#resizeObserver ??= new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width ?? 0;
        if (Math.abs(width - this.#lastBodyWidth) > 0.01) this.#layoutCommands();
      });
      // A zero-height sizer tracks the body's width only: rounding the body's heights
      // must not notify the observer again.
      const sizer = dialog.querySelector('.sizer');
      if (sizer) this.#resizeObserver.observe(sizer);
    }
    this.#focusInitial();

    // Open: scale 1.05 -> 1 over 250 ms (fast-out-slow-in), fade in over 83 ms.
    const scale = durationOf(dialog, '--win-duration-normal', 250);
    const fade = durationOf(dialog, '--win-duration-faster', 83);
    const easing = getComputedStyle(dialog).getPropertyValue('--win-easing-fast-out-slow-in').trim() || 'cubic-bezier(0,0,0,1)';
    if (scale > 0 || fade > 0) {
      const a = dialog.animate([{ transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: scale, easing });
      const b = dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, easing: 'linear' });
      this.#animations = [a, b];
      Promise.all([a.finished, b.finished]).then(
        () => this.#shown && !this.#closing && this.dispatchEvent(new Event('opened')),
        () => {},
      );
    } else {
      this.dispatchEvent(new Event('opened'));
    }
  }

  /**
   * WinUI's initial focus: the first focusable element in the content, otherwise the
   * default button, otherwise the first enabled button.
   */
  #focusInitial(): void {
    const auto = this.querySelector<HTMLElement>('[autofocus]');
    if (auto && this.#tryFocus(auto)) return;
    for (const el of this.querySelectorAll<HTMLElement>('*')) {
      if (el.closest('[slot="heading"]')) continue;
      const candidate = el.matches(FOCUSABLE) || el.localName.includes('-');
      if (candidate && this.#tryFocus(el)) return;
    }
    const buttons = [...(this.#dialog?.querySelectorAll<HTMLElement>('win-button') ?? [])];
    const preferred = buttons.find((b) => b.dataset.kind === this.defaultButton && !b.hasAttribute('disabled'));
    const target = preferred ?? buttons.find((b) => !b.hasAttribute('disabled'));
    if (target && this.#tryFocus(target)) return;
    this.#dialog?.focus();
  }

  #tryFocus(el: HTMLElement): boolean {
    if ((el as HTMLElement & { disabled?: boolean }).disabled) return false;
    if (el.getAttribute('tabindex') === '-1') return false;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility()) return false;
    el.focus({ preventScroll: true });
    const active = el.getRootNode() instanceof ShadowRoot ? (el.getRootNode() as ShadowRoot).activeElement : document.activeElement;
    return active === el || el.contains(active) || !!el.shadowRoot?.activeElement;
  }

  // ---- closing ------------------------------------------------------------------------

  #invoke(kind: ButtonKind): void {
    if (!this.#shown || this.#closing) return;
    if (kind === 'primary' && this.primaryButtonDisabled) return;
    if (kind === 'secondary' && this.secondaryButtonDisabled) return;
    const click = new Event(`${kind}buttonclick`, { cancelable: true });
    if (!this.dispatchEvent(click)) return;
    this.#requestClose(kind === 'close' ? 'none' : kind);
  }

  /** Raise `closing`; unless it is cancelled, play the close animation and close. */
  #requestClose(result: ContentDialogResult): void {
    if (!this.#shown || this.#closing) return;
    const closing = new CustomEvent('closing', { cancelable: true, detail: { result } });
    if (!this.dispatchEvent(closing)) {
      this.open = true;
      return;
    }
    this.#closing = true;
    this.#result = result;
    const dialog = this.#dialog;
    if (!dialog) {
      this.#finishClose(result);
      return;
    }
    // Close: scale 1 -> 1.05 over 167 ms, fade out over 83 ms.
    const scale = durationOf(dialog, '--win-duration-fast', 167);
    const fade = durationOf(dialog, '--win-duration-faster', 83);
    this.#cancelAnimations();
    if (scale > 0 || fade > 0) {
      const easing = getComputedStyle(dialog).getPropertyValue('--win-easing-fast-out-slow-in').trim() || 'cubic-bezier(0,0,0,1)';
      const a = dialog.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }], {
        duration: scale,
        easing,
        fill: 'forwards',
      });
      const b = dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade, easing: 'linear', fill: 'forwards' });
      this.#animations = [a, b];
      Promise.all([a.finished, b.finished]).then(
        () => this.#finishClose(result),
        () => {},
      );
    } else {
      this.#finishClose(result);
    }
  }

  #finishClose(result: ContentDialogResult, notify = true): void {
    const dialog = this.#dialog;
    this.#cancelAnimations();
    if (dialog?.open) dialog.close();
    this.#resizeObserver?.disconnect();
    this.#shown = false;
    this.#closing = false;
    if (openDialog === this) openDialog = null;
    this.open = false;
    const resolve = this.#resolve;
    this.#resolve = null;
    resolve?.(result);
    if (notify) this.dispatchEvent(new CustomEvent('closed', { detail: { result } }));
  }

  #cancelAnimations(): void {
    for (const a of this.#animations) a.cancel();
    this.#animations = [];
  }

  /** The result the dialog last closed with, or is closing with. */
  get result(): ContentDialogResult {
    return this.#result;
  }

  // ---- keyboard -----------------------------------------------------------------------

  /**
   * Escape: the browser's `cancel`, turned into WinUI's close action. It closes with
   * result `none` whether or not there is a close button.
   */
  #onCancel(e: Event): void {
    e.preventDefault();
    // Chromium's close-watcher rules make a repeat Escape without user activation
    // uncancelable: the native dialog closes whatever we do. #onNativeClose catches up.
    this.#uncancelableCancel = !e.cancelable;
    this.#invoke('close');
  }

  /**
   * The native dialog closed. Our own #finishClose clears #shown first, so a close seen
   * while still shown came from the browser (an uncancelable Escape, a `method="dialog"`
   * form): finish now, or reopen if the app cancelled the close it was asked for.
   */
  #onNativeClose(): void {
    const forced = this.#uncancelableCancel;
    this.#uncancelableCancel = false;
    if (!this.#shown) return;
    if (this.#closing) {
      this.#finishClose(this.#result);
    } else if (forced && this.open && this.#dialog) {
      this.#dialog.showModal();
    } else {
      this.#finishClose('none');
    }
  }

  #onKeyDown(e: KeyboardEvent): void {
    if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || this.defaultButton === 'none') return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const dialog = this.#dialog;
    for (const node of e.composedPath()) {
      if (node === dialog) break;
      if (node instanceof Element && node.matches(HANDLES_ENTER)) return;
    }
    const kind = this.defaultButton as ButtonKind;
    if (!this.#buttons.includes(kind)) return;
    e.preventDefault();
    this.#invoke(kind);
  }

  // ---- layout -------------------------------------------------------------------------

  #onHeadingSlotChange(e: Event): void {
    const nodes = (e.target as HTMLSlotElement).assignedNodes({ flatten: false });
    this._hasHeadingSlot = nodes.some((n) => n.nodeType === Node.ELEMENT_NODE || !!n.textContent?.trim());
  }

  #relayout = (): void => {
    if (this.#shown) this.#layoutCommands();
  };

  #onWindowResize = (): void => this.#relayout();

  /**
   * Grid star sizing for the command row (Grid.cpp, DistributeStarSpace). Columns are
   * resolved left to right: each gets its share of what is left, or its button's own
   * width if that is more, rounded to device pixels as LayoutRound does.
   */
  #layoutCommands(): void {
    const row = this.renderRoot?.querySelector<HTMLElement>('.commands');
    if (!row || row.hidden) {
      this.#roundBody();
      return;
    }
    const buttons = [...row.querySelectorAll<HTMLElement>('win-button')];
    const columns = buttons.length === 1 ? 2 : buttons.length;
    // Measure at natural widths: the dialog then sizes to its content.
    row.style.gridTemplateColumns = `repeat(${columns}, max-content)`;
    for (const b of buttons) b.style.width = 'max-content';
    const desired = buttons.map((b) => b.getBoundingClientRect().width);
    for (const b of buttons) b.style.width = '';
    if (buttons.length === 1) desired.unshift(0);
    const style = getComputedStyle(row);
    const gap = parseFloat(style.columnGap) || 0;
    const inner = row.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    const dpr = window.devicePixelRatio || 1;
    const round = (v: number) => Math.round(v * dpr) / dpr;
    let remaining = inner - gap * (columns - 1);
    const widths: number[] = [];
    for (let i = 0; i < columns; i++) {
      const share = remaining / (columns - i);
      const w = round(Math.max(desired[i] ?? 0, share));
      widths.push(w);
      remaining = Math.max(0, remaining - w);
    }
    row.style.gridTemplateColumns = widths.map((w) => `${w}px`).join(' ');
    this.#roundBody();
  }

  /** Title and content heights rounded up to device pixels, as WinUI's TextBlocks are. */
  #roundBody(): void {
    const body = this.renderRoot?.querySelector<HTMLElement>('.body');
    if (!body) return;
    roundUpHeights([body.querySelector<HTMLElement>('.heading'), body.querySelector<HTMLElement>('.content')]);
    this.#lastBodyWidth = body.querySelector('.sizer')?.getBoundingClientRect().width ?? 0;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-content-dialog': WinContentDialog;
  }
}
