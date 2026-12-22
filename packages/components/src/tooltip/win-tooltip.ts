import { html, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { roundUpWidths } from '../base/layout-round.js';
import { tooltipStyles } from './tooltip.styles.js';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

type InputMode = 'mouse' | 'touch' | 'keyboard' | 'programmatic';

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

/**
 * ToolTipService timing (dxaml/xcp/dxaml/lib/ToolTipService_Partial.cpp). The base delay
 * is SPI_GETMOUSEHOVERTIME, 400 ms by default: mouse and keyboard wait twice that, touch
 * once. Within BETWEEN_SHOW_DELAY_MS of another tooltip closing, a mouse tooltip
 * "reshows" after 1x (the source's 1.5 factor truncates to 1 in an INT64 cast) and a
 * touch one at once.
 */
const HOVER_TIME = 400;
const BETWEEN_SHOW_DELAY = 200;

/** Placement offsets (ToolTip_Partial.h): DEFAULT_{MOUSE,KEYBOARD,TOUCH}_OFFSET. */
const OFFSET: Record<InputMode, number> = { mouse: 20, keyboard: 12, touch: 44, programmatic: 12 };
/** CONTEXT_MENU_HINT_VERTICAL_OFFSET: a touch point is taken 5px above the contact. */
const TOUCH_HINT_OFFSET = -5;

/**
 * Keys that leave an automatic tooltip open (ToolTipService's "special keys"); any other
 * key closes it.
 */
const KEEP_OPEN_KEYS = new Set([
  'Alt',
  'Backspace',
  'Delete',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'End',
  'Home',
  'Insert',
  'PageUp',
  'PageDown',
  ' ',
]);

/** When the last automatic tooltip closed, page-wide, for the reshow delay. */
let lastClosedAt = -Infinity;
/** The one automatic tooltip that is open, as ToolTipService allows only one. */
let current: WinTooltip | null = null;

let idCounter = 0;

/**
 * A WinUI ToolTip.
 *
 * @summary A short description of a control, shown after the pointer rests on it or it
 * gets keyboard focus. Matches WinUI's ToolTip and ToolTipService behavior.
 *
 * Attach it to its owner with `for` (the owner's id), or place it inside the owner:
 *
 * ```html
 * <win-button id="save">Save</win-button>
 * <win-tooltip for="save">Save the document (Ctrl+S)</win-tooltip>
 * ```
 *
 * The owner gets `aria-describedby` pointing at the tooltip.
 *
 * Timing follows ToolTipService: 800 ms after the mouse comes to rest (400 ms within
 * 200 ms of another tooltip closing), 800 ms after keyboard focus, 400 ms into a touch
 * hold. A mouse tooltip is centred above the pointer, 20px clear of it; a keyboard one
 * above the owner, 12px clear. Pressing a key other than an arrow, Space, Home, End,
 * PageUp/PageDown, Insert, Delete, Backspace or Alt closes it.
 *
 * Unlike WinUI, an open tooltip stays open while the pointer moves onto it and does not
 * time out after five seconds (WCAG 1.4.13: content on hover is hoverable and persistent).
 *
 * @slot - The tooltip text, or any inline content.
 *
 * @csspart base - The tooltip surface.
 *
 * @fires open - The tooltip opened.
 * @fires close - The tooltip closed.
 */
export class WinTooltip extends WinElement {
  static override styles = [WinElement.styles, tooltipStyles];

  static override properties = {
    htmlFor: { type: String, attribute: 'for', reflect: true },
    open: { type: Boolean, reflect: true },
    placement: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** Id of the owner element, in the same document or shadow root. Without it the owner is the parent element. */
  declare htmlFor: string | null;
  /** Whether the tooltip is showing. Setting it shows the tooltip against the owner, as a keyboard tooltip. */
  declare open: boolean;
  /** Preferred side: `top` (WinUI's default), `bottom`, `left` or `right`. It flips when that side has no room. */
  declare placement: TooltipPlacement;
  /** Never open automatically. */
  declare disabled: boolean;

  #owner: HTMLElement | null = null;
  #openTimer: ReturnType<typeof setTimeout> | undefined;
  #closeTimer: ReturnType<typeof setTimeout> | undefined;
  #mode: InputMode = 'programmatic';
  #point: { x: number; y: number } | null = null;
  #shown = false;
  #fade: Animation | null = null;

  constructor() {
    super();
    this.htmlFor = null;
    this.open = false;
    this.placement = 'top';
    this.disabled = false;
    this.internals.role = 'tooltip';
  }

  /** The element the tooltip describes. */
  get owner(): HTMLElement | null {
    return this.#owner;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.id) this.id = `win-tooltip-${++idCounter}`;
    this.#attach();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#detach();
    this.#clearTimers();
    if (current === this) current = null;
    this.open = false;
    this.#hide(true);
  }

  override render() {
    return html`<div
      part="base"
      class="base"
      popover="manual"
      @pointerenter=${this.#onSurfaceEnter}
      @pointerleave=${this.#onSurfaceLeave}
    >
      <div part="text" class="text"><slot @slotchange=${this.#onSlotChange}></slot></div>
    </div>`;
  }

  #onSlotChange(): void {
    if (this.#shown) this.#position();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('htmlFor') && this.isConnected) {
      this.#detach();
      this.#attach();
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has('open')) {
      if (this.open) this.#show();
      else this.#hide();
    } else if (changed.has('placement') && this.#shown) {
      this.#position();
    }
  }

  /** Show the tooltip now, against the owner. */
  show(): void {
    this.#clearTimers();
    this.#mode = 'programmatic';
    this.open = true;
  }

  /** Hide the tooltip now. */
  hide(): void {
    this.#clearTimers();
    this.open = false;
  }

  // ---- owner wiring -------------------------------------------------------------------

  #resolveOwner(): HTMLElement | null {
    if (this.htmlFor) {
      const root = this.getRootNode() as Document | ShadowRoot;
      return (root.getElementById?.(this.htmlFor) as HTMLElement | null) ?? null;
    }
    const parent = this.parentElement;
    if (parent) return parent;
    const root = this.getRootNode();
    return root instanceof ShadowRoot ? (root.host as HTMLElement) : null;
  }

  #attach(): void {
    const owner = this.#resolveOwner();
    if (!owner) {
      // An owner rendered later in the same task (frameworks often do) is picked up once
      // the current render has finished.
      if (this.htmlFor) queueMicrotask(() => this.isConnected && !this.#owner && this.#attach());
      return;
    }
    this.#owner = owner;
    owner.addEventListener('pointerenter', this.#onOwnerEnter);
    owner.addEventListener('pointermove', this.#onOwnerMove);
    owner.addEventListener('pointerleave', this.#onOwnerLeave);
    owner.addEventListener('pointerdown', this.#onOwnerDown);
    owner.addEventListener('pointerup', this.#onOwnerUp);
    owner.addEventListener('pointercancel', this.#onOwnerUp);
    owner.addEventListener('focusin', this.#onOwnerFocusIn);
    owner.addEventListener('focusout', this.#onOwnerFocusOut);
    if (owner.getRootNode() === this.getRootNode()) {
      const ids = (owner.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      if (!ids.includes(this.id)) owner.setAttribute('aria-describedby', [...ids, this.id].join(' '));
    }
  }

  #detach(): void {
    const owner = this.#owner;
    if (!owner) return;
    owner.removeEventListener('pointerenter', this.#onOwnerEnter);
    owner.removeEventListener('pointermove', this.#onOwnerMove);
    owner.removeEventListener('pointerleave', this.#onOwnerLeave);
    owner.removeEventListener('pointerdown', this.#onOwnerDown);
    owner.removeEventListener('pointerup', this.#onOwnerUp);
    owner.removeEventListener('pointercancel', this.#onOwnerUp);
    owner.removeEventListener('focusin', this.#onOwnerFocusIn);
    owner.removeEventListener('focusout', this.#onOwnerFocusOut);
    const ids = (owner.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== this.id);
    if (ids.length) owner.setAttribute('aria-describedby', ids.join(' '));
    else owner.removeAttribute('aria-describedby');
    this.#owner = null;
  }

  // ---- automatic opening --------------------------------------------------------------

  #scheduleOpen(mode: InputMode): void {
    if (this.disabled) return;
    clearTimeout(this.#closeTimer);
    if (this.open) return;
    clearTimeout(this.#openTimer);
    const reshow = performance.now() - lastClosedAt < BETWEEN_SHOW_DELAY;
    const delay =
      mode === 'touch' ? (reshow ? 0 : HOVER_TIME) : mode === 'mouse' && reshow ? HOVER_TIME : 2 * HOVER_TIME;
    this.#openTimer = setTimeout(() => {
      this.#mode = mode;
      this.open = true;
    }, delay);
  }

  #scheduleClose(delay: number): void {
    clearTimeout(this.#openTimer);
    clearTimeout(this.#closeTimer);
    if (!this.open) return;
    this.#closeTimer = setTimeout(() => (this.open = false), delay);
  }

  #clearTimers(): void {
    clearTimeout(this.#openTimer);
    clearTimeout(this.#closeTimer);
  }

  #onOwnerEnter = (e: PointerEvent): void => {
    this.#point = { x: e.clientX, y: e.clientY };
    if (e.pointerType === 'touch') return;
    this.#scheduleOpen('mouse');
  };

  #onOwnerMove = (e: PointerEvent): void => {
    this.#point = { x: e.clientX, y: e.clientY };
  };

  /** A short grace period lets the pointer cross onto the tooltip (WinUI's safe zone). */
  #onOwnerLeave = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.#scheduleClose(100);
  };

  #onOwnerDown = (e: PointerEvent): void => {
    this.#point = { x: e.clientX, y: e.clientY };
    if (e.pointerType === 'touch') {
      this.#scheduleOpen('touch');
      return;
    }
    // Pressing the owner dismisses its tooltip.
    this.#clearTimers();
    this.open = false;
  };

  #onOwnerUp = (e: PointerEvent): void => {
    if (e.pointerType !== 'touch') return;
    this.#clearTimers();
    this.open = false;
  };

  #onOwnerFocusIn = (e: FocusEvent): void => {
    const target = e.composedPath()[0] as Element | undefined;
    // Only keyboard focus opens a tooltip (FocusState Keyboard), not a click.
    let keyboard = false;
    try {
      keyboard = !!target?.matches(':focus-visible') || !!this.#owner?.matches(':focus-visible');
    } catch {
      keyboard = false;
    }
    if (keyboard) this.#scheduleOpen('keyboard');
  };

  #onOwnerFocusOut = (e: FocusEvent): void => {
    const next = e.relatedTarget as Node | null;
    if (next && this.#owner?.contains(next)) return;
    this.#clearTimers();
    this.open = false;
  };

  #onSurfaceEnter = (): void => {
    clearTimeout(this.#closeTimer);
  };

  #onSurfaceLeave = (e: PointerEvent): void => {
    const next = e.relatedTarget as Node | null;
    if (next && this.#owner?.contains(next)) return;
    this.#scheduleClose(100);
  };

  #onDocumentKeyDown = (e: KeyboardEvent): void => {
    if (KEEP_OPEN_KEYS.has(e.key)) return;
    this.#clearTimers();
    this.open = false;
  };

  #onViewportChange = (): void => {
    this.#clearTimers();
    this.open = false;
  };

  // ---- showing ------------------------------------------------------------------------

  get #surface(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.base') ?? null;
  }

  #show(): void {
    const surface = this.#surface;
    if (!surface || this.#shown) return;
    if (current && current !== this) current.open = false;
    current = this;
    this.#shown = true;
    this.#fade?.cancel();
    if (supportsPopover) {
      if (!surface.matches(':popover-open')) surface.showPopover();
    } else {
      surface.classList.add('open');
    }
    this.#position();
    this.#fade = surface.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: this.#duration(),
      easing: 'linear',
    });
    document.addEventListener('keydown', this.#onDocumentKeyDown, true);
    document.addEventListener('scroll', this.#onViewportChange, true);
    window.addEventListener('resize', this.#onViewportChange);
    window.addEventListener('blur', this.#onViewportChange);
    this.dispatchEvent(new Event('open'));
  }

  #hide(immediate = false): void {
    if (!this.#shown) return;
    this.#shown = false;
    if (current === this) current = null;
    lastClosedAt = performance.now();
    document.removeEventListener('keydown', this.#onDocumentKeyDown, true);
    document.removeEventListener('scroll', this.#onViewportChange, true);
    window.removeEventListener('resize', this.#onViewportChange);
    window.removeEventListener('blur', this.#onViewportChange);
    const surface = this.#surface;
    const finish = () => {
      if (!surface || this.#shown) return;
      if (supportsPopover && surface.matches(':popover-open')) surface.hidePopover();
      surface.classList.remove('open');
    };
    this.#fade?.cancel();
    const duration = immediate ? 0 : this.#duration();
    if (surface && duration > 0) {
      this.#fade = surface.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'linear', fill: 'forwards' });
      this.#fade.finished.then(finish, () => {});
    } else {
      finish();
    }
    this.dispatchEvent(new Event('close'));
  }

  /** FadeIn/FadeOutThemeAnimation: 167 ms, from the motion token so reduced motion applies. */
  #duration(): number {
    const surface = this.#surface;
    if (!surface) return 0;
    const value = getComputedStyle(surface).getPropertyValue('--win-duration-fast').trim();
    const ms = value.endsWith('ms') ? parseFloat(value) : value.endsWith('s') ? parseFloat(value) * 1000 : NaN;
    return Number.isFinite(ms) ? ms : 167;
  }

  /**
   * ToolTip::PerformPlacement: dock to the pointer (mouse, touch) or the owner (keyboard,
   * programmatic), inflate that rect by the input's offset, then place the tooltip on
   * the preferred side, flipping when it does not fit and keeping it in the viewport.
   */
  #position(): void {
    const surface = this.#surface;
    const owner = this.#owner;
    if (!surface) return;
    surface.style.left = '0px';
    surface.style.top = '0px';
    // The text block is as wide as the text (the surface is max-content): round it up to
    // the device pixel like WinUI's TextBlock, which widens the surface to match.
    roundUpWidths([surface.querySelector<HTMLElement>('.text')]);
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const size = surface.getBoundingClientRect();
    const w = size.width;
    const h = size.height;

    let dock: { left: number; top: number; right: number; bottom: number };
    const pointerMode = this.#mode === 'mouse' || this.#mode === 'touch';
    if (pointerMode && this.#point) {
      const y = this.#point.y + (this.#mode === 'touch' ? TOUCH_HINT_OFFSET : 0);
      dock = { left: this.#point.x, right: this.#point.x, top: y, bottom: y };
    } else if (owner) {
      const r = owner.getBoundingClientRect();
      dock = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    } else {
      dock = { left: vw / 2, right: vw / 2, top: vh / 2, bottom: vh / 2 };
    }
    const offset = OFFSET[this.#mode];
    dock = { left: dock.left - offset, right: dock.right + offset, top: dock.top - offset, bottom: dock.bottom + offset };

    const rtl = owner ? getComputedStyle(owner).direction === 'rtl' : false;
    let side: TooltipPlacement = this.placement;
    if (rtl && side === 'left') side = 'right';
    else if (rtl && side === 'right') side = 'left';
    const fits = {
      top: dock.top - h >= 0,
      bottom: dock.bottom + h <= vh,
      left: dock.left - w >= 0,
      right: dock.right + w <= vw,
    };
    const opposite: Record<TooltipPlacement, TooltipPlacement> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
    if (!fits[side] && fits[opposite[side]]) side = opposite[side];

    const cx = (dock.left + dock.right) / 2;
    const cy = (dock.top + dock.bottom) / 2;
    let x: number;
    let y: number;
    if (side === 'top' || side === 'bottom') {
      x = cx - w / 2;
      y = side === 'top' ? dock.top - h : dock.bottom;
    } else {
      x = side === 'left' ? dock.left - w : dock.right;
      y = cy - h / 2;
    }
    x = Math.max(0, Math.min(x, vw - w));
    y = Math.max(0, Math.min(y, vh - h));
    surface.style.left = `${x}px`;
    surface.style.top = `${y}px`;
    surface.dataset.placement = side;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-tooltip': WinTooltip;
  }
}
