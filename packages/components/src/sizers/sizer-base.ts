import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { inverted } from '../base/inverted.js';
import { WinElement } from '../base/win-element.js';
import { sizerStyles } from './sizer.styles.js';

/** How a sizer stands: a `vertical` one is dragged to the side, and a `horizontal` one up and down. */
export type SizerOrientation = 'vertical' | 'horizontal';

/** The room a drag has, in pixels from where it started: `least` is 0 or less, and `most` 0 or more. */
export interface SizerRoom {
  least: number;
  most: number;
}

/** What a screen reader is told about the size. */
export interface SizerValue {
  now: number;
  min: number;
  max: number;
}

/**
 * The Toolkit's SizerBase: a bar that is dragged, or moved with the arrow keys. What it resizes is up to
 * the control that extends it.
 */
export abstract class SizerBase extends WinElement {
  static override styles = [WinElement.styles, sizerStyles];

  static override properties: PropertyDeclarations = {
    disabled: { type: Boolean, reflect: true },
    dragIncrement: { type: Number, attribute: 'drag-increment', reflect: true },
    keyboardIncrement: { type: Number, attribute: 'keyboard-increment', reflect: true },
    thumbVisible: { attribute: 'no-thumb', converter: inverted, reflect: true },
    label: { type: String },
  };

  /** Disables the control. */
  declare disabled: boolean;
  /** The steps of a drag, in pixels, such as 16 to snap to 16, 32 and so on (WinUI's DragIncrement). */
  declare dragIncrement: number;
  /** How far an arrow key moves it, in pixels (WinUI's KeyboardIncrement). */
  declare keyboardIncrement: number;
  /** Whether the grip in the middle shows (WinUI's IsThumbVisible). `no-thumb` hides it. */
  declare thumbVisible: boolean;
  /** Its name for screen readers, for other languages. An `aria-label` goes first. */
  declare label: string;

  #pointer: number | null = null;
  #from = 0;
  #moved = 0;
  #room: SizerRoom = { least: 0, most: 0 };

  constructor() {
    super();
    this.disabled = false;
    this.dragIncrement = 1;
    this.keyboardIncrement = 8;
    this.thumbVisible = true;
    this.label = 'Resize';
    this.internals.role = 'separator';
    this.addEventListener('pointerdown', this.#onPointerDown);
    this.addEventListener('pointermove', this.#onPointerMove);
    this.addEventListener('pointerup', this.#onPointerEnd);
    this.addEventListener('lostpointercapture', this.#onPointerEnd);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('focus', this.showValue);
  }

  /** A new size is at hand: look at what is resized. Returns how far it can go, or null when there is nothing to resize. */
  protected abstract start(): SizerRoom | null;
  /** Resize, by so much since `start()`. To the right in a page that reads to the left, it is less than 0. */
  protected abstract resize(change: number): void;
  /** The size now, for screen readers. */
  protected abstract measure(): SizerValue | null;
  /** Whether it is dragged up and down. */
  protected abstract get isHorizontal(): boolean;

  override render() {
    return html`<div part="thumb" class="thumb"></div>
      <span class="focus-ring"></span>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.showOrientation();
    this.tabIndex = this.disabled ? -1 : 0;
    this.internals.ariaDisabled = this.disabled ? 'true' : null;
    this.internals.ariaLabel = this.label || null;
    this.showValue();
  }

  protected showOrientation(): void {
    this.setState('horizontal', this.isHorizontal);
    this.internals.ariaOrientation = this.isHorizontal ? 'horizontal' : 'vertical';
  }

  /** Tell screen readers the size. The page may have changed it, so this runs again when the control gets the focus. */
  protected readonly showValue = (): void => {
    const value = this.measure();
    const text = (n: number | undefined) => (n === undefined || !Number.isFinite(n) ? null : String(Math.round(n)));
    this.internals.ariaValueNow = text(value?.now);
    this.internals.ariaValueMin = text(value?.min);
    this.internals.ariaValueMax = text(value?.max);
  };

  // --- Input -------------------------------------------------------------------------------

  #start(): boolean {
    this.#moved = 0;
    const room = this.start();
    this.showOrientation();
    this.#room = room ?? { least: 0, most: 0 };
    return !!room;
  }

  /** Returns whether it moved. */
  #move(change: number): boolean {
    const { least, most } = this.#room;
    const to = Math.min(most, Math.max(least, change));
    if (to === this.#moved) return false;
    this.#moved = to;
    this.resize(to);
    this.showValue();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    return true;
  }

  #emitChange(): void {
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  get #towardsEnd(): 1 | -1 {
    return !this.isHorizontal && getComputedStyle(this).direction === 'rtl' ? -1 : 1;
  }

  #at(e: PointerEvent): number {
    return this.isHorizontal ? e.clientY : e.clientX;
  }

  #onPointerDown(e: PointerEvent): void {
    if (this.disabled || e.button !== 0 || this.#pointer !== null) return;
    if (!this.#start()) return;
    this.#pointer = e.pointerId;
    this.#from = this.#at(e);
    try {
      this.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is gone already.
    }
  }

  #onPointerMove(e: PointerEvent): void {
    if (e.pointerId !== this.#pointer) return;
    const by = (this.#at(e) - this.#from) * this.#towardsEnd;
    if (by) this.setState('dragging', true);
    const step = this.dragIncrement > 0 ? this.dragIncrement : 1;
    this.#move(Math.trunc(by / step) * step);
  }

  #onPointerEnd(e: PointerEvent): void {
    if (e.pointerId !== this.#pointer) return;
    this.#pointer = null;
    this.setState('dragging', false);
    if (this.#moved) this.#emitChange();
  }

  #onKeyDown(e: KeyboardEvent): void {
    if (this.disabled || this.#pointer !== null || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    if (!e.key.startsWith('Arrow') || !this.#start()) return;
    const keys: Record<string, number> = this.isHorizontal
      ? { ArrowUp: -1, ArrowDown: 1 }
      : { ArrowLeft: -this.#towardsEnd, ArrowRight: this.#towardsEnd };
    const step = keys[e.key];
    if (!step) return;
    e.preventDefault();
    if (this.#move(step * this.keyboardIncrement)) this.#emitChange();
  }
}
