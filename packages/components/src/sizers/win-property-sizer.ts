import type { PropertyDeclarations } from 'lit';
import { SizerBase, type SizerOrientation, type SizerRoom, type SizerValue } from './sizer-base.js';

/**
 * The Windows Community Toolkit's PropertySizer: a bar that changes a number, for what has its size in a
 * property, such as the pane of a navigation view.
 *
 * @summary Lets people drag a number that is the size of something. Matches the Windows Community Toolkit's PropertySizer.
 *
 * ```html
 * <win-property-sizer value="320" min="200" max="480"></win-property-sizer>
 * ```
 *
 * ```js
 * sizer.addEventListener('input', () => (navigation.openPaneLength = sizer.value));
 * ```
 *
 * When what it resizes is after the bar, dragging towards it must make it smaller: that is `drag-inverted`.
 *
 * It is one stop for Tab, and the arrow keys move it. A screen reader is told the value.
 * Give it an `aria-label` that says what it resizes.
 *
 * @csspart thumb - The grip in the middle.
 *
 * @cssstate horizontal - It is dragged up and down.
 * @cssstate dragging - It is being dragged.
 *
 * @fires {Event} input - The value changed while it is dragged, or with a key.
 * @fires {Event} change - It was let go with another value, or moved with a key. This is the time to save the size.
 */
export class WinPropertySizer extends SizerBase {
  static override properties: PropertyDeclarations = {
    orientation: { type: String, reflect: true },
    dragInverted: { type: Boolean, attribute: 'drag-inverted', reflect: true },
    value: { type: Number, reflect: true },
    min: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
  };

  /** A `vertical` bar is dragged to the side, and a `horizontal` one up and down. */
  declare orientation: SizerOrientation;
  /** The other way around, for what is after the bar (WinUI's IsDragInverted). */
  declare dragInverted: boolean;
  /** The size, in pixels (WinUI's Binding). */
  declare value: number;
  /** The least the value can be (WinUI's Minimum). */
  declare min: number | undefined;
  /** The most the value can be (WinUI's Maximum). */
  declare max: number | undefined;

  #from = 0;

  constructor() {
    super();
    this.orientation = 'vertical';
    this.dragInverted = false;
    this.value = 0;
  }

  protected override get isHorizontal(): boolean {
    return this.orientation === 'horizontal';
  }

  protected override start(): SizerRoom {
    this.#from = this.value;
    const least = (this.min ?? -Infinity) - this.value;
    const most = (this.max ?? Infinity) - this.value;
    // A value that is outside the limits goes to the nearest of them with the first move.
    return this.dragInverted ? { least: -most, most: -least } : { least, most };
  }

  protected override resize(change: number): void {
    this.value = this.#from + (this.dragInverted ? -change : change);
  }

  protected override measure(): SizerValue {
    return { now: this.value, min: this.min ?? 0, max: this.max ?? Infinity };
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-property-sizer': WinPropertySizer;
  }
}
