import type { PropertyDeclarations } from 'lit';
import { limitsOf, readTracks, sizeTracks, trackOf, type Tracks } from './grid-tracks.js';
import { SizerBase, type SizerRoom, type SizerValue } from './sizer-base.js';

export type GridSplitterResizeDirection = 'auto' | 'columns' | 'rows';
export type GridSplitterResizeBehavior = 'based-on-alignment' | 'current-and-next' | 'previous-and-current' | 'previous-and-next';

interface Found {
  tracks: Tracks;
  /** Which two tracks it resizes. */
  first: number;
  second: number;
}

/** Whether an item fills its cell, as items do that have no alignment. */
const stretches = (align: string): boolean => /^(auto|normal|stretch)$/.test(align);

/** The element an item is laid out in, through slots and what has `display: contents`. */
function layoutParent(el: Element): HTMLElement | null {
  let parent: Element | null = el;
  do {
    const root: Node = parent.getRootNode();
    parent = parent.assignedSlot ?? parent.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  } while (parent && getComputedStyle(parent).display === 'contents');
  return parent as HTMLElement | null;
}

/**
 * The Windows Community Toolkit's GridSplitter: a bar between two columns or rows of a CSS grid that resizes both.
 *
 * @summary Lets people resize the columns or rows of a CSS grid. Matches the Windows Community Toolkit's GridSplitter.
 *
 * ```html
 * <div style="display: grid; grid-template-columns: minmax(120px, 240px) auto 1fr">
 *   <nav>...</nav>
 *   <win-grid-splitter></win-grid-splitter>
 *   <main>...</main>
 * </div>
 * ```
 *
 * Put it in a column of its own, `auto` wide, between the two. It must be a direct child of the grid.
 *
 * A column with a fixed size gets another one, and a column in `fr` still shares what is left. Limits
 * are those of the grid: in `minmax(120px, 1fr)` the column is at least 120 wide. The splitter writes the
 * new columns to the `style` of the grid. To put them back, remove `grid-template-columns` there.
 *
 * It is one stop for Tab, and the arrow keys move it. A screen reader is told how much of the
 * two the first one takes, in percent. Give it an `aria-label` that says what it resizes.
 *
 * @csspart thumb - The grip in the middle.
 *
 * @cssstate horizontal - It is between rows.
 * @cssstate dragging - It is being dragged.
 *
 * @fires {Event} input - It moved a bit.
 * @fires {Event} change - It was let go in another place, or moved with a key. This is the time to save the size.
 */
export class WinGridSplitter extends SizerBase {
  static override properties: PropertyDeclarations = {
    resizeDirection: { type: String, attribute: 'resize-direction', reflect: true },
    resizeBehavior: { type: String, attribute: 'resize-behavior', reflect: true },
  };

  /** What it resizes (WinUI's ResizeDirection). `auto` sees it by its shape: one that is higher than it is wide resizes columns. */
  declare resizeDirection: GridSplitterResizeDirection;
  /**
   * Which two it resizes (WinUI's ResizeBehavior): those next to its own column, or its own column and one next to it.
   * `based-on-alignment` is the first, unless `justify-self` puts it at the `start` or the `end` of a column.
   */
  declare resizeBehavior: GridSplitterResizeBehavior;

  #rows = false;
  /** What it found when it began to move. */
  #from: Found | null = null;
  readonly #resized = new ResizeObserver(() => {
    this.showOrientation();
    this.showValue();
  });

  constructor() {
    super();
    this.resizeDirection = 'auto';
    this.resizeBehavior = 'based-on-alignment';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#resized.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#resized.disconnect();
  }

  protected override get isHorizontal(): boolean {
    if (this.resizeDirection !== 'auto') return this.resizeDirection === 'rows';
    if (!this.isConnected) return this.#rows;
    const { justifySelf, alignSelf } = getComputedStyle(this);
    if (!stretches(justifySelf)) this.#rows = false;
    else if (!stretches(alignSelf)) this.#rows = true;
    else if (this.offsetWidth || this.offsetHeight) this.#rows = this.offsetWidth > this.offsetHeight;
    return this.#rows;
  }

  #find(sizesOnly = false): Found | null {
    const grid = layoutParent(this);
    if (!grid || !/grid$/.test(getComputedStyle(grid).display)) return null;
    const rows = this.isHorizontal;
    const tracks = readTracks(grid, rows ? 'rows' : 'columns', sizesOnly);
    if (!tracks) return null;
    const at = trackOf(tracks, this);
    let behavior = this.resizeBehavior;
    if (behavior === 'based-on-alignment') {
      const { justifySelf, alignSelf } = getComputedStyle(this);
      const align = rows ? alignSelf : justifySelf;
      if (/start$|^left$/.test(align)) behavior = 'previous-and-current';
      else if (/end$|^right$/.test(align)) behavior = 'current-and-next';
      else behavior = 'previous-and-next';
    }
    const first = behavior === 'current-and-next' ? at : at - 1;
    const second = behavior === 'previous-and-current' ? at : at + 1;
    return at >= 0 && tracks.list[first] && tracks.list[second] ? { tracks, first, second } : null;
  }

  protected override start(): SizerRoom | null {
    this.#from = this.#find();
    if (!this.#from) return null;
    const { list, room } = this.#from.tracks;
    const [first, second] = [list[this.#from.first]!, list[this.#from.second]!];
    // As in the Toolkit, neither gets smaller than the splitter itself.
    const own = this.isHorizontal ? this.offsetHeight : this.offsetWidth;
    const [firstMin, firstMax] = limitsOf(first, room);
    const [secondMin, secondMax] = limitsOf(second, room);
    return {
      least: Math.min(0, Math.max(Math.max(firstMin, own) - first.size, second.size - secondMax)),
      most: Math.max(0, Math.min(firstMax - first.size, second.size - Math.max(secondMin, own))),
    };
  }

  protected override resize(change: number): void {
    const { tracks, first: i1, second: i2 } = this.#from!;
    const [first, second] = [tracks.list[i1]!, tracks.list[i2]!];
    const sizes = new Map<number, number>();
    // When both share what is left, all that do get their size now as their share, so that the others stay as they are.
    if (first.star && second.star) tracks.list.forEach((track, i) => track.star && sizes.set(i, track.size));
    if (!first.star || second.star) sizes.set(i1, first.size + change);
    if (!second.star || first.star) sizes.set(i2, second.size - change);
    sizeTracks(tracks, sizes);
  }

  protected override measure(): SizerValue | null {
    const found = this.isConnected ? this.#find(true) : null;
    if (!found) return null;
    const [first, second] = [found.tracks.list[found.first]!.size, found.tracks.list[found.second]!.size];
    return { now: first + second ? (100 * first) / (first + second) : 0, min: 0, max: 100 };
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-grid-splitter': WinGridSplitter;
  }
}
