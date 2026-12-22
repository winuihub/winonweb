import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinTimePicker } from '../src/index.js';
import { axNode, cleanup, fixture, isChromium, part, settle } from './helpers.js';

afterEach(cleanup);

const rect = (el: Element) => el.getBoundingClientRect();
const cells = (el: WinTimePicker) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('[part~="field"]')];
const texts = (el: WinTimePicker) => cells(el).map((c) => c.textContent!.trim());
const column = (el: WinTimePicker, key: string) => el.shadowRoot!.querySelector<HTMLElement>(`.column[data-key="${key}"]`)!;
const keys = (el: WinTimePicker) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.column')].map((c) => c.dataset.key);
const valueText = (el: WinTimePicker, key: string) => column(el, key).getAttribute('aria-valuetext');
const isOpen = (el: WinTimePicker) => part(el, 'flyout').matches(':popover-open');

async function picker(attributes = '', lang = 'en-US'): Promise<WinTimePicker> {
  const wrap = await fixture(`<div lang="${lang}" style="padding: 220px 20px"><win-time-picker ${attributes}></win-time-picker></div>`);
  return wrap.querySelector('win-time-picker')!;
}

async function open(el: WinTimePicker): Promise<void> {
  await userEvent.click(part(el, 'base'));
  await settle(el.parentElement!);
  await vi.waitFor(() => expect(isOpen(el)).toBe(true));
}

describe('win-time-picker', () => {
  it('is a button named by its header and the time', async () => {
    const el = await picker('header="Alarm" value="13:45"');
    const base = part(el, 'base');
    expect(base.getAttribute('role')).toBe('button');
    expect(base.getAttribute('aria-haspopup')).toBe('dialog');
    expect(el.value).toBe('13:45');
    if (isChromium) expect((await axNode(base)).name).toBe('Alarm 1 45 PM');
  });

  it('shows a 12-hour clock in English: hour, minute and AM or PM', async () => {
    const empty = await picker('aria-label="Time"');
    expect(texts(empty)).toEqual(['hour', 'minute', 'AM']);
    const el = await picker('value="13:45"');
    expect(texts(el)).toEqual(['1', '45', 'PM']);
    el.value = '00:05';
    await el.updateComplete;
    expect(texts(el)).toEqual(['12', '05', 'AM']);
  });

  it('shows a 24-hour clock where the language has one, or when asked', async () => {
    const de = await picker('value="13:45"', 'de');
    expect(texts(de)).toEqual(['13', '45']);
    const el = await picker('value="09:05" clock-identifier="24HourClock"');
    expect(texts(el)).toEqual(['9', '05']);
    const us = await picker('value="13:45" clock-identifier="12HourClock"', 'de');
    expect(texts(us).slice(0, 2)).toEqual(['1', '45']);
  });

  it('matches WinUI geometry: at least 242 wide, 30 tall, equal fields', async () => {
    const el = await picker('value="13:45"');
    const base = rect(part(el, 'base'));
    expect([base.width, base.height]).toEqual([242, 30]);
    const widths = cells(el).map((c) => rect(c).width);
    expect(widths[0]).toBeCloseTo(widths[1], 1);
    expect(widths[1]).toBeCloseTo(widths[2], 1);
    const wide = await picker('value="13:45" style="width: 400px"');
    expect(rect(part(wide, 'base')).width).toBe(400);
  });

  it('opens with hour, minute and period columns, the hour and minute looping', async () => {
    const el = await picker('value="13:45"');
    await open(el);
    expect(keys(el)).toEqual(['hour', 'minute', 'period']);
    expect([valueText(el, 'hour'), valueText(el, 'minute'), valueText(el, 'period')]).toEqual(['1', '45', 'PM']);
    expect(rect(part(el, 'flyout')).width).toBe(242);
    expect(column(el, 'hour').getAttribute('aria-valuemax')).toBe('11');
    expect(column(el, 'minute').getAttribute('aria-valuemax')).toBe('59');
    expect(column(el, 'period').querySelector('.step.down')).toBe(null);
  });

  it('turns AM into PM with the period column, and wraps the hour', async () => {
    const el = await picker('value="11:30"');
    const changes = vi.fn();
    el.addEventListener('change', changes);
    await open(el);
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(valueText(el, 'hour')).toBe('12'));
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(isOpen(el)).toBe(false));
    // 11 AM went to 12 AM (midnight), then to 12 PM.
    expect(el.value).toBe('12:30');
    expect(changes).toHaveBeenCalledTimes(1);
  });

  it('offers minutes in steps of minute-increment, rounding the time down to one', async () => {
    const el = await picker('value="07:31" minute-increment="15"');
    await open(el);
    expect(valueText(el, 'minute')).toBe('30');
    expect(column(el, 'minute').getAttribute('aria-valuemax')).toBe('3');
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(el.value).toBe('07:45'));
  });

  it('runs the hour from 0 to 23 on a 24-hour clock', async () => {
    const el = await picker('value="23:00" clock-identifier="24HourClock"');
    await open(el);
    expect(keys(el)).toEqual(['hour', 'minute']);
    expect(column(el, 'hour').getAttribute('aria-valuemax')).toBe('23');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(el.value).toBe('00:00'));
  });

  it('ignores a value that is not a time, and takes seconds without keeping them', async () => {
    const el = await picker();
    el.value = '25:00';
    expect(el.value).toBe('');
    el.value = '08:15:30';
    expect(el.value).toBe('08:15');
  });

  it('submits HH:MM in a form, and resets to its attribute', async () => {
    const form = await fixture<HTMLFormElement>(`<form lang="en-US">
      <win-time-picker name="at" value="13:45"></win-time-picker>
      <win-time-picker name="by" required aria-label="By"></win-time-picker>
    </form>`);
    const [at, by] = form.querySelectorAll('win-time-picker');
    expect([...new FormData(form)]).toEqual([['at', '13:45']]);
    expect(form.checkValidity()).toBe(false);
    by.value = '09:00';
    at.value = '10:00';
    await settle(form);
    expect(form.checkValidity()).toBe(true);
    form.reset();
    await settle(form);
    expect([at.value, by.value]).toEqual(['13:45', '']);
  });
});
