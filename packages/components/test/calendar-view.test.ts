import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinCalendarView } from '../src/index.js';
import { axNode, cleanup, fixture, isChromium, part, rgba, settle, shadow, tokenValue } from './helpers.js';

afterEach(cleanup);

const rect = (el: Element) => el.getBoundingClientRect();
const cells = (el: WinCalendarView) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.cell')];
const texts = (el: WinCalendarView) => cells(el).map((c) => c.querySelector('.text')?.textContent ?? '');
const heading = (el: WinCalendarView) => part(el, 'header').textContent!.trim();
const names = (el: WinCalendarView) => [...el.shadowRoot!.querySelectorAll('.name')].map((n) => n.textContent!.trim());
const item = (cell: Element) => cell.querySelector<HTMLElement>('.item')!;
/** The day of the month shown, not its neighbours'. */
const day = (el: WinCalendarView, n: number) => cells(el).find((c) => !c.classList.contains('out') && c.querySelector('.text')?.textContent === String(n))!;
const focused = (el: WinCalendarView) => el.shadowRoot!.activeElement?.getAttribute('aria-label');

/** English, weeks from Sunday, unless the test says otherwise. */
async function calendar(attributes = '', { lang = 'en-US', dir = 'ltr' } = {}): Promise<WinCalendarView> {
  const first = attributes.includes('first-day-of-week') ? '' : 'first-day-of-week="sunday"';
  const wrap = await fixture(`<div lang="${lang}" dir="${dir}"><win-calendar-view ${first} ${attributes}></win-calendar-view></div>`);
  return wrap.querySelector('win-calendar-view')!;
}

async function press(el: WinCalendarView, key: string): Promise<void> {
  await userEvent.keyboard(key);
  await settle(el.parentElement!);
}

async function click(el: WinCalendarView, target: Element): Promise<void> {
  await userEvent.click(target);
  await settle(el.parentElement!);
}

describe('win-calendar-view', () => {
  it('matches WinUI geometry: 300 by 352, days of 42 with round items of 40', async () => {
    const el = await calendar('value="2026-12-09"');
    const box = rect(el);
    expect([box.width, box.height]).toEqual([300, 352]);
    const at = (e: Element) => [rect(e).left - box.left, rect(e).top - box.top, rect(e).width, rect(e).height];
    expect(at(part(el, 'header'))).toEqual([8, 7, 204, 36]);
    expect(at(part(el, 'previous'))).toEqual([218, 7, 34, 36]);
    expect(at(part(el, 'next'))).toEqual([258, 7, 34, 36]);
    expect(cells(el)).toHaveLength(42);
    expect(at(cells(el)[0])).toEqual([3, 97, 42, 42]);
    expect(at(cells(el)[41])).toEqual([255, 307, 42, 42]);
    expect(at(item(cells(el)[0]))).toEqual([4, 98, 40, 40]);
  });

  it('has 73.5 by 74 months and years, and larger items when it is given more room', async () => {
    const el = await calendar('display-mode="year"');
    expect(cells(el)).toHaveLength(16);
    expect([rect(cells(el)[0]).width, rect(cells(el)[0]).height]).toEqual([73.5, 74]);
    expect([rect(item(cells(el)[0])).width, rect(item(cells(el)[0])).height]).toEqual([55.5, 56]);
    const wide = await calendar('style="width: 400px; height: 420px"');
    expect(rect(cells(wide)[0]).width).toBeCloseTo(394 / 7, 1);
    expect(rect(cells(wide)[0]).height).toBeCloseTo(320 / 6, 1);
  });

  it('shows the month of its date, from the week the 1st is in', async () => {
    const el = await calendar('value="2026-12-09"');
    expect(heading(el)).toBe('December 2026');
    expect(texts(el).slice(0, 4)).toEqual(['29', '30', '1', '2']);
    expect(texts(el).slice(-2)).toEqual(['8', '9']);
    expect(cells(el).filter((c) => c.classList.contains('out'))).toHaveLength(42 - 31);
    expect(names(el)).toEqual(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']);
    const monday = await calendar('value="2026-12-09" first-day-of-week="monday"');
    expect(names(monday)[0]).toBe('Mo');
    expect(texts(monday).slice(0, 2)).toEqual(['30', '1']);
  });

  it('names the months and the days in its language', async () => {
    const el = await calendar('value="2026-12-09"', { lang: 'de-DE' });
    expect(heading(el)).toBe('Dezember 2026');
    expect(names(el)).toEqual(['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']);
  });

  it('highlights today, unless told not to', async () => {
    const el = await calendar();
    const now = String(new Date().getDate());
    const cell = shadow(el, '.today');
    expect(cell.textContent!.trim()).toBe(now);
    expect(cell.getAttribute('aria-current')).toBe('date');
    expect(rgba(getComputedStyle(item(cell)).backgroundColor)).toEqual(rgba(tokenValue(el, '--win-accent-fill-color-default')));
    el.todayHighlighted = false;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.today')).toBeNull();
    expect(el.hasAttribute('no-today-highlight')).toBe(true);
  });

  it('selects a date on click, and deselects it on the next', async () => {
    const el = await calendar('value="2026-12-09"');
    const change = vi.fn();
    const input = vi.fn();
    el.addEventListener('change', change);
    el.addEventListener('input', input);
    expect(day(el, 9).getAttribute('aria-selected')).toBe('true');
    await click(el, day(el, 15));
    expect(el.value).toBe('2026-12-15');
    expect(day(el, 9).getAttribute('aria-selected')).toBe('false');
    expect(day(el, 15).classList.contains('selected')).toBe(true);
    await click(el, day(el, 15));
    expect(el.value).toBe('');
    expect(el.selectedDates).toEqual([]);
    expect([change.mock.calls.length, input.mock.calls.length]).toEqual([2, 2]);
  });

  it('selects several dates, or none', async () => {
    const el = await calendar('selection-mode="multiple" value="2026-12-09, 2026-12-10"');
    expect(el.selectedDates).toEqual(['2026-12-09', '2026-12-10']);
    await click(el, day(el, 17));
    await click(el, day(el, 9));
    expect(el.selectedDates).toEqual(['2026-12-10', '2026-12-17']);
    expect(shadow(el, '[role="grid"]').getAttribute('aria-multiselectable')).toBe('true');
    const none = await calendar('selection-mode="none"');
    await click(none, day(none, 9));
    expect(none.value).toBe('');
  });

  it('stays on its month when a day of the next one is selected', async () => {
    const el = await calendar('value="2026-12-09"');
    await click(el, cells(el)[41]);
    expect(el.value).toBe('2027-01-09');
    expect(heading(el)).toBe('December 2026');
    expect(cells(el)[41].tabIndex).toBe(0);
    await click(el, part(el, 'next'));
    expect(heading(el)).toBe('January 2027');
  });

  it('moves by a month with its buttons, and says so', async () => {
    const el = await calendar('value="2026-12-09"');
    const display = vi.fn();
    el.addEventListener('displaychanged', display);
    await click(el, part(el, 'next'));
    expect(heading(el)).toBe('January 2027');
    await click(el, part(el, 'previous'));
    await click(el, part(el, 'previous'));
    expect(heading(el)).toBe('November 2026');
    expect(display).toHaveBeenCalledTimes(3);
    expect(el.value).toBe('2026-12-09');
  });

  it('goes up to the year and the decade, and back down', async () => {
    const el = await calendar('value="2026-12-09"');
    await click(el, part(el, 'header'));
    expect([el.displayMode, heading(el)]).toEqual(['year', '2026']);
    expect(texts(el).slice(0, 4)).toEqual(['Jan', 'Feb', 'Mar', 'Apr']);
    expect(cells(el).filter((c) => c.classList.contains('out'))).toHaveLength(4);
    await click(el, part(el, 'header'));
    expect([el.displayMode, heading(el)]).toEqual(['decade', '2020 - 2029']);
    expect(part(el, 'header')).toHaveProperty('disabled', true);
    await click(el, cells(el).find((c) => c.textContent!.trim() === '2024')!);
    expect([el.displayMode, heading(el)]).toEqual(['year', '2024']);
    await click(el, cells(el)[1]);
    expect([el.displayMode, heading(el)]).toEqual(['month', 'February 2024']);
    // It is still on the 9th.
    expect(shadow(el, '.cell[tabindex="0"]').textContent!.trim()).toBe('9');
  });

  it('is one tab stop per part, the days on the selected one', async () => {
    const el = await calendar('value="2026-12-09"');
    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(part(el, 'header'));
    // WebKit skips buttons on Tab by default on a Mac, not here.
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    expect(focused(el)).toBe('Wednesday, December 9, 2026');
  });

  it('moves with the arrow keys, into the next month too', async () => {
    const el = await calendar('value="2026-12-30"');
    day(el, 30).focus();
    await press(el, '{ArrowLeft}');
    expect(focused(el)).toBe('Tuesday, December 29, 2026');
    await press(el, '{ArrowUp}');
    expect(focused(el)).toBe('Tuesday, December 22, 2026');
    await press(el, '{ArrowDown}{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(focused(el)).toBe('Friday, January 1, 2027');
    expect(heading(el)).toBe('January 2027');
    expect(el.value).toBe('2026-12-30');
    await press(el, '{Enter}');
    expect(el.value).toBe('2027-01-01');
    await press(el, ' ');
    expect(el.value).toBe('');
  });

  it('moves with Home, End, Page Up and Page Down, and changes the view with Ctrl', async () => {
    const el = await calendar('value="2026-12-31"');
    day(el, 31).focus();
    await press(el, '{Home}');
    expect(focused(el)).toBe('Tuesday, December 1, 2026');
    await press(el, '{End}');
    expect(focused(el)).toBe('Thursday, December 31, 2026');
    await press(el, '{PageUp}');
    expect(focused(el)).toBe('Monday, November 30, 2026');
    await press(el, '{PageDown}');
    expect(focused(el)).toBe('Wednesday, December 30, 2026');
    await press(el, '{Control>}{ArrowUp}{/Control}');
    expect([el.displayMode, focused(el)]).toEqual(['year', 'December 2026']);
    await press(el, '{ArrowUp}');
    expect(focused(el)).toBe('August 2026');
    await press(el, '{Control>}{ArrowUp}{/Control}');
    expect([el.displayMode, focused(el)]).toEqual(['decade', '2026']);
    await press(el, '{ArrowRight}{Enter}');
    expect([el.displayMode, focused(el)]).toEqual(['year', 'August 2027']);
    await press(el, '{Control>}{ArrowDown}{/Control}');
    expect([el.displayMode, focused(el)]).toEqual(['month', 'Monday, August 30, 2027']);
  });

  it('turns a page with the wheel', async () => {
    const el = await calendar('value="2026-12-09"');
    const view = shadow(el, '.view');
    const turn = async (deltaY: number) => {
      const e = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
      view.dispatchEvent(e);
      await el.updateComplete;
      return e.defaultPrevented;
    };
    expect(await turn(100)).toBe(true);
    expect(heading(el)).toBe('January 2027');
    await turn(-100);
    expect(heading(el)).toBe('December 2026');
  });

  it('keeps to its first and last date', async () => {
    const el = await calendar('value="2026-12-09" min="2026-12-05" max="2027-01-20"');
    expect(part(el, 'previous')).toHaveProperty('disabled', true);
    expect(part(el, 'next')).toHaveProperty('disabled', false);
    expect(day(el, 5)).toBeTruthy();
    expect(day(el, 4)).toBeUndefined();
    day(el, 9).focus();
    await press(el, '{ArrowUp}');
    expect(focused(el)).toBe('Wednesday, December 9, 2026');
    await press(el, '{PageUp}');
    expect(focused(el)).toBe('Saturday, December 5, 2026');
    await press(el, '{PageDown}');
    expect(heading(el)).toBe('January 2027');
    expect(part(el, 'next')).toHaveProperty('disabled', true);
    await press(el, '{Control>}{ArrowUp}{/Control}{ArrowLeft}{Enter}');
    expect(focused(el)).toBe('Saturday, December 5, 2026');
  });

  it('strikes through blackout days and does not select them', async () => {
    const el = await calendar('value="2026-12-09"');
    el.blackout = (d) => d.getDay() === 0 || d.getDay() === 6;
    await el.updateComplete;
    const sunday = day(el, 13);
    expect(sunday.classList.contains('blackout')).toBe(true);
    expect(sunday.getAttribute('aria-disabled')).toBe('true');
    // Playwright does not click what is aria-disabled.
    sunday.click();
    await el.updateComplete;
    expect(el.value).toBe('2026-12-09');
    await click(el, day(el, 14));
    expect(el.value).toBe('2026-12-14');
  });

  it('labels the first of each month when asked', async () => {
    const el = await calendar('group-labels value="2026-03-14"');
    expect([...el.shadowRoot!.querySelectorAll('.label')].map((l) => l.textContent)).toEqual(['Mar', 'Apr']);
  });

  it('is submitted, reset and disabled with its form', async () => {
    const form = await fixture<HTMLFormElement>(
      `<form lang="en-US"><fieldset><win-calendar-view name="day" value="2026-12-09"></win-calendar-view>
      <win-calendar-view name="days" selection-mode="multiple" value="2026-12-01,2026-12-02"></win-calendar-view></fieldset></form>`,
    );
    const [one, many] = form.querySelectorAll('win-calendar-view');
    expect([...new FormData(form)]).toEqual([['day', '2026-12-09'], ['days', '2026-12-01'], ['days', '2026-12-02']]);
    one.value = '2026-12-24';
    many.selectedDates = [];
    await settle(form);
    expect([...new FormData(form)]).toEqual([['day', '2026-12-24']]);
    form.reset();
    await settle(form);
    expect([one.value, many.selectedDates.length]).toEqual(['2026-12-09', 2]);
    form.querySelector('fieldset')!.disabled = true;
    await settle(form);
    expect([...new FormData(form)]).toEqual([]);
    expect(part(one, 'next')).toHaveProperty('disabled', true);
    expect(one.shadowRoot!.querySelector('.cell[tabindex="0"]')).toBeNull();
  });

  it('mirrors its header from right to left, but not its days, as WinUI', async () => {
    const el = await calendar('value="2026-12-09"', { dir: 'rtl' });
    expect(rect(part(el, 'next')).left).toBeLessThan(rect(part(el, 'header')).left);
    expect(rect(cells(el)[0]).left).toBeLessThan(rect(cells(el)[6]).left);
    day(el, 9).focus();
    await press(el, '{ArrowRight}');
    expect(focused(el)).toBe('Thursday, December 10, 2026');
  });

  it('is a named group with a grid of days', async () => {
    const el = await calendar('value="2026-12-09" label="Delivery"');
    const grid = shadow(el, '[role="grid"]');
    expect(grid.getAttribute('aria-label')).toBe('Delivery, December 2026');
    expect(shadow(el, '[role="columnheader"]').getAttribute('aria-label')).toBe('Sunday');
    if (isChromium) {
      const node = await axNode(el);
      expect([node.role, node.name]).toEqual(['group', 'Delivery']);
      expect((await axNode(day(el, 9))).name).toBe('Wednesday, December 9, 2026');
    }
  });
});
