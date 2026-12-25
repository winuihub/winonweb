/**
 * How WinUI's TableView shares its width among the columns (TableView_Layout.cpp, 2.7.1-experimental):
 * pixels as they are, `auto` as wide as the widest cell, and stars share what is left.
 */

export interface ColumnWidth {
  unit: 'pixel' | 'auto' | 'star';
  value: number;
}

export interface ColumnRoom {
  width: ColumnWidth;
  min: number;
  max: number;
  /** The widest cell, for `auto`. */
  content: number;
}

/** WinUI's default for a column. */
const DEFAULT: ColumnWidth = { unit: 'pixel', value: 120 };

/** `auto`, `*`, `2*`, or pixels, as XAML writes a GridLength. */
export function parseWidth(width: string | number | null | undefined): ColumnWidth {
  const text = String(width ?? '').trim().toLowerCase();
  if (text === 'auto') return { unit: 'auto', value: 1 };
  const [, number, unit] = /^(\d*\.?\d*)(\*|px)?$/.exec(text) ?? [];
  if (unit === '*') return { unit: 'star', value: number ? parseFloat(number) : 1 };
  const value = parseFloat(number ?? '');
  return Number.isNaN(value) ? DEFAULT : { unit: 'pixel', value };
}

/** The least limit counts for more than the largest. */
export const clampTo = (value: number, min: number, max: number): number => Math.max(min, Math.min(value, max));

/** The widths of the columns in a table that shows `viewport` pixels. `snap` rounds to device pixels. */
export function resolveWidths(columns: readonly ColumnRoom[], viewport: number, snap: (value: number) => number): number[] {
  const widths = columns.map(({ width, min, max, content }) =>
    width.unit === 'star' ? 0 : snap(clampTo(width.unit === 'auto' ? content : width.value, min, max)),
  );
  let left = viewport - widths.reduce((sum, width) => sum + width, 0);
  let sharing = columns.map((_, i) => i).filter((i) => columns[i]!.width.unit === 'star');

  // Those that end up at a limit stay there, and the others share the rest. When both limits are
  // exceeded, the side that is exceeded by more goes first, so the order of the columns does not matter.
  while (sharing.length) {
    const total = sharing.reduce((sum, i) => sum + columns[i]!.width.value, 0);
    const shares = sharing.map((i) => {
      const { width, min, max } = columns[i]!;
      const wanted = total > 0 ? Math.max(0, left / total) * width.value : 0;
      return { i, wanted, got: clampTo(wanted, min, max) };
    });
    const under = shares.reduce((sum, { wanted, got }) => sum + Math.max(0, got - wanted), 0);
    const over = shares.reduce((sum, { wanted, got }) => sum + Math.max(0, wanted - got), 0);
    if (!under && !over) {
      // Rounded as a running total, or the sum could exceed the table by a pixel.
      let exact = 0;
      let rounded = 0;
      for (const { i, got } of shares) {
        exact += got;
        widths[i] = snap(exact) - rounded;
        rounded = snap(exact);
      }
      break;
    }
    const settled = new Set<number>();
    for (const { i, wanted, got } of shares)
      if ((under >= over && got > wanted) || (over >= under && got < wanted)) {
        widths[i] = got;
        left -= got;
        settled.add(i);
      }
    sharing = sharing.filter((i) => !settled.has(i));
  }
  return widths;
}
