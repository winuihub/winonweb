import { css, html, nothing, type PropertyValues } from 'lit';
import { brush } from '../base/brushes.js';
import { inverted } from '../base/inverted.js';
import { WinElement, WinFormElement } from '../base/win-element.js';

/** Segoe Fluent Icons' FavoriteStarFill and FavoriteStar (RatingItemFontInfo's defaults). */
const SET_GLYPH = '';
const UNSET_GLYPH = '';
/** The value that means "no rating" (WinUI's c_noValueSetSentinel). */
const UNSET = -1;
/** A star is 16 (RatingControlFontSizeForRendering 32, drawn at half) and 8 apart (RatingControlItemSpacing). */
const STAR = 16;
const SPACING = 8;

/**
 * A WinUI RatingControl.
 *
 * @summary A row of stars to rate something with, by mouse, touch or arrow keys. It can show a placeholder,
 * such as an average of other people's ratings, until there is a rating of one's own.
 *
 * @csspart base - The row of stars and the caption.
 * @csspart stars - The stars.
 * @csspart caption - The caption after the stars.
 *
 * @fires input - The user changed the rating.
 * @fires change - The user changed the rating.
 */
export class WinRatingControl extends WinFormElement {
  static override properties = {
    maxRating: { type: Number, attribute: 'max-rating', reflect: true },
    placeholderValue: { type: Number, attribute: 'placeholder-value', reflect: true },
    initialSetValue: { type: Number, attribute: 'initial-set-value', reflect: true },
    clearEnabled: { type: Boolean, attribute: 'no-clear', reflect: true, converter: inverted },
    readOnly: { type: Boolean, attribute: 'readonly', reflect: true },
    required: { type: Boolean, reflect: true },
    caption: { type: String, reflect: true },
    label: { type: String, reflect: true },
    _hover: { state: true, attribute: false },
  };

  static override styles = [
    WinElement.styles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
        position: relative;
        height: 32px;
        outline: none;
        color: ${brush('rating-control-unselected-foreground', 'text-fill-color-secondary')};
        -webkit-tap-highlight-color: transparent;
        user-select: none;
      }
      :host([hidden]) {
        display: none;
      }
      .base {
        display: flex;
        align-items: center;
      }

      /* FocusVisualMargin -8,-7,-8,0; the ring adds its own 3. */
      .focus-ring {
        position: absolute;
        inset: -4px -5px 3px;
        pointer-events: none;
        border-radius: 0;
      }
      :host(:focus-visible) .focus-ring {
        box-shadow: var(--win-focus-ring);
        outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
        outline-offset: var(--win-focus-stroke-width-inner);
      }

      /* WinUI's background panel: the stars and the 8 after the last, as tall as the control. Pointers
         count here. */
      .stars {
        position: relative;
        display: flex;
        align-items: center;
        gap: ${SPACING}px;
        height: 32px;
        padding-inline-end: ${SPACING}px;
        margin-inline-end: -${SPACING}px;
        touch-action: none;
      }
      :host(:not([readonly]):not(:disabled)) .stars {
        cursor: default;
      }
      .front {
        position: absolute;
        inset-block: 0;
        inset-inline-start: 0;
        display: flex;
        align-items: center;
        gap: ${SPACING}px;
        pointer-events: none;
        color: var(--_front);
      }
      .star {
        flex: none;
        width: ${STAR}px;
        height: ${STAR}px;
        font: ${STAR}px/${STAR}px var(--win-font-family-icons);
        overflow: hidden;
      }
      /* WinUI draws the glyph at 32 and scales it to half, which keeps the outline as thin. */
      .glyph {
        display: block;
        width: ${STAR * 2}px;
        font-size: ${STAR * 2}px;
        line-height: ${STAR * 2}px;
        transform: scale(0.5);
        transform-origin: 0 0;
      }
      :host(:dir(rtl)) .glyph {
        transform-origin: 100% 0;
      }
      .front .star {
        clip-path: inset(0 calc((1 - var(--_w)) * 100%) 0 0);
      }
      :host(:dir(rtl)) .front .star {
        clip-path: inset(0 0 0 calc((1 - var(--_w)) * 100%));
      }

      .base {
        --_front: ${brush('rating-control-selected-foreground', 'accent-fill-color-default')};
      }
      .base.placeholder {
        --_front: ${brush('rating-control-placeholder-foreground', 'text-fill-color-primary')};
      }
      .base.hover-unset {
        --_front: ${brush('rating-control-pointer-over-unselected-foreground', 'control-alt-fill-color-tertiary')};
      }
      .base.hover-placeholder {
        --_front: ${brush('rating-control-pointer-over-placeholder-foreground', 'control-alt-fill-color-tertiary')};
      }
      :host(:disabled) .base {
        --_front: ${brush('rating-control-disabled-selected-foreground', 'text-fill-color-disabled')};
      }

      /* Caption text, 12 after the last star, its ink centred on the stars. */
      .caption {
        position: relative;
        top: -0.5px; /* WinUI snaps the Tight caption half a DIP up (measured at 2x) */
        margin-inline-start: 12px;
        color: ${brush('rating-control-caption-foreground', 'text-fill-color-secondary')};
        font: var(--win-type-caption);
        white-space: nowrap;
      }
      .caption[hidden] {
        display: none;
      }

      @media (forced-colors: active) {
        :host {
          color: CanvasText;
        }
        .base,
        .base.placeholder,
        .base.hover-unset,
        .base.hover-placeholder {
          --_front: Highlight;
        }
        .caption {
          color: inherit;
        }
        :host(:disabled) {
          color: GrayText;
        }
        :host(:disabled) .base {
          --_front: GrayText;
        }
        :host(:focus-visible) .focus-ring {
          outline-color: Highlight;
        }
      }
    `,
  ];

  /** The number of stars (WinUI MaxRating), at least 1. */
  declare maxRating: number;
  /** A rating to show while there is none, such as an average (WinUI PlaceholderValue). -1 for none. */
  declare placeholderValue: number;
  /** The rating the first arrow key gives when there is none (WinUI InitialSetValue). */
  declare initialSetValue: number;
  /** Whether choosing the current rating again clears it (WinUI IsClearEnabled). The attribute `no-clear` turns it off. */
  declare clearEnabled: boolean;
  /** Shows the rating without letting it change (WinUI IsReadOnly). */
  declare readOnly: boolean;
  /** A rating is needed to submit the form. */
  declare required: boolean;
  /** Text after the stars (WinUI Caption), such as the number of ratings. */
  declare caption: string | undefined;
  /** Accessible name, when nothing else names the control. */
  declare label: string | undefined;
  declare private _hover: number | null;

  #value = UNSET;
  #dirty = false;
  #pressed = false;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'value'];
  }

  constructor() {
    super();
    this.maxRating = 5;
    this.placeholderValue = UNSET;
    this.initialSetValue = 1;
    this.clearEnabled = true;
    this.readOnly = false;
    this.required = false;
    this._hover = null;
    this.internals.role = 'slider';
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'value' && old !== value && !this.#dirty) this.requestUpdate();
  }

  /**
   * The rating, from 1 to `max-rating`, or -1 for none (WinUI Value). Fractions show as part of a star.
   * The attribute is the one to start with.
   * @attr value
   */
  get value(): number {
    const attr = this.getAttribute('value');
    return this.#coerce(this.#dirty ? this.#value : attr === null || attr.trim() === '' ? UNSET : Number(attr));
  }
  set value(value: number) {
    this.#dirty = true;
    this.#value = value == null ? UNSET : Number(value);
    this.requestUpdate();
  }

  get #max(): number {
    const n = Math.trunc(Number(this.maxRating));
    return Number.isFinite(n) && n >= 1 ? n : 1;
  }

  /** WinUI's CoerceValueBetweenMinAndMax: below 0 is none, up to 1 is 1, and no more than the stars. */
  #coerce(v: number): number {
    if (!Number.isFinite(v) || v < 0) return UNSET;
    return Math.min(Math.max(v, 1), this.#max);
  }

  get #placeholder(): number {
    const v = Number(this.placeholderValue);
    if (!Number.isFinite(v) || v < 0) return UNSET;
    return Math.min(v, this.#max);
  }

  formResetCallback(): void {
    this.#dirty = false;
    this.#value = UNSET;
    this.requestUpdate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = Number(state);
  }

  override render() {
    const max = this.#max;
    const value = this.value;
    const placeholder = this.#placeholder;
    const hover = this._hover;
    // UpdateRatingItemsAppearance: the hovered rating, else the rating, else the placeholder.
    const shown = hover !== null ? hover : value !== UNSET ? value : placeholder !== UNSET ? placeholder : 0;
    const state = hover !== null ? (value !== UNSET ? '' : placeholder === UNSET ? 'hover-unset' : 'hover-placeholder') : value === UNSET && placeholder !== UNSET ? 'placeholder' : '';
    const stars = Array.from({ length: max }, (_, i) => i);
    const fill = (i: number) => (i + 1 <= shown ? 1 : i < shown ? shown - Math.floor(shown) : 0);
    return html`<div part="base" class="base ${state}">
      <span class="focus-ring"></span>
      <span
        part="stars"
        class="stars"
        @pointerenter=${this.#onPointerMove}
        @pointermove=${this.#onPointerMove}
        @pointerleave=${this.#onPointerLeave}
        @pointerdown=${this.#onPointerDown}
        @pointerup=${this.#onPointerUp}
        @pointercancel=${this.#onPointerCancel}
        @lostpointercapture=${this.#onPointerCancel}
      >
        ${stars.map(() => html`<span class="star" aria-hidden="true"><span class="glyph">${UNSET_GLYPH}</span></span>`)}
        <span class="front" aria-hidden="true">
          ${stars.map((i) => html`<span class="star" style="--_w: ${fill(i)}"><span class="glyph">${SET_GLYPH}</span></span>`)}
        </span>
      </span>
      <span part="caption" class="caption" aria-hidden="true" ?hidden=${!this.caption}>${this.caption ?? nothing}</span>
    </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const i = this.internals;
    const value = this.value;
    const placeholder = this.#placeholder;
    const max = this.#max;
    i.ariaValueMin = '0';
    i.ariaValueMax = String(max);
    i.ariaValueNow = String(value === UNSET ? 0 : value);
    // RatingControlAutomationPeer's value strings.
    i.ariaValueText =
      value !== UNSET ? `Rating, ${value} of ${max}` : placeholder !== UNSET ? `Community Rating, ${placeholder} of ${max}` : 'Rating Unset';
    i.ariaReadOnly = this.readOnly ? 'true' : null;
    i.ariaRequired = this.required ? 'true' : null;
    i.ariaLabel = this.label || null;
    i.setFormValue(value === UNSET ? null : String(value));
    if (this.required && value === UNSET) i.setValidity({ valueMissing: true }, 'Pick a rating.');
    else i.setValidity({});
  }

  get #interactive(): boolean {
    return !this.readOnly && !this.isDisabled;
  }

  /** The rating under a pointer: ceil of its share of the stars' width (WinUI's mouse percentage). */
  #ratingAt(e: PointerEvent): number {
    const stars = e.currentTarget as HTMLElement;
    const r = stars.getBoundingClientRect();
    const rtl = getComputedStyle(this).direction === 'rtl';
    const x = rtl ? r.right - e.clientX : e.clientX - r.left;
    const max = this.#max;
    const width = max * STAR + (max - 1) * SPACING;
    return Math.min(Math.max(Math.ceil((x / width) * max), 0), max);
  }

  #onPointerMove = (e: PointerEvent) => {
    if (!this.#interactive) return;
    this._hover = this.#ratingAt(e);
  };

  #onPointerLeave = () => {
    if (!this.#pressed) this._hover = null;
  };

  #onPointerDown = (e: PointerEvent) => {
    if (!this.#interactive || e.button !== 0) return;
    this.#pressed = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  #onPointerUp = (e: PointerEvent) => {
    if (!this.#pressed) return;
    this.#pressed = false;
    const rating = this.#ratingAt(e);
    const stars = e.currentTarget as HTMLElement;
    const r = stars.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    this._hover = inside && e.pointerType === 'mouse' ? rating : null;
    this.#setRatingTo(rating, true);
  };

  #onPointerCancel = () => {
    if (!this.#pressed) return;
    this.#pressed = false;
    this._hover = null;
  };

  #onKeyDown = (e: KeyboardEvent) => {
    if (!this.#interactive || e.altKey || e.ctrlKey || e.metaKey) return;
    const rtl = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    switch (e.key) {
      case 'ArrowRight':
        this.#changeRatingBy(rtl);
        break;
      case 'ArrowLeft':
        this.#changeRatingBy(-rtl);
        break;
      case 'ArrowUp':
        this.#changeRatingBy(1);
        break;
      case 'ArrowDown':
        this.#changeRatingBy(-1);
        break;
      case 'Home':
        this.#setRatingTo(0, false);
        break;
      case 'End':
        this.#setRatingTo(this.#max, false);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  /** RatingControl::ChangeRatingBy: from no rating to InitialSetValue; a fraction goes to a whole star. */
  #changeRatingBy(change: number): void {
    const value = this.value;
    let next: number;
    if (value === UNSET) next = Number(this.initialSetValue) || 1;
    else if (Math.trunc(value) !== value) next = change === -1 ? Math.trunc(value) : Math.trunc(value) + change;
    else next = value + change;
    this.#setRatingTo(next, false);
  }

  /** RatingControl::SetRatingTo: the same rating again clears it, but not the last star from the keyboard. */
  #setRatingTo(rating: number, fromPointer: boolean): void {
    const old = this.value;
    const max = this.#max;
    const r = Math.max(Math.min(rating, max), 0);
    if (old === UNSET && r === 0) return;
    let next: number;
    if (!this.clearEnabled && r <= 0) next = 1;
    else if (r === old && this.clearEnabled && (r !== max || fromPointer)) next = UNSET;
    else next = r > 0 ? r : UNSET;
    if (next === old) return;
    this.value = next;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-rating-control': WinRatingControl;
  }
}
