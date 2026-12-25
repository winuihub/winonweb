/** The columns or rows of a CSS grid, as a splitter needs them: what the page wrote, and how large they are. */

export type Axis = 'columns' | 'rows';

export interface Track {
  /** The names of the line before it, `[main]`. */
  names: string;
  /** It shares what is left: `1fr`, or `minmax(100px, 1fr)`. WinUI calls it star sized. */
  star: boolean;
  /** The least and the most of a `minmax()`, as they are written. */
  min?: string;
  max?: string;
  /** The value for the grid. */
  text: string;
  /** Its size now. */
  size: number;
}

export interface Tracks {
  grid: HTMLElement;
  axis: Axis;
  list: Track[];
  /** The names of the line after the last. */
  end: string;
  /** What percentages are of. */
  room: number;
}

const PROPERTY = { columns: 'gridTemplateColumns', rows: 'gridTemplateRows' } as const;

/** What a splitter wrote before: a column that was 100 to 300 and is 200 now keeps its limits. */
const written = new WeakMap<HTMLElement, Partial<Record<Axis, { value: string; list: Track[]; end: string }>>>();

/** The words of a value, with what is in parentheses or brackets in one piece. */
function words(value: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let word = '';
  for (const c of value) {
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (c === ' ' && !depth) {
      if (word) found.push(word);
      word = '';
    } else word += c;
  }
  if (word) found.push(word);
  return found.flatMap((w) => {
    const repeat = /^repeat\(\s*(\d+)\s*,(.*)\)$/s.exec(w);
    return repeat ? Array.from({ length: Number(repeat[1]) }, () => words(repeat[2]!)).flat() : [w];
  });
}

function parse(value: string): { list: Track[]; end: string } {
  const list: Track[] = [];
  let names = '';
  for (const text of words(value)) {
    if (text.startsWith('[')) {
      // Two of them next to each other are one, which only `repeat()` may leave out.
      names = names ? `${names.slice(0, -1)} ${text.slice(1)}` : text;
      continue;
    }
    const limits = /^minmax\((.*),([^,]*)\)$/s.exec(text);
    const [min, max] = limits ? [limits[1]!.trim(), limits[2]!.trim()] : [undefined, undefined];
    const star = /fr$/.test(max ?? text);
    list.push({ names, star, min, max: star ? undefined : max, text, size: 0 });
    names = '';
  }
  return { list, end: names };
}

/** What the page wrote: a grid tells it in pixels, and what is no grid as it is written. */
function specified(grid: HTMLElement, axis: Axis): string {
  const { style } = grid;
  const [display, priority] = [style.getPropertyValue('display'), style.getPropertyPriority('display')];
  style.setProperty('display', 'block', 'important');
  const value = getComputedStyle(grid)[PROPERTY[axis]];
  if (display) style.setProperty('display', display, priority);
  else style.removeProperty('display');
  if (!style.length) grid.removeAttribute('style');
  return value;
}

/** `sizesOnly` is for a look at the sizes, which does not touch the grid. */
export function readTracks(grid: HTMLElement, axis: Axis, sizesOnly = false): Tracks | null {
  const style = getComputedStyle(grid);
  const sizes = words(style[PROPERTY[axis]]).filter((w) => /^[\d.]+(e-?\d+)?px$/.test(w)).map(parseFloat);
  if (!sizes.length) return null;
  const before = written.get(grid)?.[axis];
  let { list, end } = before && grid.style[PROPERTY[axis]] === before.value ? before : parse(sizesOnly ? '' : specified(grid, axis));
  // `auto-fill` and the like, or columns that only the items make.
  if (list.length !== sizes.length) [list, end] = [sizes.map((size) => ({ names: '', star: false, text: `${size}px`, size })), ''];
  const room =
    axis === 'columns'
      ? grid.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      : grid.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  return { grid, axis, end, room, list: list.map((track, i) => ({ ...track, size: sizes[i]! })) };
}

/** Give tracks another size. One that shares what is left goes on doing so. */
export function sizeTracks(tracks: Tracks, sizes: ReadonlyMap<number, number>): void {
  const px = (n: number) => Math.round(n * 1000) / 1000;
  const list = tracks.list.map((track, i) => {
    const size = sizes.get(i);
    if (size === undefined) return track;
    const text = !track.star ? `${px(size)}px` : track.min ? `minmax(${track.min}, ${px(size)}fr)` : `${px(size)}fr`;
    return { ...track, text };
  });
  const { grid, axis, end } = tracks;
  grid.style[PROPERTY[axis]] = [...list.flatMap((t) => [t.names, t.text]), end].filter(Boolean).join(' ');
  written.set(grid, { ...written.get(grid), [axis]: { value: grid.style[PROPERTY[axis]], list, end } });
}

/** The least and the most a track can be, in pixels. */
export function limitsOf(track: Track, room: number): [min: number, max: number] {
  const px = (value: string | undefined, none: number) => {
    const [, n, unit] = /^([\d.]+)(px|%)$/.exec(value ?? '') ?? [];
    return n === undefined ? none : unit === '%' ? (Number(n) / 100) * room : Number(n);
  };
  return [px(track.min, 0), px(track.max, Infinity)];
}

/** The track an item is in: by its number, or else by where it is. */
export function trackOf(tracks: Tracks, item: HTMLElement): number {
  const { grid, axis, list } = tracks;
  const style = getComputedStyle(item);
  const line = axis === 'columns' ? style.gridColumnStart : style.gridRowStart;
  if (/^-?\d+$/.test(line)) return Number(line) > 0 ? Number(line) - 1 : list.length + 1 + Number(line);
  const outer = getComputedStyle(grid);
  const [g, r] = [grid.getBoundingClientRect(), item.getBoundingClientRect()];
  const columns = axis === 'columns';
  const gap = parseFloat(columns ? outer.columnGap : outer.rowGap) || 0;
  let at: number;
  let edge: number;
  if (!columns) {
    at = (r.top + r.bottom) / 2 - g.top - grid.clientTop + grid.scrollTop;
    edge = parseFloat(outer.paddingTop);
  } else if (outer.direction === 'rtl') {
    at = g.right - (r.left + r.right) / 2 - (g.width - grid.clientWidth - grid.clientLeft) - grid.scrollLeft;
    edge = parseFloat(outer.paddingRight);
  } else {
    at = (r.left + r.right) / 2 - g.left - grid.clientLeft + grid.scrollLeft;
    edge = parseFloat(outer.paddingLeft);
  }
  return list.findIndex((track) => {
    edge += track.size + gap;
    return at < edge - gap / 2;
  });
}
