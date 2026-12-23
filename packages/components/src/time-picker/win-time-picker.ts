import { css } from 'lit';
import { fieldName, WinPickerBase, type PickerCell, type PickerColumn } from '../base/picker-base.js';
import { pickerStyles } from '../base/picker.styles.js';
import { WinElement } from '../base/win-element.js';

/** WinUI ClockIdentifier. */
export type TimePickerClock = '12HourClock' | '24HourClock';

interface Hm {
  hour: number;
  minute: number;
}

const pad = (n: number): string => String(n).padStart(2, '0');

function parse(value: string | null | undefined): Hm | null {
  const m = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(value ?? '');
  if (!m) return null;
  const t = { hour: Number(m[1]), minute: Number(m[2]) };
  return t.hour < 24 && t.minute < 60 ? t : null;
}

const format = (t: Hm): string => `${pad(t.hour)}:${pad(t.minute)}`;

const cache = new Map<string, Intl.DateTimeFormat>();
function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC', numberingSystem: 'latn' });
    cache.set(key, f);
  }
  return f;
}

const at = (hour: number, minute = 0): Date => new Date(Date.UTC(2026, 0, 1, hour, minute));

/**
 * A WinUI TimePicker.
 *
 * @summary Picks a time with looping columns of hours and minutes, and AM and PM on a 12-hour clock, in a flyout. The value is `HH:MM` on a 24-hour clock, as in `<input type="time">`.
 *
 * @slot header - Rich header content; overrides the `header` attribute.
 *
 * @csspart header - The header above the button.
 * @csspart base - The button.
 * @csspart field - A field of the button: hour, minute or period.
 * @csspart flyout - The flyout.
 * @csspart highlight - The band behind the selected row.
 * @csspart accept - The Accept button.
 * @csspart dismiss - The Dismiss button.
 *
 * @cssstate pressed - The button is being pressed.
 *
 * @fires input - The user accepted a different time.
 * @fires change - The user accepted a different time.
 * @fires open - The flyout opened.
 * @fires close - The flyout closed.
 */
export class WinTimePicker extends WinPickerBase {
  static override styles = [
    WinElement.styles,
    ...pickerStyles('time-picker'),
    css`
      :host {
        min-width: 242px;
      }
    `,
  ];

  static override properties = {
    clockIdentifier: { type: String, attribute: 'clock-identifier', reflect: true },
    minuteIncrement: { type: Number, attribute: 'minute-increment', reflect: true },
  };

  /** `12HourClock` or `24HourClock` (WinUI ClockIdentifier). Without it, the page's language decides. */
  declare clockIdentifier: TimePickerClock | undefined;
  /** The minutes in the flyout go up by this much (WinUI MinuteIncrement), 1 to 59. */
  declare minuteIncrement: number;

  #value: Hm | null = null;
  #dirty = false;
  #draft: Hm = { hour: 0, minute: 0 };

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'value'];
  }

  constructor() {
    super();
    this.minuteIncrement = 1;
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'value' && old !== value && !this.#dirty) this.requestUpdate();
  }

  /**
   * The time as `HH:MM`, '' for none (WinUI SelectedTime). The attribute is the one to start with.
   * @attr value
   */
  get value(): string {
    const t = this.#current;
    return t ? format(t) : '';
  }
  set value(value: string) {
    this.#dirty = true;
    this.#value = parse(value == null ? '' : String(value));
    this.requestUpdate();
  }

  get #current(): Hm | null {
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

  // --- Clock --------------------------------------------------------------------------

  get #twelve(): boolean {
    if (this.clockIdentifier === '12HourClock') return true;
    if (this.clockIdentifier === '24HourClock') return false;
    const cycle = formatter(this.locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
    return cycle === 'h11' || cycle === 'h12';
  }

  get #increment(): number {
    const n = Math.trunc(Number(this.minuteIncrement));
    return n >= 1 && n <= 59 ? n : 1;
  }

  /** Hour, minute and period, in the order the page's language writes a time. */
  get #order(): ('hour' | 'minute' | 'period')[] {
    const parts = formatter(this.locale, { hour: 'numeric', minute: '2-digit', hour12: this.#twelve }).formatToParts(at(13, 45));
    const order = parts
      .map((p) => (p.type === 'dayPeriod' ? 'period' : p.type))
      .filter((t): t is 'hour' | 'minute' | 'period' => t === 'hour' || t === 'minute' || t === 'period');
    if (!order.includes('hour') || !order.includes('minute')) return this.#twelve ? ['hour', 'minute', 'period'] : ['hour', 'minute'];
    if (this.#twelve && !order.includes('period')) order.push('period');
    return order;
  }

  #periods(): [string, string] {
    const name = (h: number) =>
      formatter(this.locale, { hour: 'numeric', hour12: true })
        .formatToParts(at(h))
        .find((p) => p.type === 'dayPeriod')?.value ?? (h < 12 ? 'AM' : 'PM');
    return [name(9), name(21)];
  }

  #text(key: 'hour' | 'minute' | 'period', t: Hm): string {
    if (key === 'minute') return pad(t.minute);
    if (key === 'period') return this.#periods()[t.hour < 12 ? 0 : 1];
    return String(this.#twelve ? t.hour % 12 || 12 : t.hour);
  }

  protected get pickerName(): string {
    return this.header || this.label || 'Time picker';
  }

  protected get formValue(): string | null {
    return this.#current ? this.value : null;
  }

  protected get missingMessage(): string {
    return 'Pick a time.';
  }

  protected get hasValue(): boolean {
    return this.#current !== null;
  }

  protected buttonCells(): PickerCell[] {
    const t = this.#current;
    const locale = this.locale;
    return this.#order.map((key) => ({
      key,
      weight: 1,
      text: t
        ? this.#text(key, t)
        : key === 'period'
          ? this.#periods()[0]
          : fieldName(locale, key, key),
    }));
  }

  // --- The flyout -------------------------------------------------------------------

  protected beginPicking(): void {
    const now = new Date();
    const t = this.#current ?? { hour: now.getHours(), minute: now.getMinutes() };
    const step = this.#increment;
    this.#draft = { hour: t.hour, minute: Math.floor(t.minute / step) * step };
  }

  protected pickerColumns(): PickerColumn[] {
    const t = this.#draft;
    const step = this.#increment;
    const twelve = this.#twelve;
    return this.#order.map((key): PickerColumn => {
      if (key === 'period') {
        return { key, label: 'AM/PM', items: this.#periods(), index: t.hour < 12 ? 0 : 1, loop: false, weight: 1 };
      }
      if (key === 'minute') {
        const items: string[] = [];
        for (let m = 0; m < 60; m += step) items.push(pad(m));
        return { key, label: 'Minute', items, index: Math.floor(t.minute / step), loop: true, weight: 1 };
      }
      const count = twelve ? 12 : 24;
      const items = Array.from({ length: count }, (_, h) => String(twelve ? h || 12 : h));
      return { key, label: 'Hour', items, index: twelve ? t.hour % 12 : t.hour, loop: true, weight: 1 };
    });
  }

  protected pick(key: string, index: number): void {
    const t = { ...this.#draft };
    if (key === 'minute') t.minute = index * this.#increment;
    else if (key === 'period') t.hour = (t.hour % 12) + (index ? 12 : 0);
    else t.hour = this.#twelve ? index + (t.hour >= 12 ? 12 : 0) : index;
    this.#draft = t;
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
    'win-time-picker': WinTimePicker;
  }
}
