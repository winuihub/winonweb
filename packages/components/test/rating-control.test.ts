import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinRatingControl } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, part, rgba, settle, tokenValue } from './helpers.js';

afterEach(cleanup);

const rect = (el: Element) => el.getBoundingClientRect();
const fronts = (el: WinRatingControl) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.front .star')];
const fills = (el: WinRatingControl) => fronts(el).map((s) => Number(s.style.getPropertyValue('--_w')));
const frontColor = (el: WinRatingControl) => rgba(getComputedStyle(el.shadowRoot!.querySelector('.front')!).color);

async function rating(attributes = ''): Promise<WinRatingControl> {
  return fixture<WinRatingControl>(`<win-rating-control label="Rating" ${attributes}></win-rating-control>`);
}

/** Click at the middle of star n (1-based). */
async function clickStar(el: WinRatingControl, n: number): Promise<void> {
  const stars = rect(part(el, 'stars'));
  await userEvent.click(part(el, 'stars'), { position: { x: (n - 1) * 24 + 8, y: stars.height / 2 } });
  await el.updateComplete;
}

describe('win-rating-control', () => {
  it('is a slider from 0 to the number of stars, with WinUI value strings', async () => {
    const el = await rating('value="3"');
    const i = internals(el);
    expect(i.role).toBe('slider');
    expect([i.ariaValueMin, i.ariaValueMax, i.ariaValueNow]).toEqual(['0', '5', '3']);
    expect(i.ariaValueText).toBe('Rating, 3 of 5');
    el.value = -1;
    await el.updateComplete;
    expect(i.ariaValueNow).toBe('0');
    expect(i.ariaValueText).toBe('Rating Unset');
    el.placeholderValue = 3.5;
    await el.updateComplete;
    expect(i.ariaValueText).toBe('Community Rating, 3.5 of 5');
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('slider');
      expect(ax.name).toBe('Rating');
    }
  });

  it('matches WinUI geometry: 16px stars 8 apart, 112 by 32, a caption 12 after the last star', async () => {
    const el = await rating('value="3"');
    expect([rect(el).width, rect(el).height]).toEqual([112, 32]);
    const stars = [...el.shadowRoot!.querySelectorAll<HTMLElement>('.stars > .star')].map(rect);
    expect(stars.map((s) => s.left - rect(el).left)).toEqual([0, 24, 48, 72, 96]);
    expect(stars[0].width).toBe(16);
    expect(stars[0].top - rect(el).top).toBe(8);
    const captioned = await rating('value="4" caption="(1,024)"');
    expect(rect(part(captioned, 'caption')).left - rect(captioned).left).toBe(124);
    expect(rect(captioned).width).toBeCloseTo(124 + rect(part(captioned, 'caption')).width, 1);
  });

  it('fills stars up to the value, a fraction as part of a star', async () => {
    const el = await rating('value="2.5"');
    expect(fills(el)).toEqual([1, 1, 0.5, 0, 0]);
    expect(frontColor(el)).toEqual(rgba(tokenValue(el, '--win-accent-fill-color-default', 'color')));
  });

  it('shows the placeholder in the primary text color until there is a rating', async () => {
    const el = await rating('placeholder-value="3.5"');
    expect(el.value).toBe(-1);
    expect(fills(el)).toEqual([1, 1, 1, 0.5, 0]);
    expect(frontColor(el)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary', 'color')));
    el.value = 2;
    await el.updateComplete;
    expect(fills(el)).toEqual([1, 1, 0, 0, 0]);
  });

  it('keeps the value between 1 and the number of stars, and anything below 0 is none', async () => {
    const el = await rating();
    el.value = 0.4;
    expect(el.value).toBe(1);
    el.value = 9;
    expect(el.value).toBe(5);
    el.value = -3;
    expect(el.value).toBe(-1);
    el.value = 4;
    el.maxRating = 3;
    expect(el.value).toBe(3);
  });

  it('rates with a click, and clears on clicking the same star again', async () => {
    const el = await rating();
    const changes = vi.fn();
    el.addEventListener('change', changes);
    await clickStar(el, 4);
    expect(el.value).toBe(4);
    await clickStar(el, 2);
    expect(el.value).toBe(2);
    await clickStar(el, 2);
    expect(el.value).toBe(-1);
    expect(changes).toHaveBeenCalledTimes(3);
  });

  it('does not clear with no-clear', async () => {
    const el = await rating('value="2" no-clear');
    expect(el.clearEnabled).toBe(false);
    await clickStar(el, 2);
    expect(el.value).toBe(2);
  });

  it('shows the rating under the mouse, in accent when there is a rating and gray when not', async () => {
    const el = await rating();
    await userEvent.hover(part(el, 'stars'), { position: { x: 3 * 24 + 8, y: 16 } });
    await vi.waitFor(() => expect(fills(el)).toEqual([1, 1, 1, 1, 0]));
    expect(frontColor(el)).toEqual(rgba(tokenValue(el, '--win-control-alt-fill-color-tertiary', 'color')));
    el.value = 1;
    await el.updateComplete;
    expect(frontColor(el)).toEqual(rgba(tokenValue(el, '--win-accent-fill-color-default', 'color')));
    await userEvent.unhover(part(el, 'stars'));
    await vi.waitFor(() => expect(fills(el)).toEqual([1, 0, 0, 0, 0]));
  });

  it('follows WinUI keys: arrows by one, Home clears, End is the last star', async () => {
    const el = await rating();
    const changes = vi.fn();
    el.addEventListener('change', changes);
    el.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(el.value).toBe(1);
    await userEvent.keyboard('{ArrowRight}{ArrowUp}');
    expect(el.value).toBe(3);
    await userEvent.keyboard('{ArrowLeft}{ArrowDown}');
    expect(el.value).toBe(1);
    await userEvent.keyboard('{End}');
    expect(el.value).toBe(5);
    // The last star again from the keyboard keeps it.
    await userEvent.keyboard('{ArrowRight}');
    expect(el.value).toBe(5);
    await userEvent.keyboard('{Home}');
    expect(el.value).toBe(-1);
    expect(changes).toHaveBeenCalledTimes(7);
  });

  it('starts the keys at initial-set-value, and a fraction goes to a whole star', async () => {
    const el = await rating('initial-set-value="3"');
    el.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(el.value).toBe(3);
    el.value = 2.5;
    await userEvent.keyboard('{ArrowLeft}');
    expect(el.value).toBe(2);
    el.value = 2.5;
    await userEvent.keyboard('{ArrowRight}');
    expect(el.value).toBe(3);
  });

  it('reverses Left and Right from right to left', async () => {
    const wrap = await fixture(`<div dir="rtl"><win-rating-control label="Rating" value="2"></win-rating-control></div>`);
    const el = wrap.querySelector('win-rating-control')!;
    el.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(el.value).toBe(3);
    await userEvent.keyboard('{ArrowUp}');
    expect(el.value).toBe(4);
    // The first star is on the right.
    const first = el.shadowRoot!.querySelector('.stars > .star')!;
    expect(rect(first).right).toBe(rect(el).right);
  });

  it('does not change when read-only or disabled', async () => {
    const el = await rating('value="2" readonly');
    expect(internals(el).ariaReadOnly).toBe('true');
    el.focus();
    await userEvent.keyboard('{ArrowRight}');
    await clickStar(el, 4);
    expect(el.value).toBe(2);
    const off = await rating('value="2" disabled');
    expect(off.tabIndex).toBe(-1);
    await clickStar(off, 4).catch(() => {});
    expect(off.value).toBe(2);
    expect(frontColor(off)).toEqual(rgba(tokenValue(off, '--win-text-fill-color-disabled', 'color')));
  });

  it('submits its rating, needs one when required, and resets to its attribute', async () => {
    const form = await fixture<HTMLFormElement>(`<form>
      <win-rating-control name="stars" value="4" label="Stars"></win-rating-control>
      <win-rating-control name="other" required label="Other"></win-rating-control>
    </form>`);
    const [stars, other] = form.querySelectorAll('win-rating-control');
    expect([...new FormData(form)]).toEqual([['stars', '4']]);
    expect(form.checkValidity()).toBe(false);
    other.value = 2;
    stars.value = -1;
    await settle(form);
    expect(form.checkValidity()).toBe(true);
    expect([...new FormData(form)]).toEqual([['other', '2']]);
    form.reset();
    await settle(form);
    expect([stars.value, other.value]).toEqual([4, -1]);
  });

  it('draws as many stars as max-rating', async () => {
    const el = await rating('max-rating="10" value="7"');
    expect(fronts(el)).toHaveLength(10);
    expect(rect(el).width).toBe(10 * 16 + 9 * 8);
    expect(fills(el).filter((f) => f === 1)).toHaveLength(7);
  });
});
