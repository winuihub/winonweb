import { css, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { inverted } from '../base/inverted.js';
import { WinElement } from '../base/win-element.js';
import { parseWidth, type ColumnWidth } from './column-widths.js';
import { valueAt } from './sort-items.js';

export type TableViewSortDirection = 'none' | 'ascending' | 'descending';
export type TableViewSortCycle = 'ascending-descending' | 'ascending-descending-none' | 'descending-ascending' | 'descending-ascending-none';

/** What a cell shows: a text, an element, or a template of Lit. */
export type TableViewCellContent = string | number | Node | TemplateResult | null | undefined;

/** @internal The table that a column is in. */
export interface TableViewColumnOwner {
  columnChanged(): void;
  /** Only the width is another one. With another unit, other columns may be the ones to resize. */
  columnWidthChanged(unit: boolean): void;
  widthOf(column: WinTableViewColumn): number;
}

/**
 * A WinUI TableViewTextColumn, or with a `cellTemplate` a TableViewTemplateColumn. It shows nothing itself:
 * the table reads it.
 *
 * @summary A column of `win-table-view`: its header, its width, and which value of an item it shows.
 *
 * ```html
 * <win-table-view-column header="Name" binding="name" width="2*"></win-table-view-column>
 * <win-table-view-column header="Price" binding="price" width="auto"></win-table-view-column>
 * ```
 *
 * `cellTemplate` shows something else than the plain value. It gets the item and returns a text or an element:
 *
 * ```js
 * price.cellTemplate = (item) => item.price.toFixed(2);
 * ```
 */
export class WinTableViewColumn extends WinElement {
  static override styles = [
    WinElement.styles,
    css`
      :host {
        display: none !important;
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    header: { type: String, reflect: true },
    binding: { type: String, reflect: true },
    width: { reflect: true },
    minWidth: { type: Number, attribute: 'min-width', reflect: true },
    maxWidth: { type: Number, attribute: 'max-width', reflect: true },
    canResize: { attribute: 'no-resize', converter: inverted, reflect: true },
    canSort: { attribute: 'no-sort', converter: inverted, reflect: true },
    sortDirection: { type: String, attribute: 'sort-direction', reflect: true },
    sortCycle: { type: String, attribute: 'sort-cycle', reflect: true },
    sortMemberPath: { type: String, attribute: 'sort-member-path', reflect: true },
    customSortComparer: { attribute: false },
    cellTemplate: { attribute: false },
  };

  /** The `hidden` attribute takes the column out of the table (WinUI's Visibility). */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'hidden'];
  }

  /** The text of the header. */
  declare header: string | undefined;
  /** Which value of an item to show: the name of a property, or a path such as `address.city`. */
  declare binding: string | undefined;
  /** In pixels (default 120), `auto` for as wide as the content, or `*`, `2*` and so on for a share of what is left. When the user resizes the column, this becomes its new width in pixels. */
  declare width: string | number | undefined;
  /** The column gets no narrower than this. Default 20. */
  declare minWidth: number;
  /** The column gets no wider than this. No limit by default. */
  declare maxWidth: number | undefined;
  /** Whether the user can resize the column. Default true; the `no-resize` attribute turns it off. */
  declare canResize: boolean;
  /** Whether the user can sort by the column. Default true; the `no-sort` attribute turns it off. */
  declare canSort: boolean;
  /** `ascending` or `descending` when the table is sorted by this column, otherwise `none` (default). Set it to sort. */
  declare sortDirection: TableViewSortDirection | undefined;
  /** What each click on the header does in turn: `ascending-descending` (default), `descending-ascending`, or one of them with `-none` at the end, which goes back to the order of the items. */
  declare sortCycle: TableViewSortCycle | undefined;
  /** Which value to sort by, when it is not the one that shows. */
  declare sortMemberPath: string | undefined;
  /** Compares two items for sorting: less than 0 when the first comes first, more than 0 when the second does (WinUI's CustomSortComparer). */
  declare customSortComparer: ((a: any, b: any) => number) | undefined;
  /** What the cell of an item shows, instead of the plain value: a text, a new element, or a template of Lit (WinUI's CellTemplate). */
  declare cellTemplate: ((item: any) => TableViewCellContent) | undefined;

  #owner: TableViewColumnOwner | null = null;
  /** The width that the user has given it, and the one it had from the page before. */
  #resized: { width: string; before: ColumnWidth } | null = null;

  constructor() {
    super();
    this.header = undefined;
    this.binding = undefined;
    this.width = undefined;
    this.minWidth = 20;
    this.maxWidth = undefined;
    this.canResize = true;
    this.canSort = true;
    this.sortDirection = undefined;
    this.sortCycle = undefined;
    this.sortMemberPath = undefined;
    this.customSortComparer = undefined;
    this.cellTemplate = undefined;
  }

  /** How wide the column is now, in pixels. */
  get actualWidth(): number {
    return this.#owner?.widthOf(this) ?? 0;
  }

  /** @internal The width as the page has set it, whatever the user has made of it. */
  get widthAsWritten(): ColumnWidth {
    const resized = this.#resized;
    return resized && resized.width === this.width ? resized.before : parseWidth(this.width);
  }

  /** @internal */
  get widthNow(): ColumnWidth {
    return parseWidth(this.width);
  }

  /** @internal By the user. */
  resizeTo(to: number | 'auto'): void {
    const width = String(to);
    this.#resized = { width, before: this.widthAsWritten };
    this.width = width;
  }

  /** @internal Returns what gives it back the width that it has now. */
  rememberWidth(): () => void {
    const [width, resized] = [this.width, this.#resized];
    return () => {
      this.width = width;
      this.#resized = resized;
    };
  }

  /** @internal What it shows of an item, when it has no `cellTemplate`. */
  textOf(item: unknown): string {
    return String(valueAt(item, this.binding) ?? '');
  }

  /** @internal */
  get sortPath(): string | undefined {
    return this.sortMemberPath || this.binding;
  }

  /** @internal */
  place(owner: TableViewColumnOwner | null): void {
    this.#owner = owner;
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'hidden' && old !== value) this.#owner?.columnChanged();
  }

  protected override render(): unknown {
    return nothing;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.size === 1 && changed.has('width')) {
      this.#owner?.columnWidthChanged(parseWidth(changed.get('width') as string).unit !== parseWidth(this.width).unit);
    } else this.#owner?.columnChanged();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-table-view-column': WinTableViewColumn;
  }
}
