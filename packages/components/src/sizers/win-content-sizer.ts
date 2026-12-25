import type { PropertyDeclarations } from 'lit';
import { SizerBase, type SizerOrientation, type SizerRoom, type SizerValue } from './sizer-base.js';

/**
 * The Windows Community Toolkit's ContentSizer: a bar that makes an element wider or higher.
 *
 * @summary Lets people resize an element, such as a panel. Matches the Windows Community Toolkit's ContentSizer.
 *
 * ```html
 * <div style="display: flex; height: 300px">
 *   <aside id="panel" style="width: 200px; min-width: 120px; max-width: 400px">...</aside>
 *   <win-content-sizer for="panel"></win-content-sizer>
 *   <main style="flex: 1">...</main>
 * </div>
 * ```
 *
 * It sets the `width` of the element, or the `height` with `orientation="horizontal"`. The limits are the
 * element's `min-width` and `max-width` in the CSS. Without `for` it resizes the element it is in.
 *
 * When the element is after the bar, dragging towards it must make it smaller: that is `drag-inverted`.
 *
 * It is one stop for Tab, and the arrow keys move it. A screen reader is told the size in pixels.
 * Give it an `aria-label` that says what it resizes.
 *
 * @csspart thumb - The grip in the middle.
 *
 * @cssstate horizontal - It is dragged up and down.
 * @cssstate dragging - It is being dragged.
 *
 * @fires {Event} input - It moved a bit.
 * @fires {Event} change - It was let go in another place, or moved with a key. This is the time to save the size.
 */
export class WinContentSizer extends SizerBase {
  static override properties: PropertyDeclarations = {
    orientation: { type: String, reflect: true },
    dragInverted: { type: Boolean, attribute: 'drag-inverted', reflect: true },
    htmlFor: { type: String, attribute: 'for', reflect: true },
    targetControl: { attribute: false },
  };

  /** A `vertical` bar changes the width, and a `horizontal` one the height. */
  declare orientation: SizerOrientation;
  /** The other way around, for an element that is after the bar (WinUI's IsDragInverted). */
  declare dragInverted: boolean;
  /** Id of the element to resize, in the same document or shadow root. */
  declare htmlFor: string | undefined;
  /** The element to resize (WinUI's TargetControl), for when it has no id. It goes before `for`. */
  declare targetControl: HTMLElement | null;

  #from = 0;

  constructor() {
    super();
    this.orientation = 'vertical';
    this.dragInverted = false;
    this.targetControl = null;
  }

  protected override get isHorizontal(): boolean {
    return this.orientation === 'horizontal';
  }

  get #target(): HTMLElement | null {
    if (this.targetControl) return this.targetControl;
    const root = this.getRootNode() as Document | ShadowRoot;
    if (this.htmlFor) return (root.getElementById?.(this.htmlFor) as HTMLElement | null) ?? null;
    return this.parentElement ?? (root instanceof ShadowRoot ? (root.host as HTMLElement) : null);
  }

  /** The size of the element with its border, and the limits of its CSS. */
  #look(target: HTMLElement): { size: number; min: number; max: number; extra: number } {
    const style = getComputedStyle(target);
    const px = (value: string) => parseFloat(value) || 0;
    const high = this.isHorizontal;
    const size = high ? target.offsetHeight : target.offsetWidth;
    // `width` is without the padding and the border, unless the page says so.
    const extra =
      style.boxSizing === 'border-box'
        ? 0
        : high
          ? px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth)
          : px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth);
    const parent = target.parentElement;
    const around = parent ? (high ? parent.clientHeight : parent.clientWidth) : 0;
    const limit = (value: string, none: number) => {
      const n = parseFloat(value);
      return Number.isNaN(n) ? none : (value.endsWith('%') ? (n / 100) * around : n) + extra;
    };
    return {
      size,
      extra,
      min: limit(high ? style.minHeight : style.minWidth, 0),
      max: limit(high ? style.maxHeight : style.maxWidth, Infinity),
    };
  }

  protected override start(): SizerRoom | null {
    const target = this.#target;
    if (!target) return null;
    const { size, min, max } = this.#look(target);
    this.#from = size;
    // As in the Toolkit, it does not get smaller than the bar itself.
    const least = Math.min(0, Math.max(min, this.isHorizontal ? this.offsetHeight : this.offsetWidth) - size);
    const most = Math.max(0, max - size);
    return this.dragInverted ? { least: -most, most: -least } : { least, most };
  }

  protected override resize(change: number): void {
    const target = this.#target;
    if (!target) return;
    const size = this.#from + (this.dragInverted ? -change : change) - this.#look(target).extra;
    target.style[this.isHorizontal ? 'height' : 'width'] = `${Math.max(0, size)}px`;
  }

  protected override measure(): SizerValue | null {
    const target = this.isConnected ? this.#target : null;
    if (!target) return null;
    const { size, min, max } = this.#look(target);
    const around = target.parentElement;
    const room = around ? (this.isHorizontal ? around.clientHeight : around.clientWidth) : size;
    return { now: size, min, max: Math.max(size, Math.min(max, room)) };
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-content-sizer': WinContentSizer;
  }
}
