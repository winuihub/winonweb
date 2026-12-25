import type { PropertyValues } from 'lit';
import { accessibleText } from './accessible-text.js';
import { outerBox, snapToDevicePixel } from './layout-round.js';
import { movedSince, movedSinceAt } from './moved.js';
import { WinElement } from './win-element.js';

/**
 * Where a flyout opens relative to its anchor (WinUI FlyoutPlacementMode).
 *
 * `top`, `bottom`, `left`, `right` centre it on that side (Top, Bottom, Left, Right).
 * `-start` / `-end` align an edge instead: `bottom-start` is BottomEdgeAlignedLeft in a
 * left-to-right page, `right-start` is RightEdgeAlignedTop.
 */
export type FlyoutPlacement =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end'
  | 'left-start'
  | 'left-end'
  | 'right-start'
  | 'right-end';

/** The side of its anchor a flyout ended up on, after any flip. */
export type FlyoutSide = 'top' | 'bottom' | 'left' | 'right';

export interface FlyoutShowOptions {
  /** Open at this viewport point instead of beside the anchor (WinUI ShowAt with a Position). */
  x?: number;
  y?: number;
  /** Overrides the `placement` attribute for this opening. */
  placement?: FlyoutPlacement;
  /** The space between the anchor and the flyout, 4 by default. */
  gap?: number;
}

export type InputKind = 'mouse' | 'pen' | 'touch' | 'keyboard' | 'none';

/** Space between the anchor and the flyout (Gallery: Flyout Top, MenuFlyout Top and BottomEdgeAlignedLeft, 4 DIP). */
export const ANCHOR_GAP = 4;

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

/** The last input device anywhere on the page. */
let lastInput: InputKind = 'none';
let tracking = false;
function trackInput(): void {
  if (tracking || typeof window === 'undefined') return;
  tracking = true;
  window.addEventListener(
    'pointerdown',
    (e) => {
      lastInput = e.pointerType === 'touch' || e.pointerType === 'pen' ? e.pointerType : 'mouse';
    },
    true,
  );
  window.addEventListener(
    'keydown',
    () => {
      lastInput = 'keyboard';
    },
    true,
  );
}

/** The innermost focused element, then each element and shadow host around it. */
export function focusPath(): Node[] {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active ? composedPathOf(active) : [];
}

/** A node, then all it is shown in: its slot, its parent, and the host of its shadow tree. */
function composedPathOf(node: Node): Node[] {
  const path: Node[] = [];
  for (let n: Node | null = node; n; ) {
    path.push(n);
    n = (n instanceof Element ? n.assignedSlot : null) ?? (n instanceof ShadowRoot ? n.host : n.parentNode);
  }
  return path;
}

/**
 * WinUI FlyoutBase: a light-dismiss surface in the top layer, placed against an anchor.
 *
 * Opens from the element named by `anchor` (a click, or the context menu with
 * `trigger="contextmenu"`), or from script with `showAt()`. Closes on a press outside,
 * Escape, scrolling, a resize or the window losing focus, and returns focus to where it
 * was. Subclasses render an element with class `popup` and fill in the hooks.
 *
 * @fires open - The flyout opened (WinUI Opened).
 * @fires close - The flyout closed (WinUI Closed).
 */
export abstract class WinFlyoutBase extends WinElement {
  static override properties = {
    open: { type: Boolean, reflect: true },
    anchor: { type: String, reflect: true },
    placement: { type: String, reflect: true },
    trigger: { type: String, reflect: true },
    label: { type: String, reflect: true },
  };

  /** Whether the flyout is showing. Setting it opens beside the `anchor` element. */
  declare open: boolean;
  /** The id of the element that opens the flyout and that it is placed against. */
  declare anchor: string | undefined;
  /** Where it opens beside its anchor (WinUI Placement). Unset means `top`, WinUI's default; a drop-down button opens it `bottom-start`. */
  declare placement: FlyoutPlacement | undefined;
  /** What opens it from the anchor: `click` (a button's Flyout) or `contextmenu` (ContextFlyout). */
  declare trigger: 'click' | 'contextmenu';
  /** Accessible name of the surface. Without one it is called what its anchor is called. */
  declare label: string | undefined;

  /** What it is to assistive technology: the opener's `aria-haspopup` value. */
  abstract readonly popupKind: 'menu' | 'dialog';

  #target: Element | null = null;
  #point: { x: number; y: number } | null = null;
  #placementOverride: FlyoutPlacement | null = null;
  #gap = ANCHOR_GAP;
  #restoreFocus: HTMLElement | null = null;
  #shown = false;
  /** Whether what it was placed against has moved since. */
  #moved: () => boolean = () => true;
  /**
   * The anchor a light-dismiss pointerdown landed on, until that press's click has been
   * dispatched: that click must not reopen the flyout, and no later one is affected.
   */
  #dismissedBy: Element | null = null;
  #root: Document | ShadowRoot | null = null;

  constructor() {
    super();
    this.open = false;
    // `placement` stays unset (Top) so that an owner such as a drop-down button can tell
    // a page's own placement from the default.
    this.trigger = 'click';
    this.addEventListener('keydown', (e) => {
      if (this.open) this.onKeyDown(e);
    });
    this.addEventListener('focusout', this.#onFocusOut);
  }

  /**
   * Open beside `anchor` (default: the `anchor` attribute's element), or at a point with
   * `{ x, y }`.
   */
  showAt(anchor?: Element | null, options: FlyoutShowOptions = {}): void {
    const target = anchor ?? this.#anchorElement();
    // The pointerdown that light-dismissed the flyout was on this anchor: WinUI's dismiss
    // layer takes that click, so the anchor's click handler must not reopen it.
    const swallow = target !== null && target === this.#dismissedBy;
    this.#dismissedBy = null;
    if (swallow) return;
    this.#target = target;
    this.#point = options.x !== undefined && options.y !== undefined ? { x: options.x, y: options.y } : null;
    this.#placementOverride = options.placement ?? null;
    this.#gap = options.gap ?? ANCHOR_GAP;
    if (this.open && this.#shown) this.reposition();
    this.open = true;
  }

  /** Open beside the `anchor` element. */
  show(): void {
    this.showAt();
  }

  /** Close it. */
  hide(): void {
    this.open = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    trackInput();
    this.#root = this.getRootNode() as Document | ShadowRoot;
    this.#root.addEventListener('click', this.#onRootClick as EventListener);
    this.#root.addEventListener('contextmenu', this.#onRootContextMenu as EventListener);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#root?.removeEventListener('click', this.#onRootClick as EventListener);
    this.#root?.removeEventListener('contextmenu', this.#onRootContextMenu as EventListener);
    this.#root = null;
    if (this.open) {
      this.open = false;
      this.#hide();
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('open') && (changed.get('open') !== undefined || this.open)) {
      if (this.open) this.#show();
      else this.#hide();
    }
    const anchor = this.#anchorElement();
    if (anchor && this.trigger !== 'contextmenu') {
      anchor.setAttribute('aria-haspopup', this.popupKind);
      anchor.setAttribute('aria-expanded', this.open ? 'true' : 'false');
    }
  }

  // --- Hooks ------------------------------------------------------------------

  /** Shown in the top layer, before it is placed: lay the content out for this input. */
  protected willShow(_input: InputKind): void {}

  /** Placed: move focus in. */
  protected abstract didShow(input: InputKind): void;

  /** About to close (focus is still inside). */
  protected willHide(): void {}

  /** A key while open, on the flyout or anything in it. */
  protected abstract onKeyDown(e: KeyboardEvent): void;

  // --- For subclasses ----------------------------------------------------------

  /** The surface (the rendered `.popup`). */
  protected get popup(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null;
  }

  /** The name for the surface: `label`, or the name of the button that opened it. */
  protected get surfaceLabel(): string | undefined {
    if (this.label) return this.label;
    // What a context menu or a point belongs to can be a whole page.
    if (!this.open || this.#point || this.trigger === 'contextmenu') return undefined;
    const target = this.#target ?? this.#anchorElement();
    return (target && accessibleText(target)) || undefined;
  }

  /** Place against the anchor (or the point), flipping to the other side where only that fits. */
  protected reposition(): void {
    const popup = this.popup;
    if (!popup) return;
    popup.style.left = '0px';
    popup.style.top = '0px';
    // Not offsetWidth: rounded to whole pixels, it puts a centered flyout half a pixel off.
    const { width: w, height: h } = outerBox(popup);
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    let left: number;
    let top: number;
    let side: FlyoutSide;
    if (this.#point || !this.#target) {
      // At a point: down and to the right, flipping where it does not fit.
      const { x, y } = this.#point ?? { x: 0, y: 0 };
      const rtl = getComputedStyle(this.#target ?? document.documentElement).direction === 'rtl';
      left = rtl ? x - w : x;
      if (left + w > vw) left = x - w;
      if (left < 0) left = x;
      top = y + h > vh && y - h >= 0 ? y - h : y;
      side = top < y ? 'top' : 'bottom';
    } else {
      ({ left, top, side } = place(
        this.#target.getBoundingClientRect(),
        w,
        h,
        this.#placementOverride ?? this.placement ?? 'top',
        getComputedStyle(this.#target).direction === 'rtl',
        vw,
        vh,
        this.#gap,
      ));
    }
    left = Math.max(0, Math.min(left, vw - w));
    top = Math.max(0, Math.min(top, vh - h));
    popup.style.left = `${snapToDevicePixel(left)}px`;
    popup.style.top = `${snapToDevicePixel(top)}px`;
    popup.classList.toggle('up', side === 'top');
    popup.dataset.side = side;
    this.#moved = this.#point ? movedSinceAt(this.#point.x, this.#point.y, popup) : movedSince(this.#target);
  }

  // --- Lifecycle ---------------------------------------------------------------

  #anchorElement(): HTMLElement | null {
    if (!this.anchor || !this.isConnected) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    return root.getElementById?.(this.anchor) ?? null;
  }

  #show(): void {
    const popup = this.popup;
    if (!popup || this.#shown) return;
    this.#shown = true;
    this.#target ??= this.#anchorElement();
    // The innermost: a host that hands its focus on ignores `focus()` while a flyout inside it has the focus.
    const active = focusPath()[0];
    this.#restoreFocus = active instanceof HTMLElement ? active : null;
    const input = lastInput;
    if (supportsPopover && !popup.matches(':popover-open')) popup.showPopover();
    // Measure at the origin: a fixed box left at its static position shrinks to the room
    // right of it, wrapping text that fits once placed.
    popup.style.left = '0px';
    popup.style.top = '0px';
    this.willShow(input);
    this.reposition();
    document.addEventListener('pointerdown', this.#onOutsidePointerDown, true);
    document.addEventListener('scroll', this.#onScroll, true);
    window.addEventListener('resize', this.#onViewportChange);
    window.addEventListener('blur', this.#onViewportChange);
    this.didShow(input);
    this.dispatchEvent(new Event('open'));
  }

  #hide(): void {
    if (!this.#shown) return;
    this.#shown = false;
    this.willHide();
    document.removeEventListener('pointerdown', this.#onOutsidePointerDown, true);
    document.removeEventListener('scroll', this.#onScroll, true);
    window.removeEventListener('resize', this.#onViewportChange);
    window.removeEventListener('blur', this.#onViewportChange);
    // Not `:focus-within`: the surface is display: none by now, and matching a selector
    // makes the browser notice and drop the focus.
    const focusInside = focusPath().includes(this);
    const popup = this.popup;
    if (popup && supportsPopover && popup.matches(':popover-open')) popup.hidePopover();
    if (focusInside && this.#restoreFocus?.isConnected) this.#restoreFocus.focus({ preventScroll: true });
    this.#restoreFocus = null;
    this.#target = null;
    this.#point = null;
    this.#placementOverride = null;
    this.#gap = ANCHOR_GAP;
    this.dispatchEvent(new Event('close'));
  }

  // --- Events -----------------------------------------------------------------

  #onRootClick = (e: MouseEvent): void => {
    if (this.trigger === 'contextmenu') return;
    const anchor = this.#anchorFromEvent(e);
    if (!anchor) return;
    if (this.open) this.hide();
    else this.showAt(anchor);
  };

  #onRootContextMenu = (e: MouseEvent): void => {
    if (this.trigger !== 'contextmenu') return;
    const anchor = this.#anchorFromEvent(e);
    if (!anchor) return;
    e.preventDefault();
    if (lastInput === 'keyboard') this.showAt(anchor, { placement: 'bottom-start' });
    else this.showAt(anchor, { x: e.clientX, y: e.clientY });
  };

  #anchorFromEvent(e: Event): HTMLElement | null {
    const anchor = this.#anchorElement();
    return anchor && e.composedPath().includes(anchor) ? anchor : null;
  }

  #onOutsidePointerDown = (e: PointerEvent): void => {
    const path = e.composedPath();
    if (path.includes(this)) return;
    const target = this.#target;
    if (target && path.includes(target)) {
      this.#dismissedBy = target;
      // The press's click follows its pointerup in the same task; a task later it has
      // gone by, reopening or not (an owner such as a split button may swallow it).
      const end = (): void => {
        window.removeEventListener('pointerup', end, true);
        window.removeEventListener('pointercancel', end, true);
        setTimeout(() => {
          if (this.#dismissedBy === target) this.#dismissedBy = null;
        });
      };
      window.addEventListener('pointerup', end, true);
      window.addEventListener('pointercancel', end, true);
    }
    this.hide();
  };

  // Scrolling the page would leave the flyout behind: close it, as WinUI does when its window moves.
  #onScroll = (e: Event): void => {
    if (!e.composedPath().includes(this) && this.#moved()) this.hide();
  };

  #onViewportChange = (): void => {
    this.hide();
  };

  #onFocusOut = (e: FocusEvent): void => {
    if (!this.open) return;
    const next = e.relatedTarget as Node | null;
    // Also through slots: the items of a menu bar's menu are not in the menu but in the item around it.
    if (!next || composedPathOf(next).includes(this)) return;
    this.#restoreFocus = null;
    this.hide();
  };
}

/** Position against an anchor rect, flipping to the opposite side when only that fits. */
export function place(
  r: DOMRect,
  w: number,
  h: number,
  placement: FlyoutPlacement,
  rtl: boolean,
  vw: number,
  vh: number,
  gap = ANCHOR_GAP,
): { left: number; top: number; side: FlyoutSide } {
  const [first, align] = placement.split('-') as ['top' | 'bottom' | 'left' | 'right', 'start' | 'end' | undefined];
  const fits = {
    top: r.top - gap - h >= 0,
    bottom: r.bottom + gap + h <= vh,
    left: r.left - gap - w >= 0,
    right: r.right + gap + w <= vw,
  };
  const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
  const side = !fits[first] && fits[opposite[first]] ? opposite[first] : first;
  let left: number;
  let top: number;
  if (side === 'top' || side === 'bottom') {
    top = side === 'top' ? r.top - gap - h : r.bottom + gap;
    if (!align) left = r.left + r.width / 2 - w / 2;
    else left = (align === 'start') !== rtl ? r.left : r.right - w;
  } else {
    left = side === 'left' ? r.left - gap - w : r.right + gap;
    top = !align ? r.top + r.height / 2 - h / 2 : align === 'start' ? r.top : r.bottom - h;
  }
  return { left, top, side };
}
