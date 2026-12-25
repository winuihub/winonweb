import { html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { inverted } from '../base/inverted.js';
import { ceilToDevicePixel, snapToDevicePixel } from '../base/layout-round.js';
import { tabStops } from '../base/tab-stops.js';
import { WinElement } from '../base/win-element.js';
import { clampTo, resolveWidths, type ColumnRoom } from './column-widths.js';
import { compareValues, sortItems, valueAt } from './sort-items.js';
import { tableViewStyles } from './table-view.styles.js';
import {
  WinTableViewColumn,
  type TableViewCellContent,
  type TableViewColumnOwner,
  type TableViewSortDirection,
} from './win-table-view-column.js';

export type TableViewDensity = 'standard' | 'compact' | 'comfortable';
export type TableViewGridLinesVisibility = 'all' | 'horizontal' | 'vertical' | 'none';
export type TableViewHeadersVisibility = 'column' | 'none';
export type TableViewSelectionMode = 'single' | 'none';

export interface TableViewSelectionChangedDetail {
  /** The selected item, or null. */
  item: any;
  previous: any;
  /** Its place among the rows as they are sorted now, or -1. */
  index: number;
}

export interface TableViewSortDetail {
  column: WinTableViewColumn;
  direction: TableViewSortDirection;
}

export interface TableViewColumnResizedDetail {
  column: WinTableViewColumn;
  /** In pixels. */
  width: number;
}

/** What a screen reader is told. `{0}` is the header of the column and `{1}` its width. */
export interface TableViewStrings {
  sortedAscending: string;
  sortedDescending: string;
  sortCleared: string;
  columnWidth: string;
}

/** WinUI's texts (TableView's Resources.resw). */
const STRINGS: TableViewStrings = {
  sortedAscending: 'Sorted by {0} ascending.',
  sortedDescending: 'Sorted by {0} descending.',
  sortCleared: 'Sorting cleared for {0}.',
  columnWidth: 'Column {0} width: {1} pixels.',
};

/** ResizeGripper's step for the arrow keys, and what Shift makes of it. */
const KEY_STEP = 8;
const SHIFT_TIMES = 4;
/** How far an arrow key scrolls sideways. */
const SCROLL_STEP = 48;

/** What takes the arrow keys itself. */
const EDITS = 'input:not([type="button"], [type="checkbox"], [type="submit"], [type="reset"]), select, textarea, [contenteditable]';

interface Resize {
  column: WinTableViewColumn;
  pointer: number | null;
  from: number;
  width: number;
  min: number;
  max: number;
  /** Gives every column that changed its width back. */
  undo: (() => void)[];
  now: number;
}

/**
 * A WinUI TableView: rows and columns of data, which can be sorted, with columns that can be resized.
 *
 * @summary A table of data with columns to sort and to resize, and a row to select. Matches WinUI's TableView.
 *
 * ```html
 * <win-table-view id="people" aria-label="People">
 *   <win-table-view-column header="Name" binding="name" width="*"></win-table-view-column>
 *   <win-table-view-column header="City" binding="address.city"></win-table-view-column>
 *   <win-table-view-column header="Age" binding="age" width="80"></win-table-view-column>
 * </win-table-view>
 * ```
 *
 * ```js
 * people.itemsSource = [{ name: 'Emma', address: { city: 'Oslo' }, age: 34 }];
 * ```
 *
 * The rows are the items of `itemsSource`, an array, and the columns say what to show of each. The table does
 * not see changes inside the array: set a new one, as in `people.itemsSource = [...people.itemsSource, item]`.
 * The selected item stays selected as long as it is in the array.
 *
 * It is as high as its rows. Give it a `height` or a `max-height`, and the rows scroll below the header.
 *
 * Clicking a header sorts by that column, and dragging the end of a header resizes it. A double click there
 * makes the column as wide as its content. Sorting leaves the array of the page as it is. To sort elsewhere,
 * such as on a server, take `sorting` and cancel it.
 *
 * The table is one stop for Tab, at its header. The arrow keys go along the headers and down to the rows.
 * Enter and Space sort, and Alt with Left or Right resizes. Among the rows, Up, Down, Home, End, Page Up and
 * Page Down select as they go, or with Ctrl do not. Right goes to the controls in a row, and Left comes back.
 * Give the table an `aria-label`.
 *
 * All rows are in the page, also those out of view: with many thousands of them, show a part at a time.
 *
 * @slot - `win-table-view-column` elements.
 * @slot empty - What to show in place of the rows when there are none (WinUI's EmptyTemplate).
 *
 * @csspart surface - The border around it all.
 * @csspart header - The band with the headers.
 * @csspart column-header - The header of a column.
 * @csspart body - What scrolls below the header.
 * @csspart row - A row.
 * @csspart cell - A cell.
 *
 * @cssprop [--win-table-view-row-background] - The background of the rows (WinUI's RowBackground).
 * @cssprop [--win-table-view-alternating-row-background] - The background of every second row (WinUI's AlternatingRowBackground).
 *
 * @fires {CustomEvent<TableViewSelectionChangedDetail>} selectionchanged - Another item is selected, or none; `detail` is `{ item, previous, index }`.
 * @fires {CustomEvent<TableViewSortDetail>} sorting - The table is about to be sorted; `detail` is `{ column, direction }`. Cancel it with `preventDefault()` to keep the order.
 * @fires {CustomEvent<TableViewSortDetail>} sorted - The table has been sorted; `detail` is `{ column, direction }`.
 * @fires {CustomEvent<TableViewColumnResizedDetail>} columnresized - The user has resized a column; `detail` is `{ column, width }`. This is the time to save the width.
 */
export class WinTableView extends WinElement implements TableViewColumnOwner {
  static override styles = [WinElement.styles, tableViewStyles];

  static override properties: PropertyDeclarations = {
    itemsSource: { attribute: false },
    selectedItem: { attribute: false },
    selectionMode: { type: String, attribute: 'selection-mode', reflect: true },
    headersVisibility: { type: String, attribute: 'headers-visibility', reflect: true },
    gridLinesVisibility: { type: String, attribute: 'grid-lines-visibility', reflect: true },
    density: { type: String, reflect: true },
    canUserResizeColumns: { attribute: 'no-resize', converter: inverted, reflect: true },
    canUserSortColumns: { attribute: 'no-sort', converter: inverted, reflect: true },
    disabled: { type: Boolean, reflect: true },
    strings: { attribute: false },
  };

  /** The items, one for each row. */
  declare itemsSource: readonly any[] | null | undefined;
  /** The selected item, or null. Set it to select one. */
  declare selectedItem: any;
  /** `single` (default) or `none`. */
  declare selectionMode: TableViewSelectionMode | undefined;
  /** `column` (default), or `none` for a table without headers. */
  declare headersVisibility: TableViewHeadersVisibility | undefined;
  /** The lines between the cells: `all` (default), `horizontal`, `vertical` or `none`. */
  declare gridLinesVisibility: TableViewGridLinesVisibility | undefined;
  /** How high the rows are: `standard` (default, 40), `compact` (30) or `comfortable` (48). */
  declare density: TableViewDensity | undefined;
  /** Whether the user can resize columns. Default true; the `no-resize` attribute turns it off. */
  declare canUserResizeColumns: boolean;
  /** Whether the user can sort. Default true; the `no-sort` attribute turns it off. */
  declare canUserSortColumns: boolean;
  /** The table takes no input. */
  declare disabled: boolean;
  /** What a screen reader is told after sorting and resizing, for another language: `sortedAscending`, `sortedDescending`, `sortCleared` and `columnWidth`. */
  declare strings: Partial<TableViewStrings> | undefined;

  /** The columns that show, and how wide they are. */
  #columns: WinTableViewColumn[] = [];
  #widths = new Map<WinTableViewColumn, number>();
  /** The widest cell of the `auto` columns. */
  #content = new Map<WinTableViewColumn, number>();
  #measured = false;

  /** The items as they show, and what they were sorted from and by. */
  #rows: readonly unknown[] = [];
  #sortedFrom: readonly unknown[] = [];
  #sort: WinTableViewColumn | null = null;

  /** The item that is selected as of the last update. */
  #selection: unknown = null;
  /** The one before, when that is still to be reported. */
  #before: { item: unknown } | null = null;

  /** What a `cellTemplate` has made. A new element for each update would lose its state. */
  #made = new WeakMap<object, Map<WinTableViewColumn, { by: unknown; content: TableViewCellContent }>>();

  /** Where Tab stops, and the column and the row that had focus last. */
  #stop: HTMLElement | null = null;
  #lastColumn: WinTableViewColumn | null = null;
  #lastRow: unknown = null;
  /** What had focus before an update. */
  #focused: { head: WinTableViewColumn } | { row: unknown; index: number } | null = null;

  #resize: Resize | null = null;
  #observer: ResizeObserver | null = null;

  constructor() {
    super();
    this.itemsSource = undefined;
    this.selectedItem = null;
    this.selectionMode = undefined;
    this.headersVisibility = undefined;
    this.gridLinesVisibility = undefined;
    this.density = undefined;
    this.canUserResizeColumns = true;
    this.canUserSortColumns = true;
    this.disabled = false;
    this.strings = undefined;
    this.internals.role = 'grid';
  }

  // --- For the page ----------------------------------------------------------------------------

  /** The columns, in order, hidden ones too. */
  get columns(): WinTableViewColumn[] {
    return [...this.children].filter((el): el is WinTableViewColumn => el instanceof WinTableViewColumn);
  }

  /** The items in the order in which they show. */
  get sortedItems(): any[] {
    return [...this.#rows];
  }

  /** The place of the selected item among the rows as they are sorted, or -1. */
  get selectedIndex(): number {
    return this.#isSelected(this.selectedItem) ? this.#rows.indexOf(this.selectedItem) : -1;
  }

  /** Select the row at this place, as the rows are sorted. */
  select(index: number): void {
    if (this.#selects && index >= 0 && index < this.#rows.length) this.selectedItem = this.#rows[index];
  }

  /** Select nothing. */
  deselectAll(): void {
    this.selectedItem = null;
  }

  /** Sort by a column, or with `none` go back to the order of the items. Returns whether it did: `sorting` can be cancelled. */
  sortByColumn(column: WinTableViewColumn, direction: TableViewSortDirection): boolean {
    if (!this.columns.includes(column) || !(column.sortPath || column.customSortComparer)) return false;
    const detail = { column, direction };
    if (!this.#emit('sorting', detail, true)) return false;
    for (const other of this.columns) other.sortDirection = other === column && direction !== 'none' ? direction : undefined;
    this.requestUpdate();
    this.#emit('sorted', detail);
    const text = direction === 'none' ? 'sortCleared' : direction === 'ascending' ? 'sortedAscending' : 'sortedDescending';
    this.#announce(text, column);
    return true;
  }

  /** Sort by a column as a click on its header does, following its `sortCycle`. */
  toggleSortDirection(column: WinTableViewColumn): boolean {
    const cycle = column.sortCycle ?? '';
    const [first, second] = cycle.startsWith('descending') ? (['descending', 'ascending'] as const) : (['ascending', 'descending'] as const);
    const now = column.sortDirection;
    const last = cycle.endsWith('-none') ? 'none' : first;
    return this.sortByColumn(column, now === first ? second : now === second ? last : first);
  }

  /** Go back to the order of the items. */
  clearSort(): boolean {
    return !!this.#sort && this.sortByColumn(this.#sort, 'none');
  }

  /** Focus where Tab stops: a header, or a row when there are no headers to use. */
  override focus(options?: FocusOptions): void {
    this.#stop?.focus(options);
  }

  // --- For the columns -------------------------------------------------------------------------

  /** @internal */
  columnChanged(): void {
    this.#measured = false;
    this.requestUpdate();
  }

  /** @internal While a column is resized this is all that happens, which keeps up with many rows. */
  columnWidthChanged(unit: boolean): void {
    if (unit || !this.hasUpdated) this.requestUpdate();
    else this.#layout();
  }

  /** @internal */
  widthOf(column: WinTableViewColumn): number {
    return this.#widths.get(column) ?? 0;
  }

  // --- Updating --------------------------------------------------------------------------------

  get #selects(): boolean {
    return this.selectionMode !== 'none';
  }

  #isSelected(item: unknown): boolean {
    return item !== null && item !== undefined && this.#selects && item === this.selectedItem;
  }

  #sortable(column: WinTableViewColumn): boolean {
    return this.canUserSortColumns && column.canSort && !!(column.sortPath || column.customSortComparer);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this.#rememberFocus();

    const all = this.columns;
    for (const column of this.#widths.keys()) if (!all.includes(column)) column.place(null);
    for (const column of all) column.place(this);
    this.#columns = all.filter((column) => !column.hidden);
    if (changed.has('itemsSource')) {
      this.#made = new WeakMap();
      this.#content.clear();
    }
    if (['itemsSource', 'density', 'headersVisibility', 'canUserSortColumns'].some((name) => changed.has(name))) this.#measured = false;

    this.#sortRows(all);
    this.#checkSelection(changed);
    this.setState('enabled', !this.disabled);
  }

  /** Whichever column has most recently been told to sort does. */
  #sortRows(all: WinTableViewColumn[]): void {
    const wanted = all.filter((column) => column.sortDirection === 'ascending' || column.sortDirection === 'descending');
    const by = wanted.find((column) => column !== this.#sort) ?? wanted[0] ?? null;
    for (const column of wanted) if (column !== by) column.sortDirection = undefined;
    this.#sort = by;

    const items = Array.isArray(this.itemsSource) ? this.itemsSource : [...(this.itemsSource ?? [])];
    const key = [items, by, by?.sortDirection, by?.sortPath, by?.customSortComparer];
    if (key.length === this.#sortedFrom.length && key.every((part, i) => part === this.#sortedFrom[i])) return;
    this.#sortedFrom = key;
    const path = by?.sortPath;
    const compare = by?.customSortComparer ?? ((a: unknown, b: unknown) => compareValues(valueAt(a, path), valueAt(b, path)));
    this.#rows = by ? sortItems(items, compare, by.sortDirection === 'descending') : [...items];
  }

  #checkSelection(changed: PropertyValues): void {
    this.selectedItem ??= null;
    const item = this.selectedItem;
    // One that is not there is forgotten, but may be set before the items are.
    if (item !== null && !this.#rows.includes(item) && (this.#rows.length || item === this.#selection)) this.selectedItem = null;
    const now = this.#isSelected(this.selectedItem) && this.#rows.includes(this.selectedItem) ? this.selectedItem : null;
    if (now !== this.#selection) {
      if (this.hasUpdated) this.#before ??= { item: this.#selection };
      this.#selection = now;
      if (now !== null) this.#lastRow = now;
    }
    if (changed.has('selectionMode') && !this.#selects) this.selectedItem = null;
  }

  override render(): TemplateResult {
    const columns = this.#columns;
    const headers = this.headersVisibility !== 'none';
    // Items can be equal, and what repeat() keeps apart by must not be.
    const seen = new Set<unknown>();
    const keys = this.#rows.map((item, i) => (typeof item !== 'object' || item === null || seen.has(item) ? `#${i}` : (seen.add(item), item)));
    return html`<div
        part="surface"
        class="surface"
        role="presentation"
        @pointerdown=${this.#onPressed}
        @focusin=${this.#onFocusIn}
        @focusout=${this.#onFocusOut}
        @keydown=${this.#onKeyDown}
        @keyup=${this.#onKeyUp}
      >
        ${headers
          ? html`<div part="header" class="header" role="rowgroup">
              <div class="header-scroller" role="presentation" @scroll=${this.#onHeaderScroll}>
                <div class="header-row" role="row" aria-rowindex="1">${repeat(columns, (column) => column, this.#renderHead)}</div>
              </div>
            </div>`
          : nothing}
        <div part="body" class="body" role="rowgroup" tabindex="-1" @scroll=${this.#onScroll}>
          <div class="rows" role="presentation" @click=${this.#onRowClick}>
            ${repeat(this.#rows, (_, i) => keys[i], (item, i) => this.#renderRow(item, i, headers))}
          </div>
          <div class="empty" role="row" ?hidden=${this.#rows.length > 0}>
            <div role="gridcell"><slot name="empty"></slot></div>
          </div>
        </div>
      </div>
      <div class="live" aria-live="polite"></div>
      <slot hidden @slotchange=${this.#onColumns}></slot>`;
  }

  readonly #renderHead = (column: WinTableViewColumn, i: number): TemplateResult => {
    const sortable = this.#sortable(column);
    const direction = column === this.#sort ? column.sortDirection! : 'none';
    const resizes = this.#resizes(column);
    return html`<div
      part="column-header"
      class="head ${sortable ? 'sortable' : ''}"
      role="columnheader"
      tabindex="-1"
      aria-colindex=${i + 1}
      aria-sort=${sortable || direction !== 'none' ? direction : nothing}
      aria-keyshortcuts=${resizes ? 'Alt+ArrowLeft Alt+ArrowRight' : nothing}
      aria-disabled=${this.disabled ? 'true' : nothing}
      @click=${() => this.#onHeadClick(column)}
    >
      <span class="text" dir="auto">${column.header ?? ''}</span>
      ${direction === 'none'
        ? nothing
        : html`<span class="sort" aria-hidden="true">${direction === 'ascending' ? '\uE96D' : '\uE96E'}</span>`}
      <span class="line"></span>
      ${resizes
        ? html`<span
            class="gripper"
            @click=${(e: Event) => e.stopPropagation()}
            @dblclick=${(e: Event) => this.#onFit(e, column)}
            @pointerdown=${(e: PointerEvent) => this.#onGripDown(e, column)}
            @pointermove=${this.#onGripMove}
            @pointerup=${this.#onGripEnd}
            @lostpointercapture=${this.#onGripEnd}
          ></span>`
        : nothing}
      <span class="focus-ring"></span>
    </div>`;
  };

  #renderRow(item: unknown, i: number, headers: boolean): TemplateResult {
    const selected = this.#isSelected(item);
    return html`<div
      part="row"
      class="row ${selected ? 'selected' : ''} ${i % 2 ? 'alternate' : ''}"
      role="row"
      tabindex="-1"
      aria-rowindex=${i + (headers ? 2 : 1)}
      aria-selected=${this.#selects ? String(selected) : nothing}
      aria-disabled=${this.disabled ? 'true' : nothing}
    >
      ${this.#columns.map((column, n) => this.#renderCell(item, column, n))}
      <span class="indicator"></span>
      <span class="focus-ring"></span>
    </div>`;
  }

  #renderCell(item: unknown, column: WinTableViewColumn, n: number): TemplateResult {
    const content = column.cellTemplate ? this.#make(item, column) : column.textOf(item);
    const isText = typeof content !== 'object' || content === null;
    return html`<div part="cell" class="cell" role="gridcell" aria-colindex=${n + 1}
      >${isText ? html`<span class="text" dir="auto">${content ?? ''}</span>` : content}</div
    >`;
  }

  #make(item: unknown, column: WinTableViewColumn): TableViewCellContent {
    const by = column.cellTemplate!;
    if (typeof item !== 'object' || item === null) return by(item);
    let made = this.#made.get(item);
    if (!made) this.#made.set(item, (made = new Map()));
    const before = made.get(column);
    if (before?.by === by) return before.content;
    const content = by(item);
    // Only an element has a state of its own to keep.
    if (content instanceof Node && !(content instanceof DocumentFragment)) made.set(column, { by, content });
    return content;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.internals.ariaRowCount = String(this.#rows.length + (this.headersVisibility === 'none' ? 0 : 1));
    this.internals.ariaColCount = String(this.#columns.length);
    this.internals.ariaDisabled = this.disabled ? 'true' : null;
    this.#layout();
    this.#restoreFocus();
    this.#placeStop();
    if (!this.#before) return;
    const previous = this.#before.item;
    this.#before = null;
    if (previous === this.#selection) return;
    this.#emit('selectionchanged', { item: this.#selection, previous, index: this.selectedIndex });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.#observe();
    document.fonts?.addEventListener('loadingdone', this.#onFonts);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    document.fonts?.removeEventListener('loadingdone', this.#onFonts);
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.#observe();
  }

  #observe(): void {
    this.#observer ??= new ResizeObserver(() => this.#layout());
    this.#observer.observe(this.#body);
    this.#observer.observe(this.#find('.rows'));
  }

  readonly #onFonts = (): void => {
    this.#measured = false;
    this.#layout();
  };

  readonly #onColumns = (): void => {
    this.#measured = false;
    this.requestUpdate();
  };

  #emit(name: 'selectionchanged' | 'sorting' | 'sorted' | 'columnresized', detail: unknown, cancelable = false): boolean {
    return this.dispatchEvent(new CustomEvent(name, { detail, cancelable }));
  }

  /** A screen reader does not notice when the same text is set again, so that it is another element. */
  #announce(text: keyof TableViewStrings, column: WinTableViewColumn): void {
    const live = this.renderRoot.querySelector('.live');
    if (!live) return;
    const line = document.createElement('span');
    line.textContent = (this.strings?.[text] ?? STRINGS[text])
      .replace('{0}', column.header ?? '')
      .replace('{1}', String(Math.round(this.widthOf(column))));
    live.replaceChildren(line);
  }

  // --- Widths ----------------------------------------------------------------------------------

  #find(selector: string): HTMLElement {
    return this.renderRoot.querySelector<HTMLElement>(selector)!;
  }

  get #body(): HTMLElement {
    return this.#find('.body');
  }

  get #heads(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('.head')];
  }

  #layout(): void {
    const body = this.#body;
    if (!body || !this.isConnected) return;
    this.#measure();
    const rooms = this.#columns.map((column): ColumnRoom => ({ ...this.#limits(column), width: this.#width(column), content: this.#content.get(column) ?? 0 }));
    const widths = resolveWidths(rooms, body.clientWidth, snapToDevicePixel);
    this.#widths = new Map(this.#columns.map((column, i) => [column, widths[i]!]));
    const surface = this.#find('.surface');
    const columns = widths.map((width) => `${width}px`).join(' ') || 'none';
    for (const grid of surface.querySelectorAll<HTMLElement>('.header-row, .rows')) grid.style.gridTemplateColumns = columns;
    surface.style.setProperty('--_bar', `${body.offsetWidth - body.clientWidth}px`);
    const total = widths.reduce((sum, width) => sum + width, 0);
    this.setState('fills-width', total > body.clientWidth - 0.5);
    this.setState('fills-height', this.#find('.rows').offsetHeight > body.clientHeight - 0.5);
  }

  #width(column: WinTableViewColumn): ColumnRoom['width'] {
    return column.widthNow;
  }

  #limits(column: WinTableViewColumn): { min: number; max: number } {
    const finite = (value: number | null | undefined, other: number) => (typeof value === 'number' && value >= 0 ? value : other);
    const min = finite(column.minWidth, 20);
    return { min, max: Math.max(min, finite(column.maxWidth, Infinity)) };
  }

  /** How wide the content of the `auto` columns is. They do not get narrower until there are other items. */
  #measure(): void {
    const auto = this.#columns.flatMap((column, i) => (this.#width(column).unit === 'auto' ? [i] : []));
    if (this.#measured && auto.every((i) => this.#content.has(this.#columns[i]!))) return;
    this.#measured = true;
    if (!auto.length) return;
    const surface = this.#find('.surface');
    surface.classList.add('measuring');
    const rows = [...surface.querySelectorAll('.header-row, .row')];
    const widest = auto.map((i) =>
      rows.reduce((most, row) => Math.max(most, row.children[i]?.getBoundingClientRect().width ?? 0), 0),
    );
    surface.classList.remove('measuring');
    auto.forEach((i, n) => {
      const column = this.#columns[i]!;
      this.#content.set(column, Math.max(this.#content.get(column) ?? 0, ceilToDevicePixel(widest[n]!)));
    });
  }

  // --- Resizing --------------------------------------------------------------------------------

  #isStar(column: WinTableViewColumn): boolean {
    return this.#width(column).unit === 'star';
  }

  /** Whether a column after this one can give and take room. */
  #trades(after: number): WinTableViewColumn[] {
    return this.#columns.slice(after + 1).filter((column) => {
      const { min, max } = this.#limits(column);
      return this.#isStar(column) && column.canResize && max > min;
    });
  }

  /** A star column can only be resized when there is another after it to trade with. */
  #resizes(column: WinTableViewColumn): boolean {
    const { min, max } = this.#limits(column);
    if (this.disabled || !this.canUserResizeColumns || !column.canResize || max <= min) return false;
    return !this.#isStar(column) || this.#trades(this.#columns.indexOf(column)).length > 0;
  }

  /** From here `#resizeBy` can move the end of the column. */
  #startResize(column: WinTableViewColumn, pointer: number | null, from: number): Resize {
    const at = this.#columns.indexOf(column);
    const trades = this.#trades(at);
    const { min, max } = this.#limits(column);
    // Where stars share the room, the table does not get wider than it is.
    const shares = this.#columns.some((other) => this.#isStar(other) || other.widthAsWritten.unit === 'star');
    const others = this.#columns.reduce(
      (sum, other) => sum + (other === column ? 0 : trades.includes(other) ? this.#limits(other).min : this.widthOf(other)),
      0,
    );
    const most = shares ? Math.min(max, this.#body.clientWidth - others) : max;
    const width = this.widthOf(column);
    const undo = [column.rememberWidth()];
    // The ones before it stay as they are.
    for (const other of this.#columns.slice(0, at))
      if (this.#isStar(other)) {
        undo.push(other.rememberWidth());
        other.resizeTo(this.widthOf(other));
      }
    return { column, pointer, from, width, min, max: Math.max(min, most), undo, now: width };
  }

  #resizeBy(resize: Resize, by: number): void {
    const width = clampTo(resize.width + by, resize.min, resize.max);
    if (width === resize.now) return;
    resize.now = width;
    resize.column.resizeTo(width);
    this.#layout();
  }

  #endResize(resize: Resize): void {
    if (resize.now === resize.width) {
      for (const undo of resize.undo) undo();
      return;
    }
    this.#announceWidth(resize.column);
  }

  #announceWidth(column: WinTableViewColumn): void {
    this.#layout();
    this.#announce('columnWidth', column);
    this.#emit('columnresized', { column, width: this.widthOf(column) });
  }

  get #rtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  #onGripDown(e: PointerEvent, column: WinTableViewColumn): void {
    if (e.button !== 0 || this.#resize) return;
    // Neither a press of the header nor a selection of text.
    e.preventDefault();
    const gripper = e.currentTarget as HTMLElement;
    this.#resize = this.#startResize(column, e.pointerId, e.clientX);
    try {
      gripper.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is gone already.
    }
    gripper.classList.add('dragging');
    window.addEventListener('keydown', this.#onEscape, { capture: true });
  }

  readonly #onGripMove = (e: PointerEvent): void => {
    const resize = this.#resize;
    if (resize?.pointer === e.pointerId) this.#resizeBy(resize, (e.clientX - resize.from) * (this.#rtl ? -1 : 1));
  };

  readonly #onGripEnd = (e: PointerEvent): void => {
    if (this.#resize?.pointer === e.pointerId) this.#stopResize(false);
  };

  readonly #onEscape = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    this.#stopResize(true);
  };

  #stopResize(cancel: boolean): void {
    const resize = this.#resize;
    if (!resize) return;
    this.#resize = null;
    window.removeEventListener('keydown', this.#onEscape, { capture: true });
    this.renderRoot.querySelector('.gripper.dragging')?.classList.remove('dragging');
    if (cancel) for (const undo of resize.undo) undo();
    else this.#endResize(resize);
  }

  #onFit(e: Event, column: WinTableViewColumn): void {
    e.stopPropagation();
    const before = this.widthOf(column);
    const { undo } = this.#startResize(column, null, 0);
    this.#content.delete(column);
    column.resizeTo('auto');
    this.#measured = false;
    this.#layout();
    if (this.widthOf(column) !== before) this.#announceWidth(column);
    else for (const back of undo) back();
  }

  #resizeByKey(column: WinTableViewColumn, e: KeyboardEvent): void {
    if (!this.#resizes(column) || this.#resize) return;
    const resize = this.#startResize(column, null, 0);
    const towards = (e.key === 'ArrowRight') === !this.#rtl ? 1 : -1;
    this.#resizeBy(resize, towards * KEY_STEP * (e.shiftKey ? SHIFT_TIMES : 1));
    this.#endResize(resize);
  }

  // --- Scrolling -------------------------------------------------------------------------------

  readonly #onScroll = (): void => {
    const header = this.renderRoot.querySelector('.header-scroller');
    if (header) header.scrollLeft = this.#body.scrollLeft;
  };

  /** The browser has scrolled the header to one that got focus. */
  readonly #onHeaderScroll = (e: Event): void => {
    this.#body.scrollLeft = (e.currentTarget as HTMLElement).scrollLeft;
  };

  /**
   * Shows the focused row: at the top, at the bottom, or wherever it is nearest. The rows around it get
   * their real height only when they are in view, so the next frames look again.
   */
  #reveal(row: HTMLElement, where: 'top' | 'bottom' | 'nearest' = 'nearest', frames = 3): void {
    const body = this.#body;
    const view = body.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    const above = box.top - (view.top + body.clientTop);
    const below = box.bottom - (view.top + body.clientTop + body.clientHeight);
    if (where === 'top' || (where === 'nearest' && above < 0)) body.scrollTop += above;
    else if (where === 'bottom' || below > 0) body.scrollTop += below;
    if (!frames) return;
    requestAnimationFrame(() => {
      if ((this.renderRoot as ShadowRoot).activeElement === row) this.#reveal(row, where, frames - 1);
    });
  }

  #inView(row: HTMLElement | undefined): boolean {
    if (!row) return false;
    const body = this.#body;
    const top = body.getBoundingClientRect().top + body.clientTop;
    const box = row.getBoundingClientRect();
    return box.top > top - 1 && box.bottom < top + body.clientHeight + 1;
  }

  /** The first and the last row that show whole. */
  #edges(): [number, number] {
    const rows = this.#rowElements;
    const first = rows.findIndex((row) => this.#inView(row));
    let last = first;
    while (last >= 0 && this.#inView(rows[last + 1])) last++;
    return [first, last];
  }

  // --- Focus -----------------------------------------------------------------------------------

  get #rowElements(): HTMLElement[] {
    return [...this.#find('.rows').children] as HTMLElement[];
  }

  /** The headers that do something. */
  #actionable(): HTMLElement[] {
    if (this.disabled) return [];
    const heads = this.#heads;
    return this.#columns.flatMap((column, i) => (heads[i] && (this.#sortable(column) || this.#resizes(column)) ? [heads[i]!] : []));
  }

  /** One header is where Tab stops, or a row when no header does anything, or while a row has focus. */
  #placeStop(): void {
    const active = (this.renderRoot as ShadowRoot).activeElement;
    const row = active?.closest<HTMLElement>('.row');
    const heads = this.#actionable();
    const last = this.#lastColumn ? this.#heads[this.#columns.indexOf(this.#lastColumn)] : undefined;
    let stop = row ?? (last && heads.includes(last) ? last : heads[0]) ?? null;
    if (!stop && !this.disabled) {
      const rows = this.#rowElements;
      stop = rows[this.#rows.indexOf(this.#lastRow)] ?? rows[0] ?? null;
    }
    if (stop === this.#stop && stop?.tabIndex === 0) return;
    this.#stop?.setAttribute('tabindex', '-1');
    stop?.setAttribute('tabindex', '0');
    this.#stop = stop;
  }

  readonly #onFocusIn = (e: Event): void => {
    const target = e.target as HTMLElement;
    const head = this.#heads.indexOf(target);
    if (head >= 0) this.#lastColumn = this.#columns[head] ?? null;
    const row = target.closest?.('.row');
    if (row) this.#lastRow = this.#rows[this.#rowElements.indexOf(row as HTMLElement)] ?? null;
    this.#placeStop();
  };

  readonly #onFocusOut = (): void => {
    // Not while the browser looks for the next stop.
    queueMicrotask(() => {
      if (this.hasUpdated && !this.isUpdatePending) this.#placeStop();
    });
  };

  #rememberFocus(): void {
    const active = this.hasUpdated ? (this.renderRoot as ShadowRoot).activeElement : null;
    const head = active ? this.#heads.indexOf(active as HTMLElement) : -1;
    const index = active?.classList.contains('row') ? this.#rowElements.indexOf(active as HTMLElement) : -1;
    this.#focused = head >= 0 ? { head: this.#columns[head]! } : index >= 0 ? { row: this.#rows[index], index } : null;
  }

  /** A row that is moved loses focus, and one that is taken out leaves it to the one in its place. */
  #restoreFocus(): void {
    const focused = this.#focused;
    this.#focused = null;
    if (!focused || (this.renderRoot as ShadowRoot).activeElement) return;
    if ('head' in focused) {
      const head = this.#heads[this.#columns.indexOf(focused.head)];
      (head ?? this.#actionable()[0])?.focus({ preventScroll: true });
      return;
    }
    const rows = this.#rowElements;
    const now = this.#rows.indexOf(focused.row);
    rows[now >= 0 ? now : Math.min(focused.index, rows.length - 1)]?.focus({ preventScroll: true });
  }

  #focusRow(index: number, where?: 'top' | 'bottom'): void {
    const row = this.#rowElements[index];
    if (!row) return;
    row.focus({ preventScroll: true });
    this.#reveal(row, where);
  }

  // --- Pointer ---------------------------------------------------------------------------------

  /** The control of the page that an event comes from, if it does. */
  #controlOf(e: Event): HTMLElement | null {
    const path = e.composedPath();
    const cell = path.findIndex((node) => node instanceof HTMLElement && node.classList.contains('cell') && node.getRootNode() === this.renderRoot);
    if (cell < 0) return null;
    const isControl = (node: EventTarget): node is HTMLElement =>
      node instanceof HTMLElement && (node.tabIndex >= 0 || node.matches('label, a[href], button, input, select, textarea'));
    return path.slice(0, cell).find(isControl) ?? null;
  }

  readonly #onPressed = (e: Event): void => {
    this.setState('control-pressed', !!this.#controlOf(e));
  };

  #onHeadClick(column: WinTableViewColumn): void {
    if (!this.disabled && this.#sortable(column)) this.toggleSortDirection(column);
  }

  readonly #onRowClick = (e: MouseEvent): void => {
    if (this.disabled || !this.#selects || this.#controlOf(e)) return;
    const row = (e.target as Element).closest('.row') as HTMLElement | null;
    const index = row ? this.#rowElements.indexOf(row) : -1;
    if (index < 0) return;
    this.#choose(index, e.ctrlKey || e.metaKey);
  };

  /** Selects a row; `toggle` takes the selection away from the one that has it. */
  #choose(index: number, toggle = false): void {
    if (!this.#selects) return;
    const item = this.#rows[index] ?? null;
    this.selectedItem = toggle && this.#isSelected(item) ? null : item;
  }

  // --- Keyboard --------------------------------------------------------------------------------

  readonly #onKeyDown = (e: KeyboardEvent): void => {
    if (this.disabled || e.defaultPrevented) return;
    const target = e.target as HTMLElement;
    const head = this.#heads.indexOf(target);
    const row = target.closest('.row') as HTMLElement | null;
    const done = head >= 0 ? this.#headKey(e, head) : row && target === row ? this.#rowKey(e, this.#rowElements.indexOf(row)) : row ? this.#controlKey(e, row) : false;
    if (!done) return;
    e.preventDefault();
    e.stopPropagation();
  };

  readonly #onKeyUp = (e: KeyboardEvent): void => {
    const column = this.#columns[this.#heads.indexOf(e.target as HTMLElement)];
    if (e.key === ' ' && column && !this.disabled) this.#onHeadClick(column);
  };

  #headKey(e: KeyboardEvent, at: number): boolean {
    const column = this.#columns[at]!;
    const sideways = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    if (e.altKey) {
      if (!sideways || !this.#resizes(column)) return false;
      this.#resizeByKey(column, e);
      return true;
    }
    if (e.key === 'Enter') {
      if (!e.repeat) this.#onHeadClick(column);
      return this.#sortable(column);
    }
    if (e.key === ' ') return true;
    if (e.key === 'ArrowDown') return this.#enterRows(!e.ctrlKey);
    if (e.ctrlKey || e.metaKey || e.shiftKey) return false;

    const heads = this.#actionable();
    const now = heads.indexOf(this.#heads[at]!);
    let to: number;
    if (sideways) to = now + ((e.key === 'ArrowRight') === !this.#rtl ? 1 : -1);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = heads.length - 1;
    else return false;
    heads[to]?.focus();
    return true;
  }

  /** From the header: to the row that was last used, or else the first one in view. */
  #enterRows(select: boolean): boolean {
    const rows = this.#rowElements;
    if (!rows.length) return false;
    const last = this.#rows.indexOf(this.#lastRow);
    const known = last >= 0 && (this.#inView(rows[last]) || this.#isSelected(this.#lastRow));
    const index = known ? last : Math.max(0, this.#edges()[0]);
    this.#focusRow(index);
    if (select && (known || this.selectedIndex < 0)) this.#choose(index);
    return true;
  }

  #rowKey(e: KeyboardEvent, at: number): boolean {
    if (e.altKey) return false;
    const end = this.#rows.length - 1;
    let to = at;
    let where: 'top' | 'bottom' | undefined;
    switch (e.key) {
      case ' ':
        this.#choose(at, e.ctrlKey);
        return true;
      case 'ArrowLeft':
      case 'ArrowRight':
        return this.#sidewaysFromRow(at, (e.key === 'ArrowRight') === !this.#rtl);
      case 'ArrowUp':
        if (at === 0) {
          const heads = this.#actionable();
          const last = this.#lastColumn ? this.#heads[this.#columns.indexOf(this.#lastColumn)] : undefined;
          (last && heads.includes(last) ? last : heads[0])?.focus();
          return true;
        }
        to = at - 1;
        break;
      case 'ArrowDown':
        to = Math.min(at + 1, end);
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = end;
        break;
      case 'PageUp':
      case 'PageDown': {
        const [first, last] = this.#edges();
        const step = Math.max(1, last - first);
        if (e.key === 'PageDown') [to, where] = [last >= 0 && at < last ? last : Math.min(at + step, end), 'bottom'];
        else [to, where] = [first >= 0 && at > first ? first : Math.max(at - step, 0), 'top'];
        break;
      }
      default:
        return false;
    }
    if (to !== at) {
      this.#focusRow(to, where);
      if (!e.ctrlKey) this.#choose(to);
    }
    return true;
  }

  /** Right goes to the first control in the row. Without one, both keys scroll. */
  #sidewaysFromRow(at: number, forward: boolean): boolean {
    const first = forward ? tabStops(this.#rowElements[at]!)[0] : undefined;
    if (first) first.focus();
    else this.#body.scrollBy({ left: SCROLL_STEP * (forward ? 1 : -1) * (this.#rtl ? -1 : 1), behavior: 'instant' });
    return true;
  }

  /** In a control in a cell: Left and Right go on to the next one, and Left from the first and Escape back to the row. */
  #controlKey(e: KeyboardEvent, row: HTMLElement): boolean {
    if (e.key === 'Escape') {
      row.focus({ preventScroll: true });
      return true;
    }
    const inner = e.composedPath()[0];
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return false;
    if (inner instanceof Element && inner.matches(EDITS)) return false;
    const stops = tabStops(row);
    const at = stops.findIndex((stop) => stop === e.target || stop.contains(e.target as Node));
    const to = at + ((e.key === 'ArrowRight') === !this.#rtl ? 1 : -1);
    if (to < 0) row.focus({ preventScroll: true });
    else stops[to]?.focus();
    return true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-table-view': WinTableView;
  }
}
