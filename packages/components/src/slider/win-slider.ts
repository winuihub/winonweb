import { html, nothing, type PropertyValues } from 'lit';
import { WinElement, WinFormElement } from '../base/win-element.js';
import { sliderStyles } from './slider.styles.js';

export type SliderOrientation = 'horizontal' | 'vertical';
export type SliderTickPlacement = 'none' | 'inline' | 'outside' | 'top-left' | 'bottom-right';

/** Half of WinUI's 18px thumb layout box: the thumb's center never comes closer to an end. */
const THUMB_HALF = 9;
/** More ticks than this would be a gray bar; WinUI's TickBar has the same practical limit. */
const MAX_TICKS = 200;

/**
 * A WinUI Slider.
 *
 * @summary Picks a number from a range by dragging a thumb along a track, or with the keyboard. Exposed as a slider.
 *
 * @slot header - Rich header content; overrides the `header` attribute.
 *
 * @csspart header - The header above the slider.
 * @csspart base - The 32px slider row (WinUI's SliderContainer); the focus visual surrounds it.
 * @csspart track - The full-length track.
 * @csspart fill - The value part of the track.
 * @csspart thumb - The 22px thumb.
 * @csspart thumb-dot - The accent dot inside the thumb.
 *
 * @cssstate pressed - The thumb is being dragged.
 *
 * @fires input - The value changed while dragging or by a key.
 * @fires change - The value was committed: on release after a drag, or per key press.
 */
export class WinSlider extends WinFormElement {
  static override styles = [WinElement.styles, sliderStyles];

  static override properties = {
    value: { type: Number },
    min: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    step: { type: Number, reflect: true },
    largeChange: { type: Number, reflect: true, attribute: 'large-change' },
    orientation: { type: String, reflect: true },
    header: { type: String, reflect: true },
    tickFrequency: { type: Number, reflect: true, attribute: 'tick-frequency' },
    tickPlacement: { type: String, reflect: true, attribute: 'tick-placement' },
    valueText: { type: String, attribute: 'value-text' },
    _hasHeaderSlot: { state: true, attribute: false },
  };

  /** The current value (WinUI Value). The `value` attribute is also the form reset value. */
  declare value: number;
  /** Lowest value (WinUI Minimum). */
  declare min: number;
  /** Highest value (WinUI Maximum). */
  declare max: number;
  /** Values snap to min + n * step; arrow keys move by one step (WinUI StepFrequency / SmallChange). */
  declare step: number;
  /** Page Up / Page Down move by this much (WinUI LargeChange). */
  declare largeChange: number;
  declare orientation: SliderOrientation;
  /** Text above the slider (WinUI Header); also its accessible name. */
  declare header: string | undefined;
  /** Distance between ticks; 0 shows none (WinUI TickFrequency). */
  declare tickFrequency: number;
  /** Where ticks are drawn when `tick-frequency` is set (WinUI TickPlacement). Default `inline`. */
  declare tickPlacement: SliderTickPlacement;
  /** Announced instead of the number (aria-valuetext), e.g. "40%". */
  declare valueText: string | undefined;
  declare private _hasHeaderSlot: boolean;

  #dragging = false;
  #valueAtPress = 0;

  /** The value a form reset returns to: the `value` attribute, else the minimum. */
  get defaultValue(): number {
    const attr = this.getAttribute('value');
    return attr === null ? this.min : Number(attr);
  }

  constructor() {
    super();
    this.value = 0;
    this.min = 0;
    this.max = 100;
    this.step = 1;
    this.largeChange = 10;
    this.orientation = 'horizontal';
    this.tickFrequency = 0;
    this.tickPlacement = 'inline';
    this._hasHeaderSlot = false;
    this.internals.role = 'slider';
    this.addEventListener('keydown', this.#onKeyDown);
  }

  /** Where the value sits between min and max, 0 to 1. */
  get fraction(): number {
    const span = this.max - this.min;
    return span > 0 ? (this.value - this.min) / span : 0;
  }

  /** Increase by `n` steps (1 by default), as the Up or Right arrow does. */
  stepUp(n = 1): void {
    this.value = this.#snap(this.value + n * this.#step());
  }

  /** Decrease by `n` steps (1 by default), as the Down or Left arrow does. */
  stepDown(n = 1): void {
    this.value = this.#snap(this.value - n * this.#step());
  }

  override render() {
    const showHeader = this._hasHeaderSlot || !!this.header;
    return html`<div class="root">
      <div part="header" class="header" ?hidden=${!showHeader}>
        <slot name="header" @slotchange=${this.#onHeaderSlotChange}>${this.header ?? ''}</slot>
      </div>
      <div
        part="base"
        class="container"
        style="--_f: ${this.fraction}"
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @pointerup=${this.#onPointerUp}
        @pointercancel=${this.#onPointerUp}
        @lostpointercapture=${this.#onPointerUp}
      >
        <span class="focus-ring"></span>
        <div part="track" class="track"></div>
        ${this.#renderTicks()}
        <div part="fill" class="fill"></div>
        <div part="thumb" class="thumb"><span part="thumb-dot" class="thumb-dot"></span></div>
      </div>
    </div>`;
  }

  #renderTicks() {
    const freq = this.tickFrequency;
    const span = this.max - this.min;
    if (!(freq > 0) || !(span > 0) || this.tickPlacement === 'none') return nothing;
    const positions: number[] = [];
    for (let v = this.min; v < this.max - freq * 1e-9 && positions.length < MAX_TICKS; v += freq) {
      positions.push((v - this.min) / span);
    }
    positions.push(1);
    const rows =
      this.tickPlacement === 'outside' ? ['before', 'after']
      : this.tickPlacement === 'top-left' ? ['before']
      : this.tickPlacement === 'bottom-right' ? ['after']
      : ['inline'];
    return rows.flatMap((row) => positions.map((t) => html`<span class="tick ${row}" style="--_t: ${t}"></span>`));
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('value') || changed.has('min') || changed.has('max') || changed.has('step')) {
      const snapped = this.#snap(this.value);
      if (snapped !== this.value) this.value = snapped;
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const i = this.internals;
    i.ariaValueNow = String(this.value);
    i.ariaValueMin = String(this.min);
    i.ariaValueMax = String(this.max);
    i.ariaValueText = this.valueText ?? null;
    i.ariaOrientation = this.orientation === 'vertical' ? 'vertical' : 'horizontal';
    if (changed.has('header')) i.ariaLabel = this.header || null;
    this.internals.setFormValue(String(this.value));
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = Number(state);
  }

  #step(): number {
    return this.step > 0 ? this.step : 1;
  }

  /** Clamp to [min, max] and snap to min + n * step, without float noise. */
  #snap(v: number): number {
    const { min, max } = this;
    if (!Number.isFinite(v)) v = min;
    const step = this.#step();
    const decimals = Math.max(decimalsOf(step), decimalsOf(min));
    let snapped = min + Math.round((v - min) / step) * step;
    snapped = Math.min(Math.max(snapped, min), Math.max(min, max));
    return Number(snapped.toFixed(Math.min(decimals, 15)));
  }

  #commit(next: number, fireChange: boolean): void {
    const v = this.#snap(next);
    if (v === this.value) return;
    this.value = v;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    if (fireChange) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /*
   * WinUI: Left/Down decrease and Right/Up increase by SmallChange, Page Down/Up by
   * LargeChange, Home/End jump to the ends. Right-to-left flips Left and Right.
   */
  #onKeyDown = (e: KeyboardEvent): void => {
    if (this.isDisabled || e.altKey || e.ctrlKey || e.metaKey) return;
    const rtl = getComputedStyle(this).direction === 'rtl' && this.orientation !== 'vertical';
    const small = this.#step();
    const large = this.largeChange > 0 ? this.largeChange : small;
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowRight':
        next = this.value + (rtl ? -small : small);
        break;
      case 'ArrowLeft':
        next = this.value + (rtl ? small : -small);
        break;
      case 'ArrowUp':
        next = this.value + small;
        break;
      case 'ArrowDown':
        next = this.value - small;
        break;
      case 'PageUp':
        next = this.value + large;
        break;
      case 'PageDown':
        next = this.value - large;
        break;
      case 'Home':
        next = this.min;
        break;
      case 'End':
        next = this.max;
        break;
    }
    if (next === null) return;
    e.preventDefault();
    this.#commit(next, true);
  };

  /** The value under a pointer: the thumb's center tracks the pointer. */
  #valueAt(e: PointerEvent): number {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    let t: number;
    if (this.orientation === 'vertical') {
      t = (box.bottom - THUMB_HALF - e.clientY) / (box.height - 2 * THUMB_HALF);
    } else {
      t = (e.clientX - box.left - THUMB_HALF) / (box.width - 2 * THUMB_HALF);
      if (getComputedStyle(this).direction === 'rtl') t = 1 - t;
    }
    t = Math.min(Math.max(t, 0), 1);
    return this.min + t * (this.max - this.min);
  }

  // Pressing anywhere on the row moves the thumb there and starts a drag, as in WinUI.
  #onPointerDown = (e: PointerEvent): void => {
    if (this.isDisabled || e.button !== 0) return;
    e.preventDefault();
    this.focus({ preventScroll: true });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.#dragging = true;
    this.#valueAtPress = this.value;
    this.setState('pressed', true);
    this.#commit(this.#valueAt(e), false);
  };

  #onPointerMove = (e: PointerEvent): void => {
    if (!this.#dragging) return;
    this.#commit(this.#valueAt(e), false);
  };

  #onPointerUp = (): void => {
    if (!this.#dragging) return;
    this.#dragging = false;
    this.setState('pressed', false);
    if (this.value !== this.#valueAtPress) this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  #onHeaderSlotChange(e: Event): void {
    this._hasHeaderSlot = (e.target as HTMLSlotElement).assignedNodes().length > 0;
  }
}

function decimalsOf(n: number): number {
  const s = String(n);
  if (s.includes('e-')) return Number(s.split('e-')[1]);
  const dot = s.indexOf('.');
  return dot < 0 ? 0 : s.length - dot - 1;
}

declare global {
  interface HTMLElementTagNameMap {
    'win-slider': WinSlider;
  }
}
