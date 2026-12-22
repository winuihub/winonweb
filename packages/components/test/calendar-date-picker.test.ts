import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinCalendarDatePicker, WinCalendarView, WinFlyout } from '../src/index.js';
import { axNode, cleanup, fixture, isChromium, part, rgba, settle, shadow, tokenValue } from './helpers.js';

afterEach(cleanup);

const rect = (el: Element) => el.getBoundingClientRect();
const view = (el: WinCalendarDatePicker) => shadow(el, 'win-calendar-view') as WinCalendarView;
const flyout = (el: WinCalendarDatePicker) => shadow(el, 'win-flyout') as WinFlyout;
const text = (el: WinCalendarDatePicker) => part(el, 'text').textContent!.trim();
const heading = (el: WinCalendarDatePicker) => part(view(el), 'header').textContent!.trim();
const day = (el: WinCalendarDatePicker, n: number) =>
  [...view(el).shadowRoot!.querySelectorAll<HTMLElement>('.cell:not(.out)')].find((c) => c.querySelector('.text')?.textContent === String(n))!;
const focusedDay = (el: WinCalendarDatePicker) => view(el).shadowRoot!.activeElement?.getAttribute('aria-label');

async function picker(attributes = '', lang = 'en-US'): Promise<WinCalendarDatePicker> {
  const wrap = await fixture(`<div lang="${lang}" style="padding: 10px 200px 400px"><win-calendar-date-picker ${attributes}></win-calendar-date-picker></div>`);
  return wrap.querySelector('win-calendar-date-picker')!;
}

async function open(el: WinCalendarDatePicker): Promise<void> {
  await userEvent.click(part(el, 'base'));
  await vi.waitFor(() => expect(view(el).shadowRoot!.activeElement?.classList.contains('cell')).toBe(true));
}

describe('win-calendar-date-picker', () => {
  it('shows the short date, or the placeholder', async () => {
    const el = await picker('value="2026-03-14"');
    expect(text(el)).toBe('3/14/26');
    el.value = '';
    await el.updateComplete;
    expect(text(el)).toBe('select a date');
    el.placeholder = 'Any day';
    await el.updateComplete;
    expect(text(el)).toBe('Any day');
    expect(text(await picker('value="2026-03-14" date-style="long"'))).toBe('March 14, 2026');
    expect(text(await picker('value="2026-03-14"', 'de-DE'))).toBe('14.03.26');
  });

  it('matches WinUI geometry: 32 tall, as wide as its text and the glyph', async () => {
    const el = await picker('value="2026-03-14"');
    const base = rect(part(el, 'base'));
    expect(base.height).toBe(32);
    const inner = document.createRange();
    inner.selectNodeContents(part(el, 'text'));
    const line = inner.getBoundingClientRect();
    expect(line.left - base.left).toBeCloseTo(12, 0);
    // The glyph's column is 32; the width is rounded up to whole pixels.
    expect(base.right - line.right).toBeGreaterThanOrEqual(31.9);
    expect(base.right - line.right).toBeLessThan(33.1);
    const wide = await picker('value="2026-03-14" style="width: 300px"');
    expect(rect(part(wide, 'base')).width).toBe(300);
    expect(rect(shadow(wide, '.glyph')).right).toBeCloseTo(rect(part(wide, 'base')).right, 0);
  });

  it('has a gray glyph until there is a date', async () => {
    const el = await picker();
    const color = () => rgba(getComputedStyle(shadow(el, '.glyph')).color);
    expect(color()).toEqual(rgba(tokenValue(el, '--win-text-fill-color-secondary', 'color')));
    el.value = '2026-03-14';
    await el.updateComplete;
    expect(color()).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary', 'color')));
  });

  it('opens the calendar 4 below, centered, on the date', async () => {
    const el = await picker('value="2026-03-14"');
    const opened = vi.fn();
    el.addEventListener('open', opened);
    await open(el);
    expect(el.open).toBe(true);
    expect(opened).toHaveBeenCalledTimes(1);
    expect(part(el, 'base').getAttribute('aria-expanded')).toBe('true');
    expect(heading(el)).toBe('March 2026');
    expect(focusedDay(el)).toBe('Saturday, March 14, 2026');
    await vi.waitFor(() => {
      const base = rect(part(el, 'base'));
      const box = rect(view(el));
      expect([box.width, box.height]).toEqual([300, 352]);
      expect(box.top - base.bottom).toBeCloseTo(4, 0);
      expect(Math.abs(box.left + 150 - (base.left + base.width / 2))).toBeLessThanOrEqual(1);
    });
  });

  it('takes the day that is chosen and closes', async () => {
    const el = await picker('value="2026-03-14"');
    const change = vi.fn();
    const input = vi.fn();
    const closed = vi.fn();
    el.addEventListener('change', change);
    el.addEventListener('input', input);
    el.addEventListener('close', closed);
    await open(el);
    await userEvent.click(day(el, 20));
    await vi.waitFor(() => expect(closed).toHaveBeenCalledTimes(1));
    expect([el.open, el.value, text(el)]).toEqual([false, '2026-03-20', '3/20/26']);
    expect(el.date!.getDate()).toBe(20);
    expect([change.mock.calls.length, input.mock.calls.length]).toEqual([1, 1]);
    expect(el.shadowRoot!.activeElement).toBe(part(el, 'base'));
  });

  it('clears the date when it is chosen again, and stays open', async () => {
    const el = await picker('value="2026-03-14"');
    await open(el);
    await userEvent.click(day(el, 14));
    await settle(el.parentElement!);
    expect([el.open, el.value, el.date, text(el)]).toEqual([true, '', null, 'select a date']);
  });

  it('works from the keyboard, and Escape changes nothing', async () => {
    const el = await picker('value="2026-03-14"');
    part(el, 'base').focus();
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(focusedDay(el)).toBe('Saturday, March 14, 2026'));
    await userEvent.keyboard('{ArrowRight}{Escape}');
    await vi.waitFor(() => expect(flyout(el).open).toBe(false));
    expect([el.open, el.value]).toEqual([false, '2026-03-14']);
    expect(el.shadowRoot!.activeElement).toBe(part(el, 'base'));
    await userEvent.keyboard(' ');
    await vi.waitFor(() => expect(focusedDay(el)).toBe('Saturday, March 14, 2026'));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await vi.waitFor(() => expect(el.open).toBe(false));
    expect(el.value).toBe('2026-03-21');
  });

  it('opens and closes from script, each time in its own view', async () => {
    const el = await picker('value="2026-03-14" display-mode="decade"');
    el.open = true;
    await vi.waitFor(() => expect(flyout(el).open).toBe(true));
    await settle(el.shadowRoot!);
    expect(heading(el)).toBe('2020 - 2029');
    view(el).displayMode = 'month';
    el.open = false;
    await vi.waitFor(() => expect(flyout(el).open).toBe(false));
    el.open = true;
    await vi.waitFor(() => expect(flyout(el).open).toBe(true));
    await settle(el.shadowRoot!);
    expect(heading(el)).toBe('2020 - 2029');
  });

  it('passes its range and its days on to the calendar', async () => {
    const el = await picker('value="2026-03-14" min="2026-03-10" max="2026-03-20" first-day-of-week="monday" group-labels no-today-highlight');
    el.blackout = (d) => d.getDate() === 16;
    await open(el);
    const v = view(el);
    expect([v.min, v.max, v.firstDayOfWeek, v.groupLabelVisible, v.todayHighlighted]).toEqual(['2026-03-10', '2026-03-20', 'monday', true, false]);
    expect(day(el, 9)).toBeUndefined();
    // Playwright does not click what is aria-disabled.
    day(el, 16).click();
    await settle(el.parentElement!);
    expect([el.open, el.value]).toEqual([true, '2026-03-14']);
  });

  it('is submitted, required and reset with its form', async () => {
    const form = await fixture<HTMLFormElement>(
      '<form lang="en-US"><win-calendar-date-picker name="due" required value="2026-03-14"></win-calendar-date-picker></form>',
    );
    const el = form.querySelector('win-calendar-date-picker')!;
    expect([...new FormData(form)]).toEqual([['due', '2026-03-14']]);
    expect(form.checkValidity()).toBe(true);
    el.date = null;
    await el.updateComplete;
    expect([...new FormData(form)]).toEqual([]);
    expect(form.checkValidity()).toBe(false);
    form.reset();
    await el.updateComplete;
    expect([el.value, form.checkValidity()]).toEqual(['2026-03-14', true]);
  });

  it('does nothing while disabled', async () => {
    const el = await picker('value="2026-03-14" disabled');
    expect(part(el, 'base')).toHaveProperty('disabled', true);
    el.open = true;
    await settle(el.parentElement!);
    await vi.waitFor(() => expect(el.open).toBe(false));
    expect(flyout(el).open).toBe(false);
  });

  it('is a button named by its header and the date', async () => {
    const el = await picker('header="Due date" description="When it is due" value="2026-03-14"');
    expect(part(el, 'base').getAttribute('aria-haspopup')).toBe('dialog');
    expect(rect(part(el, 'base')).top - rect(part(el, 'header')).bottom).toBeCloseTo(7, 0);
    const bare = await picker('label="Due" value="2026-03-14"');
    if (isChromium) {
      const node = await axNode(part(el, 'base'));
      expect([node.role, node.name]).toEqual(['button', 'Due date 3/14/26']);
      expect((await axNode(part(bare, 'base'))).name).toBe('Due, 3/14/26');
    }
  });
});
