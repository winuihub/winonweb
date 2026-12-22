import { html, nothing } from 'lit';
import { WinElement } from '../base/win-element.js';
import { WinButtonBase } from '../base/button-base.js';
import { roundUpWidths } from '../base/layout-round.js';
import { animateChevron, chevronPath } from '../base/animated-chevron.js';
import type { WinFlyoutBase } from '../base/flyout-base.js';
import { splitButtonStyles } from './split-button.styles.js';

/**
 * A WinUI SplitButton: a button with a primary action and a chevron half that opens a
 * menu.
 *
 * @summary A command plus a menu of related ones. Matches WinUI's SplitButton (SplitButtonStyle).
 *
 * A click on the primary half, or Space or Enter, is the button's `click` (WinUI's
 * SplitButton.Click). A click on the chevron half, F4 or Alt+Down opens the
 * `win-menu-flyout` in the `flyout` slot, below the button with left edges aligned
 * (SplitButton.OpenFlyout's BottomEdgeAlignedLeft) unless the menu has its own
 * `placement`; that click does not reach `click` listeners. Clicks inside the menu
 * bubble through the button as through any ancestor: `event.target === splitButton`
 * is the primary action.
 *
 * One tab stop and one accessible button, as WinUI exposes one element (Invoke for the
 * primary action, ExpandCollapse for the menu): `aria-expanded` follows the menu and
 * `aria-keyshortcuts` names F4 and Alt+Down.
 *
 * Padding is the primary half's: style `::part(primary)` (WinUI's Padding; the Gallery
 * samples set 0 and 5).
 *
 * @slot - The primary half's content: text, or an element such as a colour swatch.
 * @slot flyout - The `win-menu-flyout` (or `win-flyout`) the chevron half opens.
 *
 * @csspart base - The two halves.
 * @csspart primary - The primary half (WinUI PrimaryButton and its background): padding 6 11 7.
 * @csspart label - Wrapper around the default slot.
 * @csspart secondary - The chevron half (SecondaryButton), 35 wide.
 * @csspart chevron - The 12px chevron.
 *
 * @cssstate pressed - Held down with Space or Enter: both halves pressed (TouchPressed).
 * @cssstate touch-pressed - Held down by touch: both halves pressed.
 * @cssstate open - The menu is open (FlyoutOpen: both halves pressed).
 *
 * @fires click - The primary action: native click, also fired by Space and Enter. Not fired while disabled.
 */
export class WinSplitButton extends WinButtonBase {
  static override styles = [WinElement.styles, splitButtonStyles];

  /**
   * The role and the focus are on the inner button, so that the flyout in its slot is beside the button and
   * not in it: what is inside a button is hidden from assistive technology.
   */
  static override shadowRootOptions: ShadowRootInit = { ...WinButtonBase.shadowRootOptions, delegatesFocus: true };

  #open = false;
  #chevronDown = false;
  #chevronAnimation: Animation | null = null;
  #textObserver: MutationObserver | null = null;
  #roundQueued = false;
  #swallowClick = false;

  constructor() {
    super();
    // WinUI's light-dismiss layer takes the press that closes the menu: a click that
    // began as that press does nothing. Capture at the host runs before ButtonBase.
    this.addEventListener(
      'click',
      (e) => {
        if (!this.#swallowClick) return;
        this.#swallowClick = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      { capture: true },
    );
    this.addEventListener('pointerdown', this.#onPointerDown);
    this.addEventListener('keydown', this.#onMenuKeyDown);
    this.addEventListener('keyup', this.#onMenuKeyUp);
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

  /** Open the menu (WinUI OpenFlyout). */
  openFlyout(): void {
    const flyout = this.flyout;
    if (!flyout || this.isDisabled) return;
    flyout.showAt(this, { placement: flyout.placement ? undefined : 'bottom-start' });
  }

  /** Close the menu (WinUI CloseFlyout). */
  closeFlyout(): void {
    this.flyout?.hide();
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
    this.#endTouch();
  }

  /** Whether it is on, for one that toggles. */
  protected get pressed(): boolean | undefined {
    return undefined;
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
        aria-pressed=${this.pressed === undefined ? nothing : String(this.pressed)}
        aria-expanded=${flyout ? (this.#open ? 'true' : 'false') : nothing}
        aria-keyshortcuts=${flyout ? 'F4 Alt+ArrowDown' : nothing}
        aria-disabled=${disabled ? 'true' : nothing}
      >
        <span class="focus-ring"></span>
        <span part="primary" class="primary"
          ><span part="label" class="label"><slot @slotchange=${this.#queueRound}></slot></span
        ></span>
        <span part="secondary" class="secondary" @click=${this.#onSecondaryClick}>
          <svg part="chevron" class="chevron" viewBox="-6 -6 12 12" aria-hidden="true" focusable="false">
            ${chevronPath}
          </svg>
        </span>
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

  // --- The two halves ---------------------------------------------------------------

  /** A click that reached the host from the primary half or the keyboard: the button's own. */
  protected override activate(e: MouseEvent): void {
    const flyout = this.flyout;
    if (flyout && e.composedPath().includes(flyout)) return;
    this.primaryAction();
  }

  /** What a primary click does before `click` listeners run (WinUI OnClickPrimary). */
  protected primaryAction(): void {}

  /** The chevron half opens the menu; its click is not the button's click. */
  #onSecondaryClick = (e: MouseEvent): void => {
    e.stopPropagation();
    if (this.isDisabled) return;
    this.openFlyout();
  };

  // F4 and Alt+Down open the menu, on key up as in SplitButton.OnSplitButtonKeyUp.
  #isMenuKey = (e: KeyboardEvent): boolean =>
    e.key === 'F4' ? !e.altKey && !e.ctrlKey && !e.metaKey : e.key === 'ArrowDown' && e.altKey;

  #onMenuKeyDown = (e: KeyboardEvent): void => {
    if (e.target === this && this.#isMenuKey(e)) e.preventDefault();
  };

  #onMenuKeyUp = (e: KeyboardEvent): void => {
    if (e.target !== this || !this.#isMenuKey(e) || this.isDisabled) return;
    e.preventDefault();
    this.openFlyout();
  };

  // --- Pointer: touch presses both halves, the chevron moves under a press -----------

  #onPointerDown = (e: PointerEvent): void => {
    const flyout = this.flyout;
    if (flyout && e.composedPath().includes(flyout)) return;
    // WinUI keys hover off the last pointer type: after touch, no half shows hover.
    this.setState('touch', e.pointerType === 'touch');
    if (e.button !== 0 || this.isDisabled || this.#open || this.#hasState('dismissing')) return;
    if (e.pointerType === 'touch') {
      this.setState('touch-pressed', true);
      window.addEventListener('pointerup', this.#endTouch, true);
      window.addEventListener('pointercancel', this.#endTouch, true);
    }
    const secondary = this.renderRoot.querySelector('.secondary');
    if (!secondary || !e.composedPath().includes(secondary)) return;
    this.#pressChevron(true);
    const release = (): void => {
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
      this.#pressChevron(false);
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  };

  #endTouch = (): void => {
    this.setState('touch-pressed', false);
    window.removeEventListener('pointerup', this.#endTouch, true);
    window.removeEventListener('pointercancel', this.#endTouch, true);
  };

  #pressChevron(down: boolean): void {
    if (down === this.#chevronDown) return;
    this.#chevronDown = down;
    this.#chevronAnimation?.cancel();
    this.#chevronAnimation = animateChevron(this.renderRoot?.querySelector('.chevron'), down);
  }

  #hasState(name: string): boolean {
    return this.customStates?.has(name) ?? false;
  }

  // --- Menu open / close --------------------------------------------------------------

  #onFlyoutOpen = (e: Event): void => {
    if (e.target !== this.flyout) return;
    this.#open = true;
    this.setState('open', true);
    this.requestUpdate();
    window.addEventListener('pointerdown', this.#onWindowPointerDown, true);
  };

  #onFlyoutClose = (e: Event): void => {
    if (e.target !== this.flyout) return;
    this.#open = false;
    this.setState('open', false);
    this.requestUpdate();
    window.removeEventListener('pointerdown', this.#onWindowPointerDown, true);
  };

  /**
   * A press on the button while the menu is open only closes the menu: no hover or
   * pressed look for it, and its click is neither the primary action (swallowed here)
   * nor a reopening (the menu ignores a showAt from the press that dismissed it).
   */
  #onWindowPointerDown = (e: PointerEvent): void => {
    const path = e.composedPath();
    const flyout = this.flyout;
    if (!path.includes(this) || (flyout && path.includes(flyout))) return;
    this.setState('dismissing', true);
    this.#swallowClick = true;
    window.addEventListener('pointerup', this.#endDismiss, true);
    window.addEventListener('pointercancel', this.#endDismiss, true);
  };

  #endDismiss = (): void => {
    this.setState('dismissing', false);
    window.removeEventListener('pointerup', this.#endDismiss, true);
    window.removeEventListener('pointercancel', this.#endDismiss, true);
    window.removeEventListener('pointerdown', this.#onWindowPointerDown, true);
    // The click, if any, follows the pointerup in the same task.
    if (this.#swallowClick) setTimeout(() => (this.#swallowClick = false));
  };

  // --- Text width ----------------------------------------------------------------------

  /** WinUI rounds the content's text width up to the device pixel (Gallery: 'Choose color' 81.5). */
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
    'win-split-button': WinSplitButton;
  }
}
