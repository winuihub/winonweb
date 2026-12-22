import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinDatePicker } from '../src/index.js';
import { axNode, cleanup, fixture, isChromium, part, rgba, settle, tokenValue } from './helpers.js';

afterEach(cleanup);

const rect = (el: Element) => el.getBoundingClientRect();
const cells = (el: WinDatePicker) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('[part~="field"]')];
const texts = (el: WinDatePicker) => cells(el).map((c) => c.textContent!.trim());
const columns = (el: WinDatePicker) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.column')];
const column = (el: WinDatePicker, key: string) => el.shadowRoot!.querySelector<HTMLElement>(`.column[data-key="${key}"]`)!;
const valueText = (el: WinDatePicker, key: string) => column(el, key).getAttribute('aria-valuetext');
const isOpen = (el: WinDatePicker) => part(el, 'flyout').matches(':popover-open');

/** A picker in a page whose language is `lang`, with room above and below for the flyout. */
async function picker(attributes = '', lang = 'en-US'): Promise<WinDatePicker> {
  const wrap = await fixture(`<div lang="${lang}" style="padding: 220px 20px"><win-date-picker ${attributes}></win-date-picker></div>`);
  return wrap.querySelector('win-date-picker')!;
}

async function open(el: WinDatePicker): Promise<void> {
  await userEvent.click(part(el, 'base'));
  await settle(el.parentElement!);
  await vi.waitFor(() => expect(isOpen(el)).toBe(true));
}

async function press(key: string): Promise<void> {
  await userEvent.keyboard(key);
}

describe('win-date-picker', () => {
  it('is a button named by its header and the date, with a dialog behind it', async () => {
    const el = await picker('header="Date of birth" value="1990-05-21"');
    const base = part(el, 'base');
    expect(base.getAttribute('role')).toBe('button');
    expect(base.getAttribute('aria-haspopup')).toBe('dialog');
    expect(base.getAttribute('aria-expanded')).toBe('false');
    expect(el.value).toBe('1990-05-21');
    expect(texts(el)).toEqual(['May', '21', '1990']);
    if (isChromium) {
      const ax = await axNode(base);
      expect(ax.name).toBe('Date of birth May 21 1990');
    }
  });

  it('shows WinUI placeholders in the secondary text color when there is no date', async () => {
    const el = await picker('aria-label="Date"');
    expect(el.value).toBe('');
    expect(el.selectedDate).toBe(null);
    expect(texts(el)).toEqual(['month', 'day', 'year']);
    expect(rgba(getComputedStyle(cells(el)[0]).color)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-secondary', 'color')));
  });

  it('matches WinUI geometry: 296 by 30, fields of 78*, 132* and 78* between 1px spacers, the month 11 in', async () => {
    const el = await picker('header="Date" value="2026-03-14"');
    const base = rect(part(el, 'base'));
    expect([base.width, base.height]).toEqual([296, 30]);
    const [month, day, year] = cells(el).map(rect);
    expect(month.width).toBeCloseTo(133.83, 1);
    expect(day.width).toBeCloseTo(79.09, 1);
    expect(year.width).toBeCloseTo(79.09, 1);
    expect(day.left - month.right).toBe(1);
    const range = document.createRange();
    range.selectNodeContents(cells(el)[0]);
    expect(range.getClientRects()[0].left - base.left).toBe(11);
    // A 20px header and its 4px margin.
    expect(base.top - rect(part(el, 'header')).top).toBe(24);
    // ControlCornerRadius, drawn as the other controls draw it.
    expect(getComputedStyle(part(el, 'base')).borderTopLeftRadius).toBe('4.5px');
  });

  it('takes the order of the fields from the language of the page', async () => {
    const de = await picker('value="2026-03-14"', 'de');
    expect(texts(de)).toEqual(['14', 'März', '2026']);
    const ja = await picker('value="2026-03-14"', 'ja');
    expect(texts(ja)).toEqual(['2026年', '3月', '14']);
  });

  it('hides a field with no-day, no-month or no-year', async () => {
    const el = await picker('value="2026-03-14" no-day');
    expect(el.dayVisible).toBe(false);
    expect(texts(el)).toEqual(['March', '2026']);
    el.dayVisible = true;
    el.yearVisible = false;
    await el.updateComplete;
    expect(el.hasAttribute('no-year')).toBe(true);
    expect(texts(el)).toEqual(['March', '14']);
  });

  it('formats the month, the day and the year as asked', async () => {
    const el = await picker('value="2026-03-14" month-format="abbreviated" day-format="weekday" year-format="abbreviated"');
    expect(texts(el)).toEqual(['Mar', '14 Sat', '26']);
    el.monthFormat = 'integer';
    await el.updateComplete;
    expect(texts(el)[0]).toBe('3');
  });

  it('opens over itself: as wide, 398 tall, the selected row on its middle', async () => {
    const el = await picker('header="Date" value="1990-05-21"');
    await open(el);
    expect(part(el, 'base').getAttribute('aria-expanded')).toBe('true');
    const base = rect(part(el, 'base'));
    const flyout = rect(part(el, 'flyout'));
    expect([flyout.left, flyout.width, flyout.height]).toEqual([base.left, 296, 398]);
    const band = rect(part(el, 'highlight'));
    expect(band.height).toBe(40);
    expect(band.top + 20).toBeCloseTo(base.top + 15, 0);
    expect(rgba(getComputedStyle(part(el, 'highlight')).backgroundColor)).toEqual(rgba(tokenValue(el, '--win-accent-fill-color-default')));
    expect(columns(el).map((c) => c.dataset.key)).toEqual(['month', 'day', 'year']);
    expect([valueText(el, 'month'), valueText(el, 'day'), valueText(el, 'year')]).toEqual(['May', '21', '1990']);
    expect(el.shadowRoot!.activeElement).toBe(column(el, 'month'));
    expect(part(el, 'flyout').getAttribute('role')).toBe('dialog');
  });

  it('moves a column with the arrow keys and takes the date on Enter', async () => {
    const el = await picker('value="1990-05-21"');
    const changes = vi.fn();
    el.addEventListener('change', changes);
    await open(el);
    await press('{ArrowDown}{ArrowDown}');
    await vi.waitFor(() => expect(valueText(el, 'month')).toBe('July'));
    await press('{ArrowRight}{End}');
    expect(el.shadowRoot!.activeElement).toBe(column(el, 'day'));
    await vi.waitFor(() => expect(valueText(el, 'day')).toBe('31'));
    await press('{ArrowRight}{ArrowUp}');
    await press('{Enter}');
    await vi.waitFor(() => expect(isOpen(el)).toBe(false));
    expect(el.value).toBe('1989-07-31');
    expect(changes).toHaveBeenCalledTimes(1);
    expect(el.shadowRoot!.activeElement).toBe(part(el, 'base'));
  });

  it('keeps the old date on Escape and on Dismiss', async () => {
    const el = await picker('value="1990-05-21"');
    const changes = vi.fn();
    el.addEventListener('change', changes);
    await open(el);
    await press('{ArrowDown}');
    await press('{Escape}');
    await vi.waitFor(() => expect(isOpen(el)).toBe(false));
    expect(el.value).toBe('1990-05-21');
    await open(el);
    expect(valueText(el, 'month')).toBe('May');
    await press('{ArrowDown}');
    await userEvent.click(part(el, 'dismiss'));
    await vi.waitFor(() => expect(isOpen(el)).toBe(false));
    expect(el.value).toBe('1990-05-21');
    expect(changes).not.toHaveBeenCalled();
  });

  it('accepts with the Accept button, and fires nothing when the date is the same', async () => {
    const el = await picker('value="1990-05-21"');
    const changes = vi.fn();
    el.addEventListener('change', changes);
    await open(el);
    await userEvent.click(part(el, 'accept'));
    await vi.waitFor(() => expect(isOpen(el)).toBe(false));
    expect(changes).not.toHaveBeenCalled();
    await open(el);
    await press('{ArrowUp}');
    await userEvent.click(part(el, 'accept'));
    await vi.waitFor(() => expect(el.value).toBe('1990-04-21'));
    expect(changes).toHaveBeenCalledTimes(1);
  });

  it('opens on today when there is no date, and with Alt+Down', async () => {
    const el = await picker('aria-label="Date"');
    part(el, 'base').focus();
    await press('{Alt>}{ArrowDown}{/Alt}');
    await vi.waitFor(() => expect(isOpen(el)).toBe(true));
    const now = new Date();
    expect(valueText(el, 'year')).toBe(String(now.getFullYear()));
    expect(valueText(el, 'day')).toBe(String(now.getDate()));
    await press('{Enter}');
    await vi.waitFor(() => expect(isOpen(el)).toBe(false));
    const d = el.selectedDate!;
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([now.getFullYear(), now.getMonth(), now.getDate()]);
  });

  it('keeps the day within the month: 31 January to February is the 29th in a leap year', async () => {
    const el = await picker('value="2024-01-31"');
    await open(el);
    await press('{ArrowDown}');
    await press('{Enter}');
    await vi.waitFor(() => expect(el.value).toBe('2024-02-29'));
  });

  it('loops the month and the day, but not the year', async () => {
    const el = await picker('value="2026-12-14" min-year="2020" max-year="2026"');
    await open(el);
    await press('{ArrowDown}');
    await vi.waitFor(() => expect(valueText(el, 'month')).toBe('January'));
    const year = column(el, 'year');
    expect(year.getAttribute('aria-valuemax')).toBe('6');
    expect(year.querySelector('.step.down')).toBe(null);
    expect(year.querySelector('.step.up')).not.toBe(null);
    await press('{ArrowRight}{ArrowRight}{ArrowDown}');
    await press('{Enter}');
    await vi.waitFor(() => expect(isOpen(el)).toBe(false));
    // The month went round; the year stayed at its last.
    expect(el.value).toBe('2026-01-14');
  });

  it('moves a column one row for each notch of a mouse wheel', async () => {
    const el = await picker('value="2026-03-14"');
    await open(el);
    column(el, 'month').dispatchEvent(new WheelEvent('wheel', { deltaY: 100, deltaMode: 0, bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(valueText(el, 'month')).toBe('April'));
  });

  it('centres a row that is clicked', async () => {
    const el = await picker('value="2026-03-14"');
    await open(el);
    const row = [...column(el, 'day').querySelectorAll<HTMLElement>('.rows:not(.on-accent) .row')].find((r) => r.textContent!.trim() === '16')!;
    await userEvent.click(row);
    await vi.waitFor(() => expect(valueText(el, 'day')).toBe('16'));
  });

  it('closes when the focus leaves it, keeping the old date', async () => {
    const wrap = await fixture(`<div lang="en-US" style="padding: 220px 20px"><win-date-picker value="2026-03-14"></win-date-picker><button>After</button></div>`);
    const el = wrap.querySelector('win-date-picker')!;
    await open(el);
    await press('{ArrowDown}');
    wrap.querySelector('button')!.focus();
    await vi.waitFor(() => expect(isOpen(el)).toBe(false));
    expect(el.value).toBe('2026-03-14');
  });

  it('does not open while disabled', async () => {
    const el = await picker('value="2026-03-14" disabled');
    expect(part(el, 'base').getAttribute('aria-disabled')).toBe('true');
    part(el, 'base').click();
    await settle(el.parentElement!);
    expect(isOpen(el)).toBe(false);
    expect(el.open).toBe(false);
  });

  it('takes a Date, and ignores a value that is not a date', async () => {
    const el = await picker();
    el.selectedDate = new Date(2026, 1, 3);
    await el.updateComplete;
    expect(el.value).toBe('2026-02-03');
    el.value = '2026-02-30';
    await el.updateComplete;
    expect(el.value).toBe('');
    expect(texts(el)).toEqual(['month', 'day', 'year']);
  });

  describe('in a form', () => {
    it('submits YYYY-MM-DD, needs a date when required, and resets to its attribute', async () => {
      const form = await fixture<HTMLFormElement>(`<form lang="en-US">
        <win-date-picker name="born" value="1990-05-21"></win-date-picker>
        <win-date-picker name="due" required aria-label="Due"></win-date-picker>
      </form>`);
      const [born, due] = form.querySelectorAll('win-date-picker');
      expect([...new FormData(form)]).toEqual([['born', '1990-05-21']]);
      expect(form.checkValidity()).toBe(false);
      due.value = '2027-01-01';
      born.value = '2000-01-01';
      await settle(form);
      expect(form.checkValidity()).toBe(true);
      expect([...new FormData(form)]).toEqual([
        ['born', '2000-01-01'],
        ['due', '2027-01-01'],
      ]);
      form.reset();
      await settle(form);
      expect(born.value).toBe('1990-05-21');
      expect(due.value).toBe('');
    });
  });

  it('follows the value attribute until it is set', async () => {
    const el = await picker('value="2026-03-14"');
    el.setAttribute('value', '2026-04-01');
    await el.updateComplete;
    expect(texts(el)).toEqual(['April', '1', '2026']);
  });
});
