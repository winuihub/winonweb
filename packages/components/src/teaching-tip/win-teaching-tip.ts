import { html, nothing, svg, type PropertyValues } from 'lit';
import { focusPath } from '../base/flyout-base.js';
import { roundUpHeights, roundUpWidths, snapToDevicePixel } from '../base/layout-round.js';
import { WinElement } from '../base/win-element.js';
import {
  choosePlacement,
  growthOrigin,
  mirrored,
  tailOf,
  targetedPosition,
  untargetedPosition,
  type EffectivePlacement,
  type Size,
  type TeachingTipPlacement,
} from './placement.js';
import { teachingTipStyles } from './teaching-tip.styles.js';

export type { TeachingTipPlacement } from './placement.js';

/** Why a tip closed (WinUI TeachingTipCloseReason). */
export type TeachingTipCloseReason = 'close-button' | 'light-dismiss' | 'programmatic';
/** When the tail shows (WinUI TeachingTipTailVisibility): `auto` is with a target only. */
export type TeachingTipTail = 'auto' | 'visible' | 'collapsed';
/** Which end the hero content is at; `auto` is the end away from the tail. */
export type TeachingTipHeroPlacement = 'auto' | 'top' | 'bottom';

/** Segoe Fluent Icons Cancel. */
const GLYPH_CANCEL = String.fromCharCode(0xe711);

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

/** s_expandAnimationDuration and easing; s_contractAnimationDuration and easing. */
const EXPAND = { duration: 300, easing: 'cubic-bezier(0.1, 0.9, 0.2, 1)' };
const CONTRACT = { duration: 200, easing: 'cubic-bezier(0.7, 0, 1, 0.5)', fill: 'forwards' as const };
/** The size a tip shrinks to: its tail's long side. */
const CONTRACTED = 20;

const FOCUSABLE =
  'a[href], button, input, select, textarea, [tabindex], [contenteditable=""], [contenteditable="true"], summary';

/**
 * The tail, pointing out of each edge: 22 along the edge, 9 out from the body's inner
 * edge. The stroke's centre lines meet 8.5 out, so the gutter cuts the point off.
 */
const TAIL = {
  bottom: svg`<path d="M0.5 -2 L11 8.5 L21.5 -2" />`,
  top: svg`<path d="M0.5 11 L11 0.5 L21.5 11" />`,
  right: svg`<path d="M-2 0.5 L8.5 11 L-2 21.5" />`,
  left: svg`<path d="M11 0.5 L0.5 11 L11 21.5" />`,
};
type Edge = keyof typeof TAIL;

/**
 * A WinUI TeachingTip.
 *
 * @summary A tip that points at a control, or sits at the edge of the window, to explain
 * a feature. Matches WinUI's TeachingTip.
 *
 * ```html
 * <win-button id="save">Save</win-button>
 * <win-teaching-tip anchor="save" heading="Saved as you go" subtitle="Your work is kept in the cloud."></win-teaching-tip>
 * ```
 *
 * It opens when `open` is set. With an `anchor` (or `target`) it points at that element,
 * in the first place it fits of WinUI's fallback order, the `placement` first; without
 * one it sits at the edge or corner of the window that `placement` names. Where it fits
 * nowhere it does not open, and `closed` fires, as in WinUI.
 *
 * It stays until it is closed: by its close button, or with `light-dismiss` by a press
 * outside (which does nothing else, as in WinUI), Escape or the window losing focus. A
 * light-dismiss tip takes focus; another leaves it where it is and is read out.
 *
 * Differences from WinUI: an open tip follows its target when the page scrolls; F6 is
 * left to the browser; `closing` has no deferral.
 *
 * @slot - The content, between the subtitle and the buttons. It has no margin of its own, as in WinUI.
 * @slot icon - A 20px icon before the title (WinUI IconSource).
 * @slot hero - An image or illustration that spans the tip (WinUI HeroContent).
 *
 * @csspart surface - The tip's body.
 * @csspart tail - The tail (an SVG).
 * @csspart hero - Wrapper around the hero content.
 * @csspart heading - The title.
 * @csspart subtitle - The subtitle.
 * @csspart action-button - The action button (a `win-button`).
 * @csspart close-button - The close button: a `win-button` with `close-button-text`, otherwise the X.
 *
 * @cssprop [--win-teaching-tip-min-width=320px] - The narrowest the tip gets, 16px of it the space around its body (WinUI TeachingTipMinWidth).
 *
 * @fires actionbuttonclick - The action button was clicked. The tip stays open.
 * @fires closebuttonclick - The close button was clicked; `closing` follows.
 * @fires {CustomEvent<{ reason: TeachingTipCloseReason }>} closing - The tip is about to close; `detail.reason` is `close-button`, `light-dismiss` or `programmatic`. Cancelable: `preventDefault()` keeps it open.
 * @fires {CustomEvent<{ reason: TeachingTipCloseReason }>} closed - The tip closed; `detail.reason` as for `closing`.
 */
export class WinTeachingTip extends WinElement {
  static override styles = [WinElement.styles, teachingTipStyles];

  static override properties = {
    open: { type: Boolean, reflect: true },
    anchor: { type: String, reflect: true },
    target: { attribute: false },
    heading: { type: String, reflect: true },
    subtitle: { type: String, reflect: true },
    placement: { type: String, reflect: true },
    placementMargin: { type: Number, attribute: 'placement-margin', reflect: true },
    tail: { type: String, reflect: true },
    lightDismiss: { type: Boolean, attribute: 'light-dismiss', reflect: true },
    actionButtonText: { type: String, attribute: 'action-button-text', reflect: true },
    actionButtonAppearance: { type: String, attribute: 'action-button-appearance', reflect: true },
    closeButtonText: { type: String, attribute: 'close-button-text', reflect: true },
    heroPlacement: { type: String, attribute: 'hero-placement', reflect: true },
    closeLabel: { type: String, attribute: 'close-label' },
    label: { type: String, reflect: true },
    _hasIcon: { state: true },
    _hasHero: { state: true },
    _effective: { state: true },
  };

  /** Whether the tip is showing (WinUI IsOpen). */
  declare open: boolean;
  /** The id of the element the tip points at (WinUI Target). Without one, or a `target`, the tip is untargeted. */
  declare anchor: string | undefined;
  /** The element the tip points at, instead of `anchor`. */
  declare target: Element | null;
  /** The bold title (WinUI Title). Named `heading` so it does not become a native tooltip. */
  declare heading: string;
  /** The text under the title. */
  declare subtitle: string;
  /** Where to open, if it fits there (WinUI PreferredPlacement). `top-right` is above the target, extending to its right; without a target these are the window's edges and corners. */
  declare placement: TeachingTipPlacement;
  /** Space between the tip and its target, or added to the space at the window's edge (WinUI PlacementMargin). */
  declare placementMargin: number;
  /** When the tail shows: `auto` (with a target), `visible` or `collapsed` (WinUI TailVisibility). */
  declare tail: TeachingTipTail;
  /** Close on a press outside, Escape or the window losing focus, and take focus on opening (WinUI IsLightDismissEnabled). */
  declare lightDismiss: boolean;
  /** Text of the action button; empty hides it (WinUI ActionButtonContent). */
  declare actionButtonText: string;
  /** The action button's look: `standard`, `accent` or `subtle` (WinUI ActionButtonStyle). */
  declare actionButtonAppearance: 'standard' | 'accent' | 'subtle';
  /** Text of a close button in the footer; empty shows an X in the corner, unless the tip is light-dismiss (WinUI CloseButtonContent). */
  declare closeButtonText: string;
  /** Which end the hero content is at: `auto` (away from the tail), `top` or `bottom`. */
  declare heroPlacement: TeachingTipHeroPlacement;
  /** Accessible name of the X. */
  declare closeLabel: string;
  /** Accessible name of the tip, in place of its `heading`. */
  declare label: string | undefined;
  declare private _hasIcon: boolean;
  declare private _hasHero: boolean;
  /** Where the open tip is (null before it first opens). */
  declare private _effective: EffectivePlacement | null;

  #shown = false;
  #closing = false;
  #reason: TeachingTipCloseReason = 'programmatic';
  #targeted = false;
  #returnFocus: HTMLElement | null = null;
  #animation: Animation | null = null;
  #frame = 0;
  #resizeObserver: ResizeObserver | null = null;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;
  #endSwallow: (() => void) | null = null;

  constructor() {
    super();
    this.open = false;
    this.target = null;
    this.heading = '';
    this.subtitle = '';
    this.placement = 'auto';
    this.placementMargin = 0;
    this.tail = 'auto';
    this.lightDismiss = false;
    this.actionButtonText = '';
    this.actionButtonAppearance = 'standard';
    this.closeButtonText = '';
    this.heroPlacement = 'auto';
    this.closeLabel = 'Close';
    this._hasIcon = false;
    this._hasHero = false;
    this._effective = null;
    // Where focus goes back to when the tip closes with focus inside it.
    this.addEventListener('focusin', (e) => {
      const from = e.relatedTarget;
      if (from instanceof HTMLElement && !this.contains(from)) this.#returnFocus = from;
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Put back in the page while open.
    if (this.hasUpdated && this.open) this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.#announceTimer);
    this.#endSwallow?.();
    this.#takeDown();
  }

  /** The footer's buttons, and whether the X shows (TeachingTip::UpdateButtonsState). */
  get #buttons(): { action: boolean; close: boolean; x: boolean } {
    const close = !!this.closeButtonText;
    return { action: !!this.actionButtonText, close, x: !close && !this.lightDismiss };
  }

  get #popup(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null;
  }

  get #target(): Element | null {
    if (this.target) return this.target;
    if (!this.anchor || !this.isConnected) return null;
    return (this.getRootNode() as Document | ShadowRoot).getElementById?.(this.anchor) ?? null;
  }

  override render() {
    const { action, close, x } = this.#buttons;
    const effective = this._effective ?? 'top';
    const name = this.label || this.heading;
    const heroAtBottom =
      this.heroPlacement === 'bottom' ||
      (this.heroPlacement !== 'top' && (effective.startsWith('bottom') || effective.endsWith('-bottom')));
    return html`<div
        class="popup"
        popover="manual"
        role=${this.lightDismiss ? 'dialog' : 'region'}
        aria-label=${name || nothing}
        aria-describedby=${this.subtitle ? 'subtitle' : nothing}
        tabindex="-1"
        data-dismiss=${this.lightDismiss ? 'light' : 'none'}
        data-close=${x ? 'header' : 'footer'}
      >
        <div part="surface" class="surface">
          <div part="hero" class="hero ${heroAtBottom ? 'bottom' : ''}" ?hidden=${!this._hasHero}>
            <slot name="hero" @slotchange=${this.#onHeroSlotChange}></slot>
          </div>
          <div class="main">
            <div class="scroller">
              <div class="header">
                <div class="icon" ?hidden=${!this._hasIcon}>
                  <slot name="icon" @slotchange=${this.#onIconSlotChange}></slot>
                </div>
                <div class="titles">
                  <div part="heading" class="title">${this.heading}</div>
                  <div part="subtitle" class="subtitle" id="subtitle">${this.subtitle}</div>
                </div>
              </div>
              <div class="content"><slot></slot></div>
              <div class="actions" ?hidden=${!action && !close}>
                ${action
                  ? html`<div class="cell">
                      <win-button
                        part="action-button"
                        appearance=${this.actionButtonAppearance}
                        @click=${this.#onActionClick}
                        >${this.actionButtonText}</win-button
                      >
                    </div>`
                  : nothing}
                ${close
                  ? html`<div class="cell">
                      <win-button part="close-button" @click=${this.#onCloseClick}>${this.closeButtonText}</win-button>
                    </div>`
                  : nothing}
              </div>
            </div>
            ${x
              ? html`<button
                    part="close-button"
                    class="close"
                    id="close"
                    type="button"
                    aria-label=${this.closeLabel}
                    @click=${this.#onCloseClick}
                  >
                    <span class="close-face" aria-hidden="true">${GLYPH_CANCEL}</span>
                  </button>
                  <win-tooltip for="close">${this.closeLabel}</win-tooltip>`
              : nothing}
          </div>
        </div>
        ${this.#renderTail(tailOf(effective).edge)}
      </div>
      <span class="announcer" aria-live="polite"></span>`;
  }

  #renderTail(edge: Edge) {
    const box = edge === 'top' || edge === 'bottom' ? '0 0 22 9' : '0 0 9 22';
    return html`<svg part="tail" class="tail" viewBox=${box} aria-hidden="true">${TAIL[edge]}</svg>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!this.hasUpdated) {
      // Known before the first slotchange, for a tip that starts open.
      this._hasIcon = !!this.querySelector(':scope > [slot="icon"]');
      this._hasHero = !!this.querySelector(':scope > [slot="hero"]');
    }
    if (changed.has('open') && changed.get('open') === true && !this.open && this.#shown && !this.#closing) {
      // IsOpen = false raises Closing; cancelling it puts IsOpen back.
      const closing = new CustomEvent('closing', { cancelable: true, detail: { reason: this.#reason } });
      if (!this.dispatchEvent(closing)) {
        this.#reason = 'programmatic';
        this.open = true;
      }
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (this.open && this.#closing) this.#takeDown();
    if (this.open && !this.#shown) this.#show();
    else if (!this.open && this.#shown && !this.#closing) this.#hide();
    else if (this.open && this.#shown) {
      const moved = ['anchor', 'target', 'placement', 'heroPlacement'].some((p) => changed.has(p));
      if (moved && !this.#determinePlacement()) return;
      if (changed.has('lightDismiss')) this.#listen();
      this.#round();
      this.#place();
    }
  }

  // --- Opening -----------------------------------------------------------------

  #show(): void {
    const popup = this.#popup;
    if (!popup || !this.isConnected) return;
    if (supportsPopover && !popup.matches(':popover-open')) popup.showPopover();
    popup.classList.add('shown');
    popup.inert = false;
    // Measure at the origin, where the whole window is free to lay out in.
    popup.style.left = '0px';
    popup.style.top = '0px';
    this.#round();
    if (!this.#determinePlacement()) return;

    this.#shown = true;
    this.#reason = 'programmatic';
    this.#place();
    this.#listen();
    this.#resizeObserver ??= new ResizeObserver(() => this.#place());
    const surface = popup.querySelector('.surface');
    if (surface) this.#resizeObserver.observe(surface);

    if (this.lightDismiss) this.#focusInside();
    else this.#announce();

    const size = this.#size(popup);
    const scale = Math.min(0.01, CONTRACTED / size.width);
    this.#animate(popup, size, [{ transform: `scale(${scale})` }, { transform: 'scale(1)' }], EXPAND, () => {
      // For anything that changed meanwhile.
      this.#round();
      this.#place();
    });
  }

  /** Decide where the tip goes. Where it fits nowhere, close it and return false. */
  #determinePlacement(): boolean {
    const popup = this.#popup;
    if (!popup) return false;
    const size = this.#size(popup);
    const view = this.#view();
    const target = this.#target;
    this.#targeted = !!target;
    let effective: EffectivePlacement | null;
    if (target) {
      const hero = popup.querySelector<HTMLElement>('.hero');
      effective = choosePlacement(
        size,
        target.getBoundingClientRect(),
        view,
        this.#preferred(popup),
        this._hasHero && hero
          ? {
              height: hero.offsetHeight,
              contentHeight: popup.querySelector<HTMLElement>('.main')?.offsetHeight ?? 0,
              placement: this.heroPlacement,
            }
          : null,
      );
    } else {
      effective = view.height > size.height && view.width > size.width ? 'bottom' : null;
    }
    if (!effective) {
      const reason: TeachingTipCloseReason = 'programmatic';
      this.dispatchEvent(new CustomEvent('closing', { detail: { reason } }));
      this.#takeDown();
      this.open = false;
      this.dispatchEvent(new CustomEvent('closed', { detail: { reason } }));
      return false;
    }
    this._effective = effective;
    return true;
  }

  /** Put the tip where it goes, and its tail on the right side of it. */
  #place(): void {
    const popup = this.#popup;
    const effective = this._effective;
    if (!popup || !effective || this.#closing) return;
    const size = this.#size(popup);
    const target = this.#targeted ? this.#target : null;
    const { left, top } = target
      ? targetedPosition(size, target.getBoundingClientRect(), effective, this.placementMargin || 0)
      : untargetedPosition(size, this.#view(), this.#preferred(popup), this.placementMargin || 0);
    popup.style.left = `${snapToDevicePixel(left)}px`;
    popup.style.top = `${snapToDevicePixel(top)}px`;

    const tail = this.tail === 'visible' || (this.tail !== 'collapsed' && !!target);
    const { edge, align } = tailOf(effective);
    if (tail) popup.dataset.tail = edge;
    else delete popup.dataset.tail;
    popup.dataset.tailAlign = align;
    const origin = growthOrigin(effective, size);
    popup.style.transformOrigin = `${origin.x}px ${origin.y}px`;
  }

  #preferred(popup: HTMLElement): TeachingTipPlacement {
    const placement = this.placement || 'auto';
    return getComputedStyle(popup).direction === 'rtl' ? mirrored(placement) : placement;
  }

  /** The popup's layout size: unlike its rectangle, not scaled by the opening animation. */
  #size(popup: HTMLElement): Size {
    const style = getComputedStyle(popup);
    return { width: parseFloat(style.width) || 0, height: parseFloat(style.height) || 0 };
  }

  #view(): Size {
    return { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight };
  }

  /** Text sizes rounded up to device pixels, as WinUI's TextBlocks are. */
  #round(): void {
    // Not while the tip is scaled: what it measures would be too.
    if (this.#animation) return;
    const root = this.renderRoot;
    roundUpWidths([root.querySelector<HTMLElement>('.titles')]);
    roundUpHeights([root.querySelector<HTMLElement>('.title'), root.querySelector<HTMLElement>('.subtitle')]);
    // The footer's cells at their buttons' own widths, which are the least they get.
    const actions = root.querySelector<HTMLElement>('.actions');
    actions?.classList.add('measure');
    roundUpWidths(root.querySelectorAll<HTMLElement>('.cell'));
    actions?.classList.remove('measure');
  }

  // --- Focus -------------------------------------------------------------------

  /** A light-dismiss tip focuses the first thing in it that takes focus. */
  #focusInside(): void {
    const active = focusPath()[0];
    this.#returnFocus = active instanceof HTMLElement && active !== document.body ? active : null;
    const popup = this.#popup;
    if (!popup) return;
    const own = popup.querySelectorAll<HTMLElement>('win-button, .close');
    for (const el of [...this.querySelectorAll<HTMLElement>('*'), ...own]) {
      if (!el.matches(FOCUSABLE) && !el.localName.includes('-')) continue;
      if ((el as HTMLElement & { disabled?: boolean }).disabled || el.getAttribute('tabindex') === '-1') continue;
      el.focus({ preventScroll: true });
      if (focusPath().includes(el)) return;
    }
    popup.focus({ preventScroll: true });
  }

  /** Read the tip out: the live region is filled a moment later, so that its change is seen. */
  #announce(): void {
    const region = this.renderRoot.querySelector('.announcer');
    if (!region) return;
    region.textContent = '';
    clearTimeout(this.#announceTimer);
    const text = [this.label || this.heading, this.subtitle].filter(Boolean).join('. ');
    this.#announceTimer = setTimeout(() => {
      region.textContent = text;
    }, 150);
  }

  // --- Closing -----------------------------------------------------------------

  #close(reason: TeachingTipCloseReason): void {
    if (!this.open) return;
    this.#reason = reason;
    this.open = false;
  }

  #hide(): void {
    const popup = this.#popup;
    if (!popup) return;
    const reason = this.#reason;
    this.#closing = true;
    this.#unlisten();
    this.#resizeObserver?.disconnect();
    clearTimeout(this.#announceTimer);
    if (focusPath().includes(this)) {
      const back = this.#returnFocus?.isConnected ? this.#returnFocus : this.#target;
      if (back instanceof HTMLElement) back.focus({ preventScroll: true });
    }
    popup.inert = true;
    const size = this.#size(popup);
    const end = `scale(${CONTRACTED / size.width}, ${CONTRACTED / size.height})`;
    this.#animate(popup, size, [{ transform: 'scale(1)' }, { transform: end }], CONTRACT, () => {
      this.#takeDown();
      this.dispatchEvent(new CustomEvent('closed', { detail: { reason } }));
    });
  }

  /** Remove the tip from view at once. */
  #takeDown(): void {
    this.#unlisten();
    this.#resizeObserver?.disconnect();
    this.#animation?.cancel();
    this.#animation = null;
    this.#shown = false;
    this.#closing = false;
    const popup = this.#popup;
    if (!popup) return;
    popup.classList.remove('shown');
    if (supportsPopover && popup.matches(':popover-open')) popup.hidePopover();
  }

  /** Run the opening or closing animation, then `done`. */
  #animate(popup: HTMLElement, size: Size, frames: Keyframe[], timing: KeyframeAnimationOptions, done: () => void): void {
    this.#animation?.cancel();
    this.#animation = null;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !size.width || !size.height) {
      done();
      return;
    }
    const animation = popup.animate(frames, timing);
    this.#animation = animation;
    let finished = false;
    const finish = (): void => {
      if (finished || this.#animation !== animation) return;
      finished = true;
      this.#animation = null;
      animation.cancel();
      done();
    };
    animation.finished.then(finish, () => {});
    // A hidden page does not run its animations.
    setTimeout(finish, Number(timing.duration) + 100);
  }

  // --- Events ------------------------------------------------------------------

  #listen(): void {
    this.#unlisten();
    document.addEventListener('scroll', this.#onScroll, { capture: true, passive: true });
    window.addEventListener('resize', this.#onViewportChange);
    if (!this.lightDismiss) return;
    document.addEventListener('pointerdown', this.#onPointerDown, true);
    document.addEventListener('keydown', this.#onKeyDown);
    window.addEventListener('blur', this.#onWindowBlur);
  }

  #unlisten(): void {
    document.removeEventListener('scroll', this.#onScroll, { capture: true });
    window.removeEventListener('resize', this.#onViewportChange);
    document.removeEventListener('pointerdown', this.#onPointerDown, true);
    document.removeEventListener('keydown', this.#onKeyDown);
    window.removeEventListener('blur', this.#onWindowBlur);
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  #onScroll = (e: Event): void => {
    if (this.#targeted && !e.composedPath().includes(this)) this.#onViewportChange();
  };

  #onViewportChange = (): void => {
    this.#frame ||= requestAnimationFrame(() => {
      this.#frame = 0;
      this.#place();
    });
  };

  #onPointerDown = (e: PointerEvent): void => {
    if (e.composedPath().includes(this)) return;
    this.#swallowClick();
    this.#close('light-dismiss');
  };

  #onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    e.preventDefault();
    this.#close('light-dismiss');
  };

  #onWindowBlur = (): void => this.#close('light-dismiss');

  /**
   * The press that dismisses a tip goes to WinUI's dismiss layer, not to what is under it:
   * stop the click it ends in (until the next press, as it may never come).
   */
  #swallowClick(): void {
    this.#endSwallow?.();
    const stop = (e: MouseEvent): void => {
      // A click from the keyboard or script is not this press's.
      if (e.detail === 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      end();
    };
    const end = (): void => {
      window.removeEventListener('click', stop, true);
      window.removeEventListener('pointerdown', end, true);
      this.#endSwallow = null;
    };
    window.addEventListener('click', stop, true);
    // This press's own pointerdown has passed the window already.
    window.addEventListener('pointerdown', end, true);
    this.#endSwallow = end;
  }

  #onActionClick(): void {
    this.dispatchEvent(new Event('actionbuttonclick'));
  }

  #onCloseClick(): void {
    this.dispatchEvent(new Event('closebuttonclick'));
    this.#close('close-button');
  }

  #onIconSlotChange(e: Event): void {
    this._hasIcon = (e.target as HTMLSlotElement).assignedNodes({ flatten: true }).length > 0;
  }

  #onHeroSlotChange(e: Event): void {
    this._hasHero = (e.target as HTMLSlotElement).assignedElements({ flatten: true }).length > 0;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-teaching-tip': WinTeachingTip;
  }
}
