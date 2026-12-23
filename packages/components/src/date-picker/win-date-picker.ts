import { css } from 'lit';
import { inverted } from '../base/inverted.js';
import { fieldName, WinPickerBase, type PickerCell, type PickerColumn } from '../base/picker-base.js';
import { pickerStyles } from '../base/picker.styles.js';
import { WinElement } from '../base/win-element.js';

/** How the month shows (WinUI MonthFormat: {month.full}, {month.abbreviated}, {month.integer}). */
export type DatePickerMonthFormat = 'full' | 'abbreviated' | 'integer';
/** How the day shows (WinUI DayFormat: {day.integer}, or with {dayofweek.abbreviated}). */
export type DatePickerDayFormat = 'integer' | 'weekday';
/** How the year shows (WinUI YearFormat: {year.full}, {year.abbreviated}). */
export type DatePickerYearFormat = 'full' | 'abbreviated';

/** WinUI's default MinYear and MaxYear: a hundred years either side of today. */
const YEAR_SPAN = 100;
/** DatePicker's star widths: day 78*, month 132*, year 78*. */
const WEIGHTS = { day: 78, month: 132, year: 78 } as const;

interface Ymd {
  year: number;
  month: number;
  day: number;
}

const pad = (n: number, width = 2): string => String(n).padStart(width, '0');
const daysIn = (year: number, month: number): number => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
/** A date at noon UTC, so that no time zone moves its day. */
const utc = (d: Ymd): Date => new Date(Date.UTC(d.year, d.month, d.day, 12));

function parse(value: string | null | undefined): Ymd | null {
  const m = /^(\d{4,})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!m) return null;
  const d = { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
  return d.month >= 0 && d.month < 12 && d.day >= 1 && d.day <= daysIn(d.year, d.month) ? d : null;
}

const format = (d: Ymd): string => `${pad(d.year, 4)}-${pad(d.month + 1)}-${pad(d.day)}`;

const cache = new Map<string, Intl.DateTimeFormat>();
function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC', calendar: 'gregory', numberingSystem: 'latn' });
    cache.set(key, f);
  }
  return f;
}

/**
 * A WinUI DatePicker.
 *
 * @summary Picks a date with three looping columns of day, month and year in a flyout, ordered as the page's language writes a date. The value is `YYYY-MM-DD`, as in `<input type="date">`.
 *
 * @slot header - Rich header content; overrides the `header` attribute.
 *
 * @csspart header - The header above the button.
 * @csspart base - The button.
 * @csspart field - A field of the button: day, month or year.
 * @csspart flyout - The flyout.
 * @csspart highlight - The band behind the selected row.
 * @csspart accept - The Accept button.
 * @csspart dismiss - The Dismiss button.
 *
 * @cssstate pressed - The button is being pressed.
 *
 * @fires input - The user accepted a different date.
 * @fires change - The user accepted a different date.
 * @fires open - The flyout opened.
 * @fires close - The flyout closed.
 */
export class WinDatePicker extends WinPickerBase {
  static override styles = [WinElement.styles, ...pickerStyles('date-picker'), css`
    :host {
      min-width: 296px;
    }
  `];

  static override properties = {
    minYear: { type: Number, attribute: 'min-year', reflect: true },
    maxYear: { type: Number, attribute: 'max-year', reflect: true },
    dayVisible: { type: Boolean, attribute: 'no-day', reflect: true, converter: inverted },
    monthVisible: { type: Boolean, attribute: 'no-month', reflect: true, converter: inverted },
    yearVisible: { type: Boolean, attribute: 'no-year', reflect: true, converter: inverted },
    dayFormat: { type: String, attribute: 'day-format', reflect: true },
    monthFormat: { type: String, attribute: 'month-format', reflect: true },
    yearFormat: { type: String, attribute: 'year-format', reflect: true },
  };

  /** The first year in the flyout (WinUI MinYear). Defaults to a hundred years ago. */
  declare minYear: number | undefined;
  /** The last year in the flyout (WinUI MaxYear). Defaults to a hundred years ahead. */
  declare maxYear: number | undefined;
  /** Whether the day shows (WinUI DayVisible). The attribute `no-day` hides it. */
  declare dayVisible: boolean;
  /** Whether the month shows (WinUI MonthVisible). The attribute `no-month` hides it. */
  declare monthVisible: boolean;
  /** Whether the year shows (WinUI YearVisible). The attribute `no-year` hides it. */
  declare yearVisible: boolean;
  /** `integer` (14), or `weekday` (14 Sat). */
  declare dayFormat: DatePickerDayFormat;
  /** `full` (March), `abbreviated` (Mar) or `integer` (3). */
  declare monthFormat: DatePickerMonthFormat;
  /** `full` (2026) or `abbreviated` (26). */
  declare yearFormat: DatePickerYearFormat;

  /** The value set by script or by the user; until then, the `value` attribute decides. */
  #value: Ymd | null = null;
  #dirty = false;
  /** What the flyout shows. */
  #draft: Ymd = { year: 2000, month: 0, day: 1 };

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'value'];
  }

  constructor() {
    super();
    this.dayVisible = true;
    this.monthVisible = true;
    this.yearVisible = true;
    this.dayFormat = 'integer';
    this.monthFormat = 'full';
    this.yearFormat = 'full';
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'value' && old !== value && !this.#dirty) this.requestUpdate();
  }

  /**
   * The date as `YYYY-MM-DD`, '' for none (WinUI SelectedDate). The attribute is the one to start with.
   * @attr value
   */
  get value(): string {
    const d = this.#current;
    return d ? format(d) : '';
  }
  set value(value: string) {
    this.#dirty = true;
    this.#value = parse(value == null ? '' : String(value));
    this.requestUpdate();
  }

  /** The date as a `Date` at local midnight, or null (WinUI SelectedDate). */
  get selectedDate(): Date | null {
    const d = this.#current;
    return d ? new Date(d.year, d.month, d.day) : null;
  }
  set selectedDate(date: Date | null) {
    this.#dirty = true;
    this.#value =
      date instanceof Date && !Number.isNaN(date.getTime())
        ? { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() }
        : null;
    this.requestUpdate();
  }

  get #current(): Ymd | null {
    return this.#dirty ? this.#value : parse(this.getAttribute('value'));
  }

  formResetCallback(): void {
    this.#dirty = false;
    this.#value = null;
    this.requestUpdate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  // --- Range ------------------------------------------------------------------------

  get #years(): [number, number] {
    const now = new Date().getFullYear();
    const min = Number.isFinite(this.minYear) ? Math.trunc(this.minYear!) : now - YEAR_SPAN;
    const max = Number.isFinite(this.maxYear) ? Math.trunc(this.maxYear!) : now + YEAR_SPAN;
    return max >= min ? [min, max] : [max, min];
  }

  #clamp(d: Ymd): Ymd {
    const [min, max] = this.#years;
    if (d.year < min) return { year: min, month: 0, day: 1 };
    if (d.year > max) return { year: max, month: 11, day: 31 };
    return { ...d, day: Math.min(d.day, daysIn(d.year, d.month)) };
  }

  // --- Text -------------------------------------------------------------------------

  /** The fields in the order the page's language writes a date (DatePicker::GetOrder). */
  get #order(): ('day' | 'month' | 'year')[] {
    const parts = formatter(this.locale, { year: 'numeric', month: 'long', day: 'numeric' }).formatToParts(new Date(Date.UTC(2026, 2, 14, 12)));
    const order = parts.map((p) => p.type).filter((t): t is 'day' | 'month' | 'year' => t === 'day' || t === 'month' || t === 'year');
    return order.length === 3 ? order : ['month', 'day', 'year'];
  }

  #visible(key: 'day' | 'month' | 'year'): boolean {
    return key === 'day' ? this.dayVisible : key === 'month' ? this.monthVisible : this.yearVisible;
  }

  #text(key: 'day' | 'month' | 'year', d: Ymd): string {
    const date = utc(d);
    const locale = this.locale;
    if (key === 'year') return formatter(locale, { year: this.yearFormat === 'abbreviated' ? '2-digit' : 'numeric' }).format(date);
    if (key === 'month') {
      if (this.monthFormat === 'integer') return String(d.month + 1);
      return formatter(locale, { month: this.monthFormat === 'abbreviated' ? 'short' : 'long' }).format(date);
    }
    if (this.dayFormat === 'weekday') return formatter(locale, { day: 'numeric', weekday: 'short' }).format(date);
    return String(d.day);
  }

  protected get pickerName(): string {
    return this.header || this.label || 'Date picker';
  }

  protected get formValue(): string | null {
    return this.#current ? this.value : null;
  }

  protected get missingMessage(): string {
    return 'Pick a date.';
  }

  protected get hasValue(): boolean {
    return this.#current !== null;
  }

  protected buttonCells(): PickerCell[] {
    const d = this.#current;
    const locale = this.locale;
    return this.#order
      .filter((k) => this.#visible(k))
      .map((key) => ({
        key,
        weight: WEIGHTS[key],
        start: key === 'month',
        text: d ? this.#text(key, d) : fieldName(locale, key, key),
      }));
  }

  // --- The flyout -------------------------------------------------------------------

  protected beginPicking(): void {
    const now = new Date();
    this.#draft = this.#clamp(this.#current ?? { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() });
  }

  protected pickerColumns(): PickerColumn[] {
    const d = this.#draft;
    const [min, max] = this.#years;
    return this.#order
      .filter((k) => this.#visible(k))
      .map((key): PickerColumn => {
        if (key === 'year') {
          const items: string[] = [];
          for (let y = min; y <= max; y++) items.push(this.#text('year', { year: y, month: 0, day: 1 }));
          return { key, label: 'Year', items, index: d.year - min, loop: false, weight: WEIGHTS.year };
        }
        if (key === 'month') {
          const items = Array.from({ length: 12 }, (_, m) => this.#text('month', { year: d.year, month: m, day: 1 }));
          return { key, label: 'Month', items, index: d.month, loop: true, weight: WEIGHTS.month, start: true };
        }
        const n = daysIn(d.year, d.month);
        const items = Array.from({ length: n }, (_, i) => this.#text('day', { year: d.year, month: d.month, day: i + 1 }));
        return { key, label: 'Day', items, index: d.day - 1, loop: true, weight: WEIGHTS.day };
      });
  }

  protected pick(key: string, index: number): void {
    const d = { ...this.#draft };
    if (key === 'year') d.year = this.#years[0] + index;
    else if (key === 'month') d.month = index;
    else d.day = index + 1;
    this.#draft = this.#clamp(d);
  }

  protected acceptPicked(): boolean {
    const before = this.value;
    this.#dirty = true;
    this.#value = { ...this.#draft };
    return this.value !== before;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-date-picker': WinDatePicker;
  }
}
