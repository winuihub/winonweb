import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit';
import {
  addDays,
  addMonths,
  dayNumber,
  daysIn,
  formatDate,
  formatter,
  fromLocal,
  localeOf,
  parseDate,
  sameDay,
  toLocal,
  today,
  userFirstDayOfWeek,
  utc,
  weekday,
  type Ymd,
} from '../base/dates.js';
import { inverted } from '../base/inverted.js';
import { WinElement, WinFormElement } from '../base/win-element.js';
import { calendarViewStyles } from './calendar-view.styles.js';

/** Which view shows (WinUI CalendarViewDisplayMode). */
export type CalendarViewDisplayMode = 'month' | 'year' | 'decade';
/** How many dates can be selected (WinUI CalendarViewSelectionMode). */
export type CalendarViewSelectionMode = 'none' | 'single' | 'multiple';
/** A day of the week (WinUI DayOfWeek). */
export type CalendarDayOfWeek = 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';

const WEEKDAYS: readonly CalendarDayOfWeek[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
/** WinUI's default MinDate and MaxDate: a hundred years either side of today. */
const YEAR_SPAN = 100;
const ROWS = 6;
const PREVIOUS = '\uEDDB';
const NEXT = '\uEDDC';

const monthIndex = (d: Ymd): number => d.year * 12 + d.month;

interface Item {
  date: Ymd;
  text: string;
  label: string;
  group?: string;
  out: boolean;
  today: boolean;
  selected: boolean;
  blackout: boolean;
  empty: boolean;
}

/**
 * A WinUI CalendarView.
 *
 * @summary A month of days to pick dates from, with a year and a decade view to move fast. Dates are `YYYY-MM-DD`, as in `<input type="date">`; today is highlighted.
 *
 * The header button goes up from month to year to decade, and choosing a month or a year goes
 * back down. The arrows (and the mouse wheel, Page Up and Page Down) move by a month, a year or
 * a decade. In the grid, the arrow keys move by a day or a week, Home and End go to the first
 * and last day of the month, Ctrl+Up and Ctrl+Down change the view, and Enter or Space selects.
 * Choosing a selected date again deselects it.
 *
 * @csspart base - The calendar's border and background.
 * @csspart header - The month and year button.
 * @csspart previous - The button to the previous month, year or decade.
 * @csspart next - The button to the next month, year or decade.
 * @csspart day - A day (or a month, or a year).
 *
 * @fires input - The user selected or deselected a date.
 * @fires change - The user selected or deselected a date (WinUI SelectedDatesChanged).
 * @fires displaychanged - The view or the month it shows changed.
 */
export class WinCalendarView extends WinFormElement {
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = [WinElement.styles, calendarViewStyles];

  static override properties = {
    ...WinFormElement.properties,
    displayMode: { type: String, attribute: 'display-mode', reflect: true },
    selectionMode: { type: String, attribute: 'selection-mode', reflect: true },
    min: { type: String, reflect: true },
    max: { type: String, reflect: true },
    firstDayOfWeek: { type: String, attribute: 'first-day-of-week', reflect: true },
    todayHighlighted: { type: Boolean, attribute: 'no-today-highlight', reflect: true, converter: inverted },
    outOfScopeEnabled: { type: Boolean, attribute: 'no-out-of-scope', reflect: true, converter: inverted },
    groupLabelVisible: { type: Boolean, attribute: 'group-labels', reflect: true },
    label: { type: String, reflect: true },
    blackout: { attribute: false },
    _display: { state: true },
    _focus: { state: true },
    _pressed: { state: true },
  };

  /** `month` (days), `year` (months) or `decade` (years) (WinUI DisplayMode). */
  declare displayMode: CalendarViewDisplayMode;
  /** `single` (the default), `multiple` or `none` (WinUI SelectionMode). */
  declare selectionMode: CalendarViewSelectionMode;
  /** The first date it shows, `YYYY-MM-DD` (WinUI MinDate). Defaults to a hundred years ago. */
  declare min: string | undefined;
  /** The last date it shows, `YYYY-MM-DD` (WinUI MaxDate). Defaults to a hundred years ahead. */
  declare max: string | undefined;
  /** The first column, `sunday` to `saturday` (WinUI FirstDayOfWeek). Defaults to the user's. */
  declare firstDayOfWeek: CalendarDayOfWeek | undefined;
  /** Whether today stands out (WinUI IsTodayHighlighted). The attribute `no-today-highlight` turns it off. */
  declare todayHighlighted: boolean;
  /** Whether days of other months are dimmed (WinUI IsOutOfScopeEnabled). The attribute `no-out-of-scope` turns it off. */
  declare outOfScopeEnabled: boolean;
  /** Labels the first day of each month and the first month of each year (WinUI IsGroupLabelVisible). */
  declare groupLabelVisible: boolean;
  /** Accessible name of the calendar. */
  declare label: string | undefined;
  /**
   * Days that cannot be selected, struck through (WinUI CalendarViewDayItem.IsBlackout).
   * Called with each day shown, at local midnight.
   */
  declare blackout: ((date: Date) => boolean) | null;

  /** The first day of the month, year or decade shown. */
  declare _display: Ymd;
  /** The date of the item that has (or would have) the focus. */
  declare _focus: Ymd | null;
  declare _pressed: number | null;

  #selected: Ymd[] = [];
  #dirty = false;
  #focusAfterRender = false;
  #wheel = 0;
  #resize: ResizeObserver | undefined;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'value'];
  }

  constructor() {
    super();
    this.displayMode = 'month';
    this.selectionMode = 'single';
    this.todayHighlighted = true;
    this.outOfScopeEnabled = true;
    this.groupLabelVisible = false;
    this.blackout = null;
    const now = today();
    this._display = { year: now.year, month: now.month, day: 1 };
    this._focus = null;
    this._pressed = null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.internals.role = 'group';
    if (!this.#dirty) this.#showSelected();
    // Also when it is first shown: closed in a flyout, the names have no width.
    if (typeof ResizeObserver !== 'undefined') {
      this.#resize ??= new ResizeObserver(() => this.#layoutWeekdays());
      this.#resize.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#resize?.disconnect();
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'value' && old !== value && !this.#dirty) {
      this.#showSelected();
      this.requestUpdate();
    }
  }

  // --- Value --------------------------------------------------------------------------

  get #current(): Ymd[] {
    if (this.#dirty) return this.#selected;
    const attr = this.getAttribute('value') ?? '';
    return attr
      .split(/[\s,]+/)
      .map(parseDate)
      .filter((d): d is Ymd => !!d)
      .slice(0, this.selectionMode === 'multiple' ? undefined : 1);
  }

  /**
   * The selected date as `YYYY-MM-DD`, '' for none; with `selection-mode="multiple"`, the first.
   * The attribute is the one to start with (several, separated by commas or spaces).
   * @attr value
   */
  get value(): string {
    const d = this.#current[0];
    return d ? formatDate(d) : '';
  }
  set value(value: string) {
    const d = parseDate(value == null ? '' : String(value));
    this.#setSelected(d ? [d] : []);
  }

  /** The selected dates as `YYYY-MM-DD`, in the order they were selected (WinUI SelectedDates). */
  get selectedDates(): string[] {
    return this.#current.map(formatDate);
  }
  set selectedDates(dates: readonly (string | Date)[]) {
    const list = (dates ?? [])
      .map((d) => (d instanceof Date ? (Number.isNaN(d.getTime()) ? null : fromLocal(d)) : parseDate(d)))
      .filter((d): d is Ymd => !!d);
    this.#setSelected(list);
  }

  #setSelected(list: Ymd[]): void {
    const unique: Ymd[] = [];
    for (const d of list) if (!unique.some((u) => sameDay(u, d))) unique.push(d);
    this.#dirty = true;
    this.#selected = this.selectionMode === 'multiple' ? unique : unique.slice(0, 1);
    this.#showSelected();
    this.requestUpdate();
  }

  /** Show the month of the first selected date. */
  #showSelected(): void {
    const first = this.#current[0];
    if (first) this.#show(this.#clamp(first), false);
  }

  /** Show the month (or year, or decade) of this date (WinUI SetDisplayDate). */
  setDisplayDate(date: string | Date): void {
    const d = date instanceof Date ? fromLocal(date) : parseDate(date);
    if (d) this.#show(this.#clamp(d), false);
  }

  formResetCallback(): void {
    this.#dirty = false;
    this.#selected = [];
    this.#showSelected();
    this.requestUpdate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.selectedDates = state.split(',');
    else if (state instanceof FormData) this.selectedDates = state.getAll(this.name ?? '').map(String);
  }

  // --- Range --------------------------------------------------------------------------

  get #min(): Ymd {
    return parseDate(this.min) ?? { year: today().year - YEAR_SPAN, month: 0, day: 1 };
  }

  get #max(): Ymd {
    const max = parseDate(this.max) ?? { year: today().year + YEAR_SPAN, month: 11, day: 31 };
    return dayNumber(max) >= dayNumber(this.#min) ? max : this.#min;
  }

  #clamp(d: Ymd): Ymd {
    const n = dayNumber(d);
    if (n < dayNumber(this.#min)) return this.#min;
    if (n > dayNumber(this.#max)) return this.#max;
    return d;
  }

  #inRange(d: Ymd): boolean {
    const n = dayNumber(d);
    return n >= dayNumber(this.#min) && n <= dayNumber(this.#max);
  }

  get #mode(): CalendarViewDisplayMode {
    return this.displayMode === 'year' || this.displayMode === 'decade' ? this.displayMode : 'month';
  }

  get #firstDay(): number {
    const i = WEEKDAYS.indexOf(String(this.firstDayOfWeek ?? '').toLowerCase() as CalendarDayOfWeek);
    return i >= 0 ? i : userFirstDayOfWeek();
  }

  /** Make `d`'s scope the one shown, and the focus date. */
  #show(d: Ymd, announce = true): void {
    const mode = this.#mode;
    const display =
      mode === 'month'
        ? { year: d.year, month: d.month, day: 1 }
        : mode === 'year'
          ? { year: d.year, month: 0, day: 1 }
          : { year: Math.floor(d.year / 10) * 10, month: 0, day: 1 };
    const changed = !sameDay(display, this._display);
    this._display = display;
    this._focus = d;
    if (changed && announce) this.dispatchEvent(new Event('displaychanged', { bubbles: true, composed: true }));
  }

  // --- Items --------------------------------------------------------------------------

  #isBlackout(d: Ymd): boolean {
    if (!this.blackout) return false;
    try {
      return !!this.blackout(toLocal(d));
    } catch {
      return false;
    }
  }

  #days(): Item[] {
    const locale = localeOf(this);
    const first = this._display;
    const start = addDays(first, -((weekday(first) - this.#firstDay + 7) % 7));
    const now = today();
    const selected = this.#current;
    const long = formatter(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const groupFormat = formatter(locale, { month: 'short' });
    const items: Item[] = [];
    for (let i = 0; i < ROWS * 7; i++) {
      const date = addDays(start, i);
      const empty = !this.#inRange(date);
      items.push({
        date,
        text: String(date.day),
        label: long.format(utc(date)),
        group: this.groupLabelVisible && date.day === 1 ? groupFormat.format(utc(date)) : undefined,
        out: date.month !== first.month || date.year !== first.year,
        today: this.todayHighlighted && sameDay(date, now),
        selected: selected.some((s) => sameDay(s, date)),
        blackout: !empty && this.#isBlackout(date),
        empty,
      });
    }
    return items;
  }

  #months(): Item[] {
    const locale = localeOf(this);
    const year = this._display.year;
    const min = monthIndex(this.#min);
    const max = monthIndex(this.#max);
    // Rows of four, counted from the first month the calendar has.
    const startIndex = year * 12 - (((year * 12 - min) % 4) + 4) % 4;
    const now = today();
    const short = formatter(locale, { month: 'short' });
    const long = formatter(locale, { month: 'long', year: 'numeric' });
    const items: Item[] = [];
    for (let i = 0; i < 16; i++) {
      const index = startIndex + i;
      const date = { year: Math.floor(index / 12), month: index % 12, day: 1 };
      items.push({
        date,
        text: short.format(utc(date)),
        label: long.format(utc(date)),
        group: this.groupLabelVisible && date.month === 0 ? String(date.year) : undefined,
        out: date.year !== year,
        today: this.todayHighlighted && date.year === now.year && date.month === now.month,
        selected: false,
        blackout: false,
        empty: index < min || index > max,
      });
    }
    return items;
  }

  #years(): Item[] {
    const decade = this._display.year;
    const min = this.#min.year;
    const max = this.#max.year;
    const start = decade - (((decade - min) % 4) + 4) % 4;
    const now = today();
    const items: Item[] = [];
    for (let i = 0; i < 16; i++) {
      const year = start + i;
      const date = { year, month: 0, day: 1 };
      items.push({
        date,
        text: String(year),
        label: String(year),
        out: year < decade || year > decade + 9,
        today: this.todayHighlighted && year === now.year,
        selected: false,
        blackout: false,
        empty: year < min || year > max,
      });
    }
    return items;
  }

  get #items(): Item[] {
    const mode = this.#mode;
    return mode === 'month' ? this.#days() : mode === 'year' ? this.#months() : this.#years();
  }

  /** Whether an item stands for the focus date in the current view. */
  #matches(item: Item, d: Ymd): boolean {
    const mode = this.#mode;
    if (mode === 'month') return sameDay(item.date, d);
    if (mode === 'year') return item.date.year === d.year && item.date.month === d.month;
    return item.date.year === d.year;
  }

  /**
   * The date that takes the focus with an item. A month keeps the day the focus had, and a
   * year the day and the month (WinUI CopyDate), so that going back down returns to them.
   */
  #focusDate(item: Item): Ymd {
    const { year, month, day } = item.date;
    const had = this._focus ?? this._display;
    const mode = this.#mode;
    if (mode === 'month') return { year, month, day };
    const m = mode === 'year' ? month : had.month;
    return this.#clamp({ year, month: m, day: Math.min(had.day, daysIn(year, m)) });
  }

  /** The item that takes Tab: the focus date's, else the selected, else today's, else the scope's first. */
  #tabIndex(items: Item[]): number {
    const candidates = [this._focus, this.#current[0], today()];
    for (const c of candidates) {
      if (!c) continue;
      const i = items.findIndex((it) => !it.empty && (!it.out || c === this._focus) && this.#matches(it, c));
      if (i >= 0) return i;
    }
    const i = items.findIndex((it) => !it.empty && !it.out);
    return i >= 0 ? i : Math.max(0, items.findIndex((it) => !it.empty));
  }

  // --- Header -------------------------------------------------------------------------

  get #heading(): string {
    const locale = localeOf(this);
    const d = this._display;
    const mode = this.#mode;
    if (mode === 'month') return formatter(locale, { month: 'long', year: 'numeric' }).format(utc(d));
    const year = formatter(locale, { year: 'numeric' });
    if (mode === 'year') return year.format(utc(d));
    return `${year.format(utc(d))} - ${year.format(utc({ year: d.year + 9, month: 0, day: 1 }))}`;
  }

  /** The first and last date of the scope shown. */
  get #scope(): [Ymd, Ymd] {
    const d = this._display;
    const mode = this.#mode;
    if (mode === 'month') return [d, { ...d, day: daysIn(d.year, d.month) }];
    if (mode === 'year') return [d, { year: d.year, month: 11, day: 31 }];
    return [d, { year: d.year + 9, month: 11, day: 31 }];
  }

  get #canGoBack(): boolean {
    return dayNumber(this.#scope[0]) > dayNumber(this.#min);
  }

  get #canGoOn(): boolean {
    return dayNumber(this.#scope[1]) < dayNumber(this.#max);
  }

  /** Move the scope by `n` months, years or decades, keeping the focus date's place in it. */
  #page(n: number, focus = false): void {
    const mode = this.#mode;
    const from = this._focus && this.#isShown(this._focus) ? this._focus : this._display;
    let to: Ymd;
    if (mode === 'month') to = addMonths(from, n);
    else if (mode === 'year') to = addMonths(from, 12 * n);
    else to = addMonths(from, 120 * n);
    // Past either end, WinUI goes to the first or last item.
    this.#show(this.#clamp(to));
    this.#focusAfterRender = focus;
  }

  #goUp(focus: boolean): void {
    const mode = this.#mode;
    if (mode === 'decade') return;
    const target = this._focus && this.#isShown(this._focus) ? this._focus : this._display;
    this.displayMode = mode === 'month' ? 'year' : 'decade';
    this.#show(target);
    this.#focusAfterRender = focus;
  }

  #goDown(d: Ymd, focus: boolean): void {
    const mode = this.#mode;
    if (mode === 'month') return;
    this.displayMode = mode === 'year' ? 'month' : 'year';
    this.#show(this.#clamp(d));
    this.#focusAfterRender = focus;
  }

  #isShown(d: Ymd): boolean {
    const [first, last] = this.#scope;
    return dayNumber(d) >= dayNumber(first) && dayNumber(d) <= dayNumber(last);
  }

  // --- Selection ----------------------------------------------------------------------

  #activate(item: Item, focus: boolean): void {
    if (this.isDisabled || item.empty) return;
    this._focus = this.#focusDate(item);
    if (this.#mode !== 'month') {
      this.#goDown(this._focus, focus);
      return;
    }
    if (this.selectionMode === 'none' || item.blackout) return;
    const current = this.#current;
    const was = current.some((d) => sameDay(d, item.date));
    let next: Ymd[];
    if (was) next = current.filter((d) => !sameDay(d, item.date));
    else if (this.selectionMode === 'multiple') next = [...current, item.date];
    else next = [item.date];
    this.#dirty = true;
    this.#selected = next;
    this.requestUpdate();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // --- Events -------------------------------------------------------------------------

  /**
   * Safari does not focus a clicked button: the host would pass the focus on to its first day,
   * as it would for a click between the days.
   */
  #onMouseDown = (e: MouseEvent): void => {
    const target = e.target as Element;
    if (e.button !== 0 || target.closest('.cell')) return;
    e.preventDefault();
    target.closest<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true });
  };

  #onHeaderClick = (): void => this.#goUp(false);
  #onPrevious = (): void => this.#page(-1);
  #onNext = (): void => this.#page(1);

  #onCellPointerDown = (e: PointerEvent, index: number): void => {
    if (e.button !== 0 || this.isDisabled) return;
    this._pressed = index;
    const up = (): void => {
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      this._pressed = null;
    };
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
  };

  #onCellClick = (item: Item): void => {
    this.#activate(item, false);
  };

  #onGridKeyDown = (e: KeyboardEvent): void => {
    if (this.isDisabled || e.altKey || e.metaKey) return;
    const mode = this.#mode;
    const focus = this._focus ?? this.#items[this.#tabIndex(this.#items)]?.date;
    if (!focus) return;
    if (e.ctrlKey) {
      if (e.key === 'ArrowUp' && mode !== 'decade') {
        e.preventDefault();
        this.#goUp(true);
      } else if (e.key === 'ArrowDown' && mode !== 'month') {
        e.preventDefault();
        this.#goDown(focus, true);
      }
      return;
    }
    if (e.shiftKey) return;
    let to: Ymd | null = null;
    const across = mode === 'month' ? 7 : 4;
    const step = (n: number): Ymd =>
      mode === 'month' ? addDays(focus, n) : mode === 'year' ? addMonths(focus, n) : addMonths(focus, 12 * n);
    switch (e.key) {
      case 'ArrowLeft':
        to = step(-1);
        break;
      case 'ArrowRight':
        to = step(1);
        break;
      case 'ArrowUp':
        to = step(-across);
        break;
      case 'ArrowDown':
        to = step(across);
        break;
      case 'Home':
      case 'End': {
        const [first, last] = this.#scope;
        const edge = e.key === 'Home' ? first : last;
        to = mode === 'month' ? edge : mode === 'year' ? { ...focus, month: edge.month, day: Math.min(focus.day, daysIn(edge.year, edge.month)) } : { ...focus, year: edge.year };
        break;
      }
      case 'PageUp':
      case 'PageDown':
        e.preventDefault();
        this.#page(e.key === 'PageUp' ? -1 : 1, true);
        return;
      case 'Enter':
      case ' ': {
        e.preventDefault();
        const items = this.#items;
        const item = items.find((it) => !it.empty && this.#matches(it, focus));
        if (item) this.#activate(item, true);
        return;
      }
      default:
        return;
    }
    e.preventDefault();
    if (mode !== 'month') to = { ...to, day: Math.min(to.day, daysIn(to.year, to.month)) };
    // The first and the last month or year may have only some of their days.
    const inside = this.#clamp(to);
    if (mode === 'month' ? !sameDay(inside, to) : inside.year !== to.year || (mode === 'year' && inside.month !== to.month)) return;
    // The month, year or decade of the date shows, also when it was in view as one of another's.
    this.#show(inside);
    this.#focusAfterRender = true;
  };

  #onGridFocusIn = (e: FocusEvent): void => {
    const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
    const index = cell ? Number(cell.dataset.index) : NaN;
    const item = Number.isNaN(index) ? undefined : this.#items[index];
    if (item && !item.empty && !(this._focus && this.#matches(item, this._focus))) this._focus = this.#focusDate(item);
  };

  #onWheel = (e: WheelEvent): void => {
    if (this.isDisabled || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    e.preventDefault();
    // A notch of a wheel is 100px in Chromium and Firefox, 3 lines elsewhere.
    this.#wheel += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 300 : e.deltaY;
    if (Math.abs(this.#wheel) < 50) return;
    const n = Math.sign(this.#wheel);
    this.#wheel = 0;
    if ((n < 0 && this.#canGoBack) || (n > 0 && this.#canGoOn)) this.#page(n);
  };

  // --- Render -------------------------------------------------------------------------

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('displayMode') || changed.has('min') || changed.has('max')) {
      // Keep the shown scope in the new mode and range.
      const d = this.#clamp(this._focus ?? this._display);
      const mode = this.#mode;
      this._display =
        mode === 'month'
          ? { year: d.year, month: d.month, day: 1 }
          : mode === 'year'
            ? { year: d.year, month: 0, day: 1 }
            : { year: Math.floor(d.year / 10) * 10, month: 0, day: 1 };
    }
  }

  #renderItem(item: Item, index: number, tabbable: number): TemplateResult {
    const classes = [
      'cell',
      item.empty ? 'empty' : '',
      item.out && this.outOfScopeEnabled ? 'out' : '',
      item.today && !item.empty ? 'today' : '',
      item.selected && !item.blackout ? 'selected' : '',
      item.blackout ? 'blackout' : '',
      this._pressed === index ? 'pressed' : '',
    ]
      .filter(Boolean)
      .join(' ');
    if (item.empty) return html`<div class=${classes} role="gridcell" data-index=${index}></div>`;
    const month = this.#mode === 'month';
    return html`<div
      class=${classes}
      role="gridcell"
      part="day"
      data-index=${index}
      tabindex=${index === tabbable && !this.isDisabled ? 0 : -1}
      aria-label=${item.label}
      aria-selected=${month && this.selectionMode !== 'none' ? (item.selected ? 'true' : 'false') : nothing}
      aria-current=${item.today ? (month ? 'date' : 'true') : nothing}
      aria-disabled=${item.blackout ? 'true' : nothing}
      @pointerdown=${(e: PointerEvent) => this.#onCellPointerDown(e, index)}
      @click=${() => this.#onCellClick(item)}
    >
      <span class="item">
        ${item.group ? html`<span class="label" aria-hidden="true">${item.group}</span>` : nothing}
        <span class="text">${item.text}</span>
      </span>
      <span class="focus-ring"></span>
    </div>`;
  }

  #renderWeekdays(): TemplateResult {
    const locale = localeOf(this);
    const short = formatter(locale, { weekday: 'short' });
    const long = formatter(locale, { weekday: 'long' });
    // 2026-03-01 is a Sunday.
    const names = Array.from({ length: 7 }, (_, i) => {
      const d = utc({ year: 2026, month: 2, day: 1 + ((this.#firstDay + i) % 7) });
      // WinUI's {dayofweek.abbreviated(2)}: the abbreviation, cut to two letters.
      return { text: [...short.format(d).replace(/\.$/, '')].slice(0, 2).join(''), label: long.format(d) };
    });
    return html`<div class="row weekdays" role="row">
      ${names.map((n) => html`<div class="name" role="columnheader" aria-label=${n.label}><span>${n.text}</span></div>`)}
    </div>`;
  }

  override render() {
    const mode = this.#mode;
    const items = this.#items;
    const tabbable = this.#tabIndex(items);
    const across = mode === 'month' ? 7 : 4;
    const rows: Item[][] = [];
    for (let i = 0; i < items.length; i += across) rows.push(items.slice(i, i + across));
    const disabled = this.isDisabled;
    const heading = this.#heading;
    return html`<div class="base" part="base" @mousedown=${this.#onMouseDown}>
      <div class="header">
        <button
          class="heading"
          part="header"
          type="button"
          id="heading"
          aria-live="polite"
          ?disabled=${disabled || mode === 'decade'}
          @click=${this.#onHeaderClick}
        ><span>${heading}</span><span class="focus-ring"></span></button>
        <button class="nav" part="previous" type="button" aria-label="Previous" ?disabled=${disabled || !this.#canGoBack} @click=${this.#onPrevious}>
          <span aria-hidden="true">${PREVIOUS}</span><span class="focus-ring"></span>
        </button>
        <button class="nav" part="next" type="button" aria-label="Next" ?disabled=${disabled || !this.#canGoOn} @click=${this.#onNext}>
          <span aria-hidden="true">${NEXT}</span><span class="focus-ring"></span>
        </button>
      </div>
      <div class="rule"></div>
      <div class="view" @wheel=${this.#onWheel}>
        <div
          class="grid"
          role="grid"
          aria-label=${[this.label || this.hostLabel(), heading].filter(Boolean).join(', ')}
          aria-multiselectable=${mode === 'month' && this.selectionMode === 'multiple' ? 'true' : nothing}
          aria-readonly=${mode === 'month' && this.selectionMode === 'none' ? 'true' : nothing}
          @keydown=${this.#onGridKeyDown}
          @focusin=${this.#onGridFocusIn}
        >
          ${mode === 'month' ? this.#renderWeekdays() : nothing}
          <div class=${mode === 'month' ? 'month' : 'years'} role="rowgroup">
            ${rows.map(
              (row, r) => html`<div class="row" role="row">${row.map((item, c) => this.#renderItem(item, r * across + c, tabbable))}</div>`,
            )}
          </div>
        </div>
      </div>
    </div>`;
  }

  /**
   * The widths of the weekday columns. WinUI's Grid gives its star columns their widths in
   * order, each the widest of its content and an equal share of what is left, so "Mo" and "We"
   * push the names after them along (captured: up to 3 DIP).
   */
  #layoutWeekdays(): void {
    const row = this.renderRoot?.querySelector<HTMLElement>('.weekdays');
    if (!row) return;
    let left = row.getBoundingClientRect().width;
    if (left <= 0) return;
    const names = [...row.querySelectorAll<HTMLElement>('.name > span')];
    const widths = names.map((name, i) => {
      const width = Math.max(name.getBoundingClientRect().width + 26, left / (names.length - i));
      left -= width;
      return `${width}px`;
    });
    row.style.gridTemplateColumns = widths.join(' ');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.#layoutWeekdays();
    this.internals.ariaLabel = this.label || null;
    const dates = this.#current;
    if (this.selectionMode === 'multiple' && dates.length > 1 && this.name) {
      const data = new FormData();
      for (const d of dates) data.append(this.name, formatDate(d));
      this.internals.setFormValue(data, dates.map(formatDate).join(','));
    } else {
      this.internals.setFormValue(dates[0] ? formatDate(dates[0]) : null);
    }
    if (this.#focusAfterRender) {
      this.#focusAfterRender = false;
      this.renderRoot.querySelector<HTMLElement>('.cell[tabindex="0"]')?.focus();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-calendar-view': WinCalendarView;
  }
}
