import { html, LitElement, nothing, type PropertyValues } from 'lit';
import { formatDate, formatter, fromLocal, localeOf, parseDate, toLocal, utc, type Ymd } from '../base/dates.js';
import { inverted } from '../base/inverted.js';
import { roundUpWidths } from '../base/layout-round.js';
import { WinElement, WinFormElement } from '../base/win-element.js';
import type { CalendarDayOfWeek, CalendarViewDisplayMode, WinCalendarView } from '../calendar-view/win-calendar-view.js';
import type { WinFlyout } from '../flyout/win-flyout.js';
import { calendarDatePickerStyles } from './calendar-date-picker.styles.js';

/** How the date shows in the box: as `Intl.DateTimeFormat`'s `dateStyle`. WinUI's default is the short date. */
export type CalendarDatePickerDateStyle = 'short' | 'medium' | 'long' | 'full';

const CALENDAR_GLYPH = '\uE787';
/** WinUI's TEXT_CALENDARDATEPICKER_DEFAULT_PLACEHOLDER_TEXT in English. */
const PLACEHOLDER = 'select a date';

/**
 * A WinUI CalendarDatePicker.
 *
 * @summary A box that shows a date and opens a calendar to pick one. The value is `YYYY-MM-DD`, as in `<input type="date">`.
 *
 * Click it, or press Enter or Space, to open the calendar below it. Choosing a day sets the
 * date and closes the calendar; choosing the selected day again clears the date. Escape or a
 * click elsewhere closes it without a change.
 *
 * @slot header - Rich header content; overrides the `header` attribute.
 * @slot description - Rich description content; overrides the `description` attribute.
 *
 * @csspart header - The header above the box.
 * @csspart base - The box.
 * @csspart text - The date, or the placeholder.
 * @csspart description - The description below the box.
 * @csspart calendar - The calendar in the flyout (a `win-calendar-view`).
 *
 * @fires input - The user picked or cleared a date.
 * @fires change - The user picked or cleared a date (WinUI DateChanged).
 * @fires open - The calendar opened (WinUI Opened).
 * @fires close - The calendar closed (WinUI Closed).
 */
export class WinCalendarDatePicker extends WinFormElement {
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = [WinElement.styles, calendarDatePickerStyles];

  static override properties = {
    ...WinFormElement.properties,
    header: { type: String, reflect: true },
    description: { type: String, reflect: true },
    label: { type: String, reflect: true },
    placeholder: { type: String, reflect: true },
    required: { type: Boolean, reflect: true },
    open: { type: Boolean, reflect: true },
    min: { type: String, reflect: true },
    max: { type: String, reflect: true },
    dateStyle: { type: String, attribute: 'date-style', reflect: true },
    displayMode: { type: String, attribute: 'display-mode', reflect: true },
    firstDayOfWeek: { type: String, attribute: 'first-day-of-week', reflect: true },
    todayHighlighted: { type: Boolean, attribute: 'no-today-highlight', reflect: true, converter: inverted },
    outOfScopeEnabled: { type: Boolean, attribute: 'no-out-of-scope', reflect: true, converter: inverted },
    groupLabelVisible: { type: Boolean, attribute: 'group-labels', reflect: true },
    blackout: { attribute: false },
    _hasHeaderSlot: { state: true },
    _hasDescriptionSlot: { state: true },
    _pressed: { state: true },
  };

  /** Text above the box (WinUI Header). */
  declare header: string | undefined;
  /** Text below the box (WinUI Description). */
  declare description: string | undefined;
  /** Accessible name when there is no visible header. */
  declare label: string | undefined;
  /** Shown while there is no date (WinUI PlaceholderText). Defaults to "select a date". */
  declare placeholder: string | undefined;
  /** A date must be picked for the form to submit. */
  declare required: boolean;
  /** Whether the calendar is open (WinUI IsCalendarOpen). */
  declare open: boolean;
  /** The first date the calendar has, `YYYY-MM-DD` (WinUI MinDate). Defaults to a hundred years ago. */
  declare min: string | undefined;
  /** The last date the calendar has, `YYYY-MM-DD` (WinUI MaxDate). Defaults to a hundred years ahead. */
  declare max: string | undefined;
  /** How the date shows: `short` (3/14/26, the default), `medium`, `long` or `full` (WinUI DateFormat). */
  declare dateStyle: CalendarDatePickerDateStyle;
  /** The calendar's view when it opens: `month`, `year` or `decade` (WinUI DisplayMode). */
  declare displayMode: CalendarViewDisplayMode;
  /** The calendar's first column, `sunday` to `saturday` (WinUI FirstDayOfWeek). Defaults to the user's. */
  declare firstDayOfWeek: CalendarDayOfWeek | undefined;
  /** Whether today stands out in the calendar (WinUI IsTodayHighlighted). `no-today-highlight` turns it off. */
  declare todayHighlighted: boolean;
  /** Whether days of other months are dimmed (WinUI IsOutOfScopeEnabled). `no-out-of-scope` turns it off. */
  declare outOfScopeEnabled: boolean;
  /** Labels the first day of each month in the calendar (WinUI IsGroupLabelVisible). */
  declare groupLabelVisible: boolean;
  /** Days that cannot be picked, struck through (WinUI blackout days). Called with each day, at local midnight. */
  declare blackout: ((date: Date) => boolean) | null;

  declare _hasHeaderSlot: boolean;
  declare _hasDescriptionSlot: boolean;
  declare _pressed: boolean;

  #value: Ymd | null = null;
  #dirty = false;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'value'];
  }

  constructor() {
    super();
    this.required = false;
    this.open = false;
    this.dateStyle = 'short';
    this.displayMode = 'month';
    this.todayHighlighted = true;
    this.outOfScopeEnabled = true;
    this.groupLabelVisible = false;
    this.blackout = null;
    this._hasHeaderSlot = false;
    this._hasDescriptionSlot = false;
    this._pressed = false;
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'value' && old !== value && !this.#dirty) this.requestUpdate();
  }

  // --- Value --------------------------------------------------------------------------

  get #current(): Ymd | null {
    return this.#dirty ? this.#value : parseDate(this.getAttribute('value'));
  }

  /**
   * The date as `YYYY-MM-DD`, '' for none (WinUI Date). The attribute is the one to start with.
   * @attr value
   */
  get value(): string {
    const d = this.#current;
    return d ? formatDate(d) : '';
  }
  set value(value: string) {
    this.#dirty = true;
    this.#value = parseDate(value == null ? '' : String(value));
    this.requestUpdate();
  }

  /** The date as a `Date` at local midnight, or null (WinUI Date). */
  get date(): Date | null {
    const d = this.#current;
    return d ? toLocal(d) : null;
  }
  set date(date: Date | null) {
    this.#dirty = true;
    this.#value = date instanceof Date && !Number.isNaN(date.getTime()) ? fromLocal(date) : null;
    this.requestUpdate();
  }

  formResetCallback(): void {
    this.#dirty = false;
    this.#value = null;
    this.open = false;
    this.requestUpdate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  /** Show the month of this date in the calendar, without picking it (WinUI SetDisplayDate). */
  setDisplayDate(date: string | Date): void {
    this.#calendar?.setDisplayDate(date);
  }

  // --- Parts --------------------------------------------------------------------------

  get #calendar(): WinCalendarView | null {
    return this.renderRoot?.querySelector<WinCalendarView>('win-calendar-view') ?? null;
  }

  get #flyout(): WinFlyout | null {
    return this.renderRoot?.querySelector<WinFlyout>('win-flyout') ?? null;
  }

  get #box(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.base') ?? null;
  }

  get #text(): string {
    const d = this.#current;
    if (!d) return this.placeholder ?? PLACEHOLDER;
    const style = ['short', 'medium', 'long', 'full'].includes(this.dateStyle) ? this.dateStyle : 'short';
    return formatter(localeOf(this), { dateStyle: style }).format(utc(d));
  }

  // --- Events -------------------------------------------------------------------------

  #onClick = (): void => {
    if (this.isDisabled) return;
    // Safari does not focus a clicked button, and the calendar returns the focus to where it was.
    this.#box?.focus({ preventScroll: true });
    this.open = !this.open;
  };

  #onKeyDown = (e: KeyboardEvent): void => {
    // The button opens on Enter and Space itself; WinUI also opens on them.
    if (e.key === 'Escape' && this.open) {
      e.preventDefault();
      this.open = false;
    }
  };

  #onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || this.isDisabled) return;
    this._pressed = true;
    const up = (): void => {
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      this._pressed = false;
    };
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
  };

  #onCalendarChange = (e: Event): void => {
    e.stopPropagation();
    const calendar = e.target as WinCalendarView;
    const picked = parseDate(calendar.value);
    this.#dirty = true;
    this.#value = picked;
    // A picked date closes the calendar; a cleared one leaves it open (WinUI OnSelectedDatesChanged).
    if (picked) this.open = false;
    this.requestUpdate();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  };

  #onCalendarInput = (e: Event): void => e.stopPropagation();

  #onFlyoutOpen = async (e: Event): Promise<void> => {
    e.stopPropagation();
    this.dispatchEvent(new Event('open'));
    // Focus goes to the date (or today) rather than the header button.
    const calendar = this.#calendar;
    if (!calendar) return;
    await calendar.updateComplete;
    if (!this.open) return;
    calendar.renderRoot.querySelector<HTMLElement>('.cell[tabindex="0"]')?.focus({ preventScroll: true });
  };

  #onFlyoutClose = (e: Event): void => {
    e.stopPropagation();
    if (this.open) this.open = false;
    this.dispatchEvent(new Event('close'));
  };

  #onHeaderSlotChange = (e: Event): void => {
    this._hasHeaderSlot = (e.target as HTMLSlotElement).assignedNodes({ flatten: true }).some((n) => n.textContent?.trim() || n.nodeType === 1);
  };

  #onDescriptionSlotChange = (e: Event): void => {
    this._hasDescriptionSlot = (e.target as HTMLSlotElement).assignedNodes({ flatten: true }).some((n) => n.textContent?.trim() || n.nodeType === 1);
  };

  // --- Render -------------------------------------------------------------------------

  override render() {
    const showHeader = this._hasHeaderSlot || !!this.header;
    const showDescription = this._hasDescriptionSlot || !!this.description;
    const d = this.#current;
    const text = this.#text;
    const disabled = this.isDisabled;
    const hostLabel = this.hostLabel();
    const name = showHeader ? undefined : hostLabel || this.label;
    return html`<div part="header" class="header" id="header" ?hidden=${!showHeader}>
        <slot name="header" @slotchange=${this.#onHeaderSlotChange}>${this.header ?? ''}</slot>
      </div>
      <button
        part="base"
        class="base ${d ? 'has-value' : ''} ${this._pressed ? 'pressed' : ''}"
        id="base"
        type="button"
        ?disabled=${disabled}
        aria-haspopup="dialog"
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-labelledby=${showHeader ? 'header text' : nothing}
        aria-label=${!showHeader && name ? `${name}, ${text}` : nothing}
        aria-describedby=${showDescription ? 'description' : nothing}
        @click=${this.#onClick}
        @keydown=${this.#onKeyDown}
        @pointerdown=${this.#onPointerDown}
      >
        <span part="text" class="text" id="text">${text}</span>
        <span class="glyph" aria-hidden="true">${CALENDAR_GLYPH}</span>
        <span class="focus-ring"></span>
      </button>
      <div part="description" class="description" id="description" ?hidden=${!showDescription}>
        <slot name="description" @slotchange=${this.#onDescriptionSlotChange}>${this.description ?? ''}</slot>
      </div>
      <win-flyout
        placement="bottom"
        label=${this.header || name || 'Calendar'}
        @open=${this.#onFlyoutOpen}
        @close=${this.#onFlyoutClose}
      >
        <win-calendar-view
          part="calendar"
          selection-mode="single"
          .value=${d ? formatDate(d) : ''}
          .min=${this.min}
          .max=${this.max}
          .displayMode=${this.displayMode}
          .firstDayOfWeek=${this.firstDayOfWeek}
          .todayHighlighted=${this.todayHighlighted}
          .outOfScopeEnabled=${this.outOfScopeEnabled}
          .groupLabelVisible=${this.groupLabelVisible}
          .blackout=${this.blackout}
          @input=${this.#onCalendarInput}
          @change=${this.#onCalendarChange}
        ></win-calendar-view>
      </win-flyout>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const d = this.#current;
    this.internals.setFormValue(d ? formatDate(d) : null);
    if (this.required && !d) this.internals.setValidity({ valueMissing: true }, 'Pick a date.', this.#box ?? undefined);
    else this.internals.setValidity({});
    // WinUI rounds the box's width up to whole pixels (layout rounding).
    roundUpWidths([this.#box]);
    if (changed.has('open')) {
      const flyout = this.#flyout;
      const box = this.#box;
      if (this.open && !this.isDisabled && flyout && box && !flyout.open) {
        // Back to the chosen view and month each time it opens.
        const calendar = this.#calendar;
        if (calendar) {
          calendar.displayMode = this.displayMode;
          calendar.setDisplayDate(d ? formatDate(d) : formatDate(fromLocal(new Date())));
        }
        flyout.showAt(box);
      } else if (!this.open && flyout?.open) {
        flyout.hide();
      } else if (this.open && this.isDisabled) {
        this.open = false;
      }
    }
    if (changed.has('disabled') && this.isDisabled && this.open) this.open = false;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-calendar-date-picker': WinCalendarDatePicker;
  }
}
