/**
 * What moves when the rows of a list change: WinUI's AddDeleteThemeTransition and
 * ReorderThemeTransition, which are the ItemContainerTransitions of ListView and GridView.
 *
 * The times are Windows' own (uxtheme's ADDTOGRID and DELETEFROMGRID, which WinUI uses for lists
 * too) with what LayoutTransition_partial.cpp adds to them, and were checked on the running control:
 *
 *   added     the others move for 400, the new row waits for 466, then fades in and grows from 0.9
 *             for 333
 *   removed   the row fades out and shrinks to 0.9 for 100, and from 220 on the others move for 333
 *   both      as removed, and the new row waits for 766
 *   reordered all rows move for 400
 *
 * In a grid an item that goes to another row does not cross the ones between them: it leaves its row
 * at the end while it comes into the other at the start, in the same time, both cut off at the edge of
 * the items. When more than one item is added or removed, those that move fade from the old place to
 * the new one, for 167.
 *
 * As in WinUI, a change less than a second after the one before shows at once.
 */

const MOVE = 'cubic-bezier(0.1, 0.9, 0.2, 1)';
const GROW = MOVE;
const SHRINK = 'cubic-bezier(0.11, 0.5, 0.24, 0.96)';
const SMALL = '0.9';
const FAST = 1000;

/** The slot of a row on its way out, which is a copy: the page has already taken the row itself away. */
export const LEAVING = 'win-leaving';

/** A row, or a group with rows of its own. */
export interface ListRow extends HTMLElement {
  readonly rows?: ListRow[];
}

interface Place {
  top: number;
  height: number;
  /** From the side where a line starts, which is the right one in a page from right to left. */
  start: number;
  width: number;
  /** Below the row it is in, or null at the top. */
  parent: ListRow | null;
}

interface Picture {
  places: Map<ListRow, Place>;
  scroll: number;
}

export interface ListMotionHost {
  /** What scrolls, and what holds the rows in it. */
  readonly scroller: HTMLElement;
  readonly holder: HTMLElement;
  readonly rows: ListRow[];
  /** The rows are the items of a grid, several next to each other. */
  readonly grid: boolean;
  /** A copy of a row that is gone, or null to show nothing in its place. */
  copy(row: ListRow): HTMLElement | null;
}

const still = (): boolean => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;

export class ListMotion {
  /** Where the rows were when they last stood still. */
  #before: Picture | null = null;
  /** The same for a change in this frame, so that another change in the frame joins it. */
  #joined: Picture | null = null;
  #animations: Animation[] = [];
  #copies: HTMLElement[] = [];
  #changed = -Infinity;
  #previous = -Infinity;
  #size: ResizeObserver | null = null;

  constructor(private readonly host: ListMotionHost) {}

  /** Start to follow the rows, after they have rendered. */
  connect(): void {
    this.#size ??= new ResizeObserver(() => {
      if (!this.#animations.length) this.#before = this.#take();
    });
    this.#size.observe(this.host.holder);
  }

  disconnect(): void {
    this.#size?.disconnect();
    this.#stop();
    this.#before = this.#joined = null;
  }

  /** Scrolling moves all rows alike. */
  scrolled(): void {
    if (this.#before) this.#before.scroll = this.host.scroller.scrollTop;
  }

  /** The rows may have changed. With `animate` false they only get their new places. */
  update(animate: boolean): void {
    if (!this.#before) return;
    const rows = this.#all();
    const old = this.#before.places;
    let i = 0;
    let same = rows.length === old.size;
    if (same) for (const row of old.keys()) if (rows[i++][0] !== row) same = false;
    if (same) return;

    const now = performance.now();
    if (!this.#joined) {
      this.#previous = this.#changed;
      this.#changed = now;
      this.#joined = this.#before;
      requestAnimationFrame(() => (this.#joined = null));
    }
    const before = this.#joined;
    this.#stop();
    this.#before = this.#take();
    if (animate && now - this.#previous >= FAST && !still() && typeof this.host.holder.animate === 'function') this.#play(before, this.#before);
  }

  /** Every row with the group it is in, in order. */
  #all(): [ListRow, ListRow | null][] {
    return this.host.rows.flatMap((row): [ListRow, ListRow | null][] => [
      [row, null],
      ...(row.rows ?? []).map((inner): [ListRow, ListRow | null] => [inner, row]),
    ]);
  }

  #take(): Picture {
    const { holder, scroller } = this.host;
    const { top, left, right } = holder.getBoundingClientRect();
    const rtl = getComputedStyle(holder).direction === 'rtl';
    const places = new Map<ListRow, Place>();
    for (const [row, parent] of this.#all()) {
      const box = row.getBoundingClientRect();
      places.set(row, { top: box.top - top, height: box.height, start: rtl ? right - box.right : box.left - left, width: box.width, parent });
    }
    // Firefox scrolls back from beyond the end of a shorter list only later.
    return { places, scroll: Math.min(scroller.scrollTop, Math.max(0, scroller.scrollHeight - scroller.clientHeight)) };
  }

  #play(before: Picture, after: Picture): void {
    const added = [...after.places.keys()].filter((row) => !before.places.has(row));
    const removed = [...before.places.keys()].filter((row) => !after.places.has(row));
    const stay = [...after.places.keys()].filter((row) => before.places.has(row));
    // A list that is filled, or gets other rows altogether, is a new list.
    if (!before.places.size || (!stay.length && added.length)) return;

    const { scroller, holder } = this.host;
    const scrolls = scroller.scrollHeight > scroller.clientHeight;
    const list = scroller.getBoundingClientRect();
    const [top, bottom] = scrolls ? [Math.max(list.top, 0), Math.min(list.bottom, innerHeight)] : [0, innerHeight];
    const start = holder.getBoundingClientRect().top + scroller.scrollTop;
    /** Where a row was or is, on the screen. */
    const y = (row: ListRow, { places, scroll }: Picture) => start - scroll + places.get(row)!.top;
    const shows = (row: ListRow, picture: Picture) =>
      y(row, picture) < bottom && y(row, picture) + picture.places.get(row)!.height > top;
    // Before anything moves: Firefox scrolls along with the row that it keeps in place.
    scroller.classList.add('changing');
    const wait = removed.length ? 220 : 0;
    const duration = removed.length ? 333 : 400;

    const { grid } = this.host;
    const side = getComputedStyle(holder).direction === 'rtl' ? -1 : 1;
    const several = added.length + removed.length > 1;
    /** The copy of a row where it was. */
    const leave = (row: ListRow): HTMLElement | null => {
      const { height, start: from, width } = before.places.get(row)!;
      const copy = this.host.copy(row);
      if (!copy) return null;
      copy.style.top = `${y(row, before) - (start - after.scroll)}px`;
      copy.style.height = `${height}px`;
      if (grid && !row.rows) {
        copy.style.insetInlineStart = `${from}px`;
        copy.style.width = `${width}px`;
      }
      this.#copies.push(copy);
      return copy;
    };
    const gone = (copy: HTMLElement, last: Animation): void => {
      last.finished.then(() => copy.remove(), () => {});
    };

    /** Where the items of a grid end. */
    const room = grid ? Math.max(...[before, after].flatMap(({ places }) => [...places].map(([row, p]) => (row.rows ? 0 : p.start + p.width)))) : 0;
    /** From the end of one row to the start of another, or back. */
    const throughTheEdge = (row: ListRow): void => {
      const from = before.places.get(row)!;
      const to = after.places.get(row)!;
      const down = to.top > from.top;
      const way = down ? Math.max(room - from.start, to.start + to.width) : -Math.max(from.start + from.width, room - to.start);
      /** Moved by `x`, and nothing of it beyond an edge. The focus ring is outside the item: leave it room elsewhere. */
      const frame = (place: Place, x: number, edge: 'start' | 'end'): Keyframe => {
        const cut = edge === 'start' ? -(place.start + x) : place.start + place.width + x - room;
        const atRight = (edge === 'end') === side > 0;
        return { translate: `${x * side}px 0`, clipPath: `inset(-100px ${atRight ? cut : -100}px -100px ${atRight ? -100 : cut}px)` };
      };
      const [out, into] = down ? (['end', 'start'] as const) : (['start', 'end'] as const);
      if (shows(row, after)) this.#animate(row, [frame(to, -way, into), frame(to, 0, into)], duration, wait, MOVE);
      const copy = shows(row, before) ? leave(row) : null;
      if (copy) gone(copy, this.#animate(copy, [frame(from, 0, out), frame(from, way, out)], duration, wait, MOVE));
    };

    const moved = (row: ListRow) => (before.places.has(row) && after.places.has(row) ? y(row, before) - y(row, after) : 0);
    for (const row of stay) {
      if (!shows(row, before) && !shows(row, after)) continue;
      // A group takes its rows along.
      const { parent } = after.places.get(row)!;
      const by = moved(row) - (parent ? moved(parent) : 0);
      if (grid && !row.rows) {
        const { start: from, width, height } = before.places.get(row)!;
        const x = from - after.places.get(row)!.start;
        if (Math.abs(x) <= 0.01 && Math.abs(by) <= 0.01) continue;
        if (several) {
          this.#animate(row, [{ opacity: 0 }, { opacity: 1 }], 167, wait, 'linear');
          const copy = shows(row, before) ? leave(row) : null;
          if (copy) gone(copy, this.#animate(copy, [{ opacity: 1 }, { opacity: 0 }], 167, wait, 'linear'));
        } else if (Math.abs(x) < width || Math.abs(by) < height) {
          this.#animate(row, [{ translate: `${x * side}px ${by}px` }, { translate: '0 0' }], duration, wait, MOVE);
        } else throughTheEdge(row);
        continue;
      }
      if (Math.abs(by) > 0.01) this.#animate(row, [{ translate: `0 ${by}px` }, { translate: '0 0' }], duration, wait, MOVE);
    }

    const late = removed.length ? 766 : 466;
    for (const row of added) {
      const { parent } = after.places.get(row)!;
      if ((parent && !before.places.has(parent)) || !shows(row, after)) continue;
      this.#animate(row, [{ scale: SMALL }, { scale: '1' }], 333, late, GROW);
      this.#animate(row, [{ opacity: 0 }, { opacity: 1 }], 333, late, 'linear');
    }

    for (const row of removed) {
      const { parent } = before.places.get(row)!;
      if ((parent && !after.places.has(parent)) || !shows(row, before)) continue;
      const copy = leave(row);
      if (!copy) continue;
      this.#animate(copy, [{ scale: '1' }, { scale: SMALL }], 100, 0, SHRINK);
      const fade = this.#animate(copy, [{ opacity: 1 }, { opacity: 0 }], 100, 0, 'linear');
      gone(copy, fade);
    }

    if (!this.#animations.length) return this.#stop();
    // Rows on their way up from below the end of a list that does not scroll: show them there, and
    // no scroll bar.
    scroller.classList.toggle('moving', !scrolls);
    const mine = this.#animations;
    void Promise.allSettled(mine.map((a) => a.finished)).then(() => {
      if (this.#animations !== mine) return;
      this.#stop();
      this.#before = this.#take();
    });
  }

  #animate(row: HTMLElement, frames: Keyframe[], duration: number, delay: number, easing: string): Animation {
    const animation = row.animate(frames, { duration, delay, easing, fill: 'both' });
    this.#animations.push(animation);
    return animation;
  }

  /** Everything is at its place at once. */
  #stop(): void {
    const animations = this.#animations;
    this.#animations = [];
    for (const animation of animations) animation.cancel();
    for (const copy of this.#copies.splice(0)) copy.remove();
    this.host.scroller.classList.remove('changing', 'moving');
  }
}
