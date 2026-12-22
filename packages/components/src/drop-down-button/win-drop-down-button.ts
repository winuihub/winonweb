import { html, nothing } from 'lit';
import { WinElement } from '../base/win-element.js';
import { WinButtonBase } from '../base/button-base.js';
import { roundUpWidths } from '../base/layout-round.js';
import { animateChevron, chevronPath } from '../base/animated-chevron.js';
import type { WinFlyoutBase } from '../base/flyout-base.js';
import { dropDownButtonAllStyles } from './drop-down-button.styles.js';

/**
 * A WinUI DropDownButton: a button that shows a chevron and opens a menu.
 *
 * @summary Opens a menu of commands. Matches WinUI's DropDownButton (DefaultDropDownButtonStyle).
 *
 * Put a `win-menu-flyout` (or a `win-flyout`) in the `flyout` slot (WinUI's
 * `DropDownButton.Flyout`). The button opens it on a click, Space or Enter, below the
 * button with left edges aligned (BottomEdgeAlignedLeft, as every WinUI Gallery sample
 * sets it) unless the flyout has its own `placement`. Clicks inside the flyout bubble
 * through the button as through any ancestor, but do not reopen it; check `event.target`
 * in a click listener on the button.
 *
 * @slot - The button's content: text, or an icon such as a 20px glyph (WinUI's FontIcon).
 * @slot flyout - The `win-menu-flyout` or `win-flyout` the button opens.
 *
 * @csspart base - The button surface: fill, border and content padding.
 * @csspart content - The content column (WinUI ContentPresenter), centred.
 * @csspart label - Wrapper around the default slot.
 * @csspart chevron - The 12px chevron (WinUI ChevronIcon).
 *
 * @cssstate pressed - The button is held down with Space or Enter.
 * @cssstate open - The menu is open.
 *
 * @fires click - Native click, also fired on keyboard activation. Not fired while disabled.
 */
export class WinDropDownButton extends WinButtonBase {
  static override styles = [WinElement.styles, dropDownButtonAllStyles];

  /**
   * The role and the focus are on the inner button, so that the flyout in its slot is beside the button and
   * not in it: what is inside a button is hidden from assistive technology.
   */
  static override shadowRootOptions: ShadowRootInit = { ...WinButtonBase.shadowRootOptions, delegatesFocus: true };

  #open = false;
  #pressing = false;
  #chevronAnimation: Animation | null = null;
  #textObserver: MutationObserver | null = null;
  #roundQueued = false;

  constructor() {
    super();
    this.addEventListener('pointerdown', this.#onPointerDown);
    // `open` and `close` do not bubble; a capture listener still sees them.
    this.addEventListener('open', this.#onFlyoutOpen, true);
    this.addEventListener('close', this.#onFlyoutClose, true);
  }

  /** The menu or flyout in the `flyout` slot (WinUI Flyout). */
  get flyout(): WinFlyoutBase | null {
    for (const child of this.children) {
      if (child.slot === 'flyout') return child as WinFlyoutBase;
    }
    return null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#textObserver ??= new MutationObserver(() => this.#queueRound());
    this.#textObserver.observe(this, { characterData: true, childList: true, subtree: true });
    // The text faces (local() aliases) load on first use, after the first frame.
    document.fonts?.addEventListener('loadingdone', this.#queueRound);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#textObserver?.disconnect();
    document.fonts?.removeEventListener('loadingdone', this.#queueRound);
    this.#endDismiss();
  }

  override render() {
    const disabled = this.isDisabled;
    const flyout = this.flyout;
    const description = this.hostDescription();
    return html`<div
        part="base"
        class="base"
        role="button"
        tabindex=${disabled ? nothing : '0'}
        aria-label=${this.hostLabel() ?? nothing}
        aria-describedby=${description ? 'host-description' : nothing}
        aria-haspopup=${flyout ? (flyout.localName === 'win-flyout' ? 'dialog' : 'menu') : nothing}
        aria-expanded=${flyout ? (this.#open ? 'true' : 'false') : nothing}
        aria-disabled=${disabled ? 'true' : nothing}
      >
        <span class="focus-ring"></span>
        <span part="content" class="content"
          ><span part="label" class="label"><slot @slotchange=${this.#queueRound}></slot></span
        ></span>
        <svg part="chevron" class="chevron" viewBox="-6 -6 12 12" aria-hidden="true" focusable="false">
          ${chevronPath}
        </svg>
      </div>
      <slot name="flyout" @slotchange=${() => this.requestUpdate()}></slot>
      ${description ? html`<span id="host-description" hidden>${description}</span>` : nothing}`;
  }

  protected override firstUpdated(): void {
    this.#queueRound();
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    if (this.isDisabled && this.#open) this.flyout?.hide();
  }

  // --- Opening -------------------------------------------------------------------

  protected override activate(e: MouseEvent): void {
    const flyout = this.flyout;
    if (!flyout || e.composedPath().includes(flyout)) return;
    if (flyout.open) {
      flyout.hide();
      return;
    }
    flyout.showAt(this, { placement: flyout.placement ? undefined : 'bottom-start' });
  }

  #onFlyoutOpen = (e: Event): void => {
    if (e.target !== this.flyout) return;
    this.#open = true;
    this.setState('open', true);
    this.requestUpdate();
    // WinUI's light-dismiss layer takes the press that closes the menu: the button shows
    // neither its hover nor its pressed state for it. That pointerdown reaches the window
    // before the menu's own document-level listener closes the menu.
    window.addEventListener('pointerdown', this.#onWindowPointerDown, true);
  };

  #onFlyoutClose = (e: Event): void => {
    if (e.target !== this.flyout) return;
    this.#open = false;
    this.setState('open', false);
    this.requestUpdate();
    window.removeEventListener('pointerdown', this.#onWindowPointerDown, true);
  };

  #onWindowPointerDown = (e: PointerEvent): void => {
    const path = e.composedPath();
    const flyout = this.flyout;
    if (!path.includes(this) || (flyout && path.includes(flyout))) return;
    this.setState('dismissing', true);
    window.addEventListener('pointerup', this.#endDismiss, true);
    window.addEventListener('pointercancel', this.#endDismiss, true);
  };

  #endDismiss = (): void => {
    this.setState('dismissing', false);
    window.removeEventListener('pointerup', this.#endDismiss, true);
    window.removeEventListener('pointercancel', this.#endDismiss, true);
    window.removeEventListener('pointerdown', this.#onWindowPointerDown, true);
  };

  // --- Chevron motion --------------------------------------------------------------

  #onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || this.isDisabled || this.#open) return;
    const flyout = this.flyout;
    if (flyout && e.composedPath().includes(flyout)) return;
    if (this.customStates?.has('dismissing')) return;
    this.#pressChevron(true);
    const release = (): void => {
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
      this.#pressChevron(false);
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  };

  /** Space and Enter show the pressed state through ButtonBase; the chevron follows it. */
  protected override setState(name: string, on: boolean): void {
    super.setState(name, on);
    if (name === 'pressed') this.#pressChevron(on);
  }

  #pressChevron(down: boolean): void {
    if (down === this.#pressing) return;
    this.#pressing = down;
    this.#chevronAnimation?.cancel();
    this.#chevronAnimation = animateChevron(this.renderRoot?.querySelector('.chevron'), down);
  }

  // --- Text width --------------------------------------------------------------------

  /** WinUI rounds the content's text width up to the device pixel (Gallery: 'Email' 77.5 wide). */
  #queueRound = (): void => {
    if (this.#roundQueued) return;
    this.#roundQueued = true;
    requestAnimationFrame(() => {
      this.#roundQueued = false;
      roundUpWidths([this.renderRoot?.querySelector<HTMLElement>('.label')]);
    });
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-drop-down-button': WinDropDownButton;
  }
}
