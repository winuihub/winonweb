/** The value at a path such as `name` or `address.city`. An item that is not an object is its own value. */
export function valueAt(item: unknown, path: string | null | undefined): unknown {
  if (!path) return item;
  let value = item;
  for (const key of path.split('.')) {
    if (value === null || value === undefined) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

const isEmpty = (value: unknown): boolean => value === null || value === undefined || Number.isNaN(value);

let collator: Intl.Collator | undefined;

/** Numbers and dates by size, all else as text in the order of the page's language. What is empty comes first. */
export function compareValues(a: unknown, b: unknown): number {
  if (isEmpty(a) || isEmpty(b)) return Number(isEmpty(b)) - Number(isEmpty(a));
  const plain = (value: unknown) => (value instanceof Date ? value.getTime() : value);
  const [x, y] = [plain(a), plain(b)];
  if (typeof x === typeof y && (typeof x === 'number' || typeof x === 'bigint' || typeof x === 'boolean'))
    return x === y ? 0 : (x as number) < (y as number) ? -1 : 1;
  collator ??= new Intl.Collator(document.documentElement.lang || undefined);
  return collator.compare(String(x), String(y));
}

/** A sorted copy. Items that compare equal keep their order, in both directions. */
export function sortItems(items: readonly unknown[], compare: (a: unknown, b: unknown) => number, descending: boolean): unknown[] {
  return [...items].sort(descending ? (a, b) => compare(b, a) : compare);
}
