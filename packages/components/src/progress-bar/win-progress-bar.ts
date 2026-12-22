import { html, type PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';
import { progressBarStyles } from './progress-bar.styles.js';

/**
 * A WinUI ProgressBar.
 *
 * @summary Shows how far an operation has got (determinate) or that it is running (indeterminate), with WinUI's paused and error states. Exposed as a progressbar.
 *
 * @csspart base - The 3px row.
 * @csspart track - The 1px track (hidden while indeterminate).
 * @csspart indicator - The determinate value bar.
 */
export class WinProgressBar extends WinElement {
  static override styles = [WinElement.styles, progressBarStyles];

  static override properties = {
    value: { type: Number, reflect: true },
    min: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    indeterminate: { type: Boolean, reflect: true },
    paused: { type: Boolean, reflect: true },
    error: { type: Boolean, reflect: true },
    label: { type: String, reflect: true },
  };

  /** Progress between `min` and `max` (WinUI Value). */
  declare value: number;
  /** WinUI Minimum, default 0. */
  declare min: number;
  /** WinUI Maximum, default 100. */
  declare max: number;
  /** Running with no known progress (WinUI IsIndeterminate). */
  declare indeterminate: boolean;
  /** Paused: caution color (WinUI ShowPaused). */
  declare paused: boolean;
  /** Failed: critical color, takes precedence over paused (WinUI ShowError). */
  declare error: boolean;
  /** Accessible name. */
  declare label: string | undefined;

  constructor() {
    super();
    this.value = 0;
    this.min = 0;
    this.max = 100;
    this.indeterminate = false;
    this.paused = false;
    this.error = false;
    this.internals.role = 'progressbar';
  }

  /** The value's share of the range, 0 to 1. */
  get fraction(): number {
    const span = this.max - this.min;
    if (!(span > 0)) return 0;
    return Math.min(Math.max((this.value - this.min) / span, 0), 1);
  }

  override render() {
    return html`<div part="base" class="base" style="--_f: ${this.fraction}">
      <div part="track" class="track"></div>
      <div part="indicator" class="indicator"></div>
      <div class="segment one"></div>
      <div class="segment two"></div>
    </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const i = this.internals;
    if (this.indeterminate) {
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
}

declare global {
  interface HTMLElementTagNameMap {
    'win-progress-bar': WinProgressBar;
  }
}
