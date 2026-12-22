import { html, nothing, svg, type PropertyDeclarations, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { progressRingStyles } from './progress-ring.styles.js';

/** The determinate visual: radius 14.16 and stroke 2.655 in a 32x32 box. */
const DET_RADIUS = 14.16;
const DET_STROKE = 2.655;
const DET_CIRCUMFERENCE = 2 * Math.PI * DET_RADIUS;

/**
 * ProgressRingDeterminate.cpp's TrimEnd keyframes, progress -> trim, linear between.
 * Below the first, the arc group's Scale is 0: nothing is drawn.
 */
const TRIM_KEYS: ReadonlyArray<readonly [number, number]> = [
  [0.0083, 0.0001],
  [0.25, 0.25],
  [0.5, 0.5],
  [0.75, 0.75],
  [0.9833, 0.9667],
  [0.9917, 1],
];

/** The arc's TrimEnd at a progress, or null when nothing is drawn. */
export function progressRingTrim(progress: number): number | null {
  if (!(progress >= TRIM_KEYS[0][0])) return null;
  for (let i = 1; i < TRIM_KEYS.length; i++) {
    const [p1, t1] = TRIM_KEYS[i];
    if (progress <= p1) {
      const [p0, t0] = TRIM_KEYS[i - 1];
      return t0 + ((progress - p0) / (p1 - p0)) * (t1 - t0);
    }
  }
  return 1;
}

/** WinUI plays the whole determinate visual in 2 s, so an increase takes 2 s per turn. */
const MS_PER_TURN = 2000;

const numberOrNaN = {
  fromAttribute: (v: string | null) => (v === null || v.trim() === '' ? NaN : Number(v)),
  toAttribute: (v: number) => (Number.isNaN(v) ? null : String(v)),
};

/**
 * A WinUI ProgressRing.
 *
 * @summary A ring that spins while work runs (indeterminate) or fills clockwise from 12 o'clock to show progress (determinate). Exposed as a progressbar.
 *
 * With no `value` it is indeterminate, as WinUI's default (IsIndeterminate true) and as
 * a `<progress>` without a value. Setting `value` makes it determinate; `indeterminate`
 * forces the spin back. Size it with `width`/`height` (default 32, minimum 16); the arc
 * color is `color` (WinUI Foreground), the track `::part(track) { stroke }` (Background).
 *
 * @csspart base - The SVG.
 * @csspart track - The full ring under the arc, transparent by default.
 * @csspart arc - The ring's arc.
 */
export class WinProgressRing extends WinElement {
  static override styles = [WinElement.styles, progressRingStyles];

  static override properties: PropertyDeclarations = {
    value: { type: Number, converter: numberOrNaN, reflect: true },
    min: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    indeterminate: { type: Boolean, reflect: true },
    active: {
      type: Boolean,
      reflect: true,
      attribute: 'inactive',
      converter: { fromAttribute: (v: string | null) => v === null, toAttribute: (v: boolean) => (v ? null : '') },
    },
    label: { type: String, reflect: true },
    _shown: { state: true, attribute: false },
  };

  /** Progress between `min` and `max` (WinUI Value); NaN (no value) spins. */
  declare value: number;
  /** WinUI Minimum, default 0. */
  declare min: number;
  /** WinUI Maximum, default 100. */
  declare max: number;
  /** Spin even when a value is set (WinUI IsIndeterminate). */
  declare indeterminate: boolean;
  /** WinUI IsActive: false hides the ring (keeping its size) and stops it. Attribute: `inactive`. */
  declare active: boolean;
  /** Accessible name. */
  declare label: string | undefined;
  /** The progress drawn right now, which trails `fraction` while an increase plays. */
  declare private _shown: number;

  #frame = 0;
  #from = 0;
  #to = 0;
  #start = 0;

  constructor() {
    super();
    this.value = NaN;
    this.min = 0;
    this.max = 100;
    this.indeterminate = false;
    this.active = true;
    this._shown = 0;
    this.internals.role = 'progressbar';
  }

  /** Whether the ring spins: `indeterminate`, or no value. */
  get isIndeterminate(): boolean {
    return this.indeterminate || Number.isNaN(this.value);
  }

  /** The value's share of the range, 0 to 1. */
  get fraction(): number {
    const span = this.max - this.min;
    if (!(span > 0) || Number.isNaN(this.value)) return 0;
    return Math.min(Math.max((this.value - this.min) / span, 0), 1);
  }

  override render() {
    if (this.isIndeterminate) {
      return html`<svg part="base" class="base indeterminate" viewBox="0 0 80 80" preserveAspectRatio="none" aria-hidden="true">
        <circle part="track" class="track" cx="40" cy="40" r="35" stroke-width="7.5"></circle>
        <circle part="arc" class="arc" cx="40" cy="40" r="35" stroke-width="7.5"></circle>
      </svg>`;
    }
    const trim = progressRingTrim(this._shown);
    return html`<svg part="base" class="base determinate" viewBox="0 0 32 32" preserveAspectRatio="none" aria-hidden="true">
      <circle part="track" class="track" cx="16" cy="16" r=${DET_RADIUS} stroke-width=${DET_STROKE}></circle>
      ${trim === null
        ? nothing
        : // A nested fragment needs the svg tag, or the circle is an HTML element.
          svg`<circle
            part="arc"
            class="arc"
            cx="16"
            cy="16"
            r=${DET_RADIUS}
            stroke-width=${DET_STROKE}
            stroke-dasharray="${trim * DET_CIRCUMFERENCE} ${DET_CIRCUMFERENCE}"
          ></circle>`}
    </svg>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!(changed.has('value') || changed.has('min') || changed.has('max') || changed.has('indeterminate'))) return;
    const target = this.fraction;
    // ProgressRing.cpp UpdateLottieProgress: an increase plays, a decrease jumps.
    const animate =
      this.hasUpdated &&
      !this.isIndeterminate &&
      this.active &&
      target > this._shown &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate) this.#play(this._shown, target);
    else {
      this.#stop();
      this._shown = target;
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const i = this.internals;
    if (this.isIndeterminate) {
      i.ariaValueNow = null;
      i.ariaValueMin = null;
      i.ariaValueMax = null;
    } else {
      i.ariaValueNow = String(Math.min(Math.max(this.value, this.min), this.max));
      i.ariaValueMin = String(this.min);
      i.ariaValueMax = String(this.max);
    }
    i.ariaLabel = this.label || null;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.#frame) {
      this.#stop();
      this._shown = this.fraction;
    }
  }

  #play(from: number, to: number): void {
    this.#stop();
    this.#from = from;
    this.#to = to;
    this.#start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - this.#start) / ((this.#to - this.#from) * MS_PER_TURN));
      this._shown = this.#from + (this.#to - this.#from) * t;
      this.#frame = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    this.#frame = requestAnimationFrame(tick);
  }

  #stop(): void {
    if (this.#frame) cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-progress-ring': WinProgressRing;
  }
}
