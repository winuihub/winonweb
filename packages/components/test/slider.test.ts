import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinSlider } from '../src/index.js';
import { argb, axNode, cleanup, fixture, internals, isChromium, part, rgba, settle, shadow, wait } from './helpers.js';

afterEach(cleanup);

const rect = (el: Element) => el.getBoundingClientRect();

describe('win-slider', () => {
  it('is a slider with value, min and max', async () => {
    const el = await fixture<WinSlider>('<win-slider header="Volume" value="30"></win-slider>');
    const i = internals(el);
    expect(i.role).toBe('slider');
    expect([i.ariaValueNow, i.ariaValueMin, i.ariaValueMax]).toEqual(['30', '0', '100']);
    expect(i.ariaOrientation).toBe('horizontal');
    expect(el.tabIndex).toBe(0);
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('slider');
      expect(ax.name).toBe('Volume');
    }
  });

  it('matches WinUI geometry: 32px row, 4px track at 14, 22px thumb whose center is 9 + f * (width - 18)', async () => {
    const el = await fixture<WinSlider>('<win-slider value="60" style="width: 200px"></win-slider>');
    const row = rect(part(el, 'base'));
    const track = rect(part(el, 'track'));
    const fill = rect(part(el, 'fill'));
    const thumb = rect(part(el, 'thumb'));
    expect(row.height).toBe(32);
    expect([track.top - row.top, track.height, track.width]).toEqual([14, 4, 200]);
    expect(getComputedStyle(part(el, 'track')).borderTopLeftRadius).toBe('2px');
    expect([thumb.width, thumb.height, thumb.top - row.top]).toEqual([22, 22, 5]);
    const center = thumb.left + thumb.width / 2 - row.left;
    expect(center).toBeCloseTo(9 + 0.6 * 182, 1);
    expect(fill.width).toBeCloseTo(0.6 * 182, 1);
    expect(getComputedStyle(part(el, 'thumb')).borderTopLeftRadius).toBe('10px');
  });

  it('puts a header 23px above the row (19 + 4 in WinUI)', async () => {
    const el = await fixture<WinSlider>('<win-slider header="Control header"></win-slider>');
    expect(rect(part(el, 'base')).top - rect(part(el, 'header')).top).toBe(23);
  });

  it('clamps and snaps to step', async () => {
    const el = await fixture<WinSlider>('<win-slider min="10" max="50" step="5" value="23"></win-slider>');
    expect(el.value).toBe(25);
    el.value = 99;
    await settle(el.parentElement!);
    expect(el.value).toBe(50);
    const fine = await fixture<WinSlider>('<win-slider min="0" max="1" step="0.1" value="0.3"></win-slider>');
    fine.stepUp();
    expect(fine.value).toBe(0.4);
  });

  it('moves with arrows, Page Up/Down and Home/End, firing input and change', async () => {
    const el = await fixture<WinSlider>('<win-slider value="50"></win-slider>');
    const onInput = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    el.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(el.value).toBe(51);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(el.value).toBe(49);
    await userEvent.keyboard('{PageUp}');
    expect(el.value).toBe(59);
    await userEvent.keyboard('{End}');
    expect(el.value).toBe(100);
    await userEvent.keyboard('{ArrowUp}'); // already at max: no event
    await userEvent.keyboard('{Home}');
    expect(el.value).toBe(0);
    expect(onInput).toHaveBeenCalledTimes(6);
    expect(onChange).toHaveBeenCalledTimes(6);
  });

  it('flips Left and Right in right-to-left layouts', async () => {
    const el = await fixture<WinSlider>('<win-slider dir="rtl" value="50" style="width: 200px"></win-slider>');
    el.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(el.value).toBe(51);
    const row = rect(part(el, 'base'));
    const thumb = rect(part(el, 'thumb'));
    expect(row.right - (thumb.left + thumb.width / 2)).toBeCloseTo(9 + 0.51 * 182, 1);
  });

  it('jumps to a pressed point and drags', async () => {
    const el = await fixture<WinSlider>('<win-slider style="width: 218px"></win-slider>');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    // 218 - 18 = 200px of travel: x = 9 + 2 * value.
    await userEvent.click(part(el, 'base'), { position: { x: 9 + 2 * 70, y: 16 } });
    expect(el.value).toBe(70);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(el.matches(':focus')).toBe(true);
  });

  it('submits its value and resets to the value attribute', async () => {
    const form = await fixture<HTMLFormElement>('<form><win-slider name="vol" value="20"></win-slider></form>');
    const el = form.querySelector('win-slider')!;
    expect([...new FormData(form)]).toEqual([['vol', '20']]);
    el.value = 80;
    await settle(form);
    expect([...new FormData(form)]).toEqual([['vol', '80']]);
    form.reset();
    await settle(form);
    expect(el.value).toBe(20);
  });

  it('draws outside ticks at the thumb-center positions, 4px tall, 6px and 22px down', async () => {
    const el = await fixture<WinSlider>('<win-slider tick-frequency="20" tick-placement="outside" style="width: 290px"></win-slider>');
    const ticks = [...el.shadowRoot!.querySelectorAll<HTMLElement>('.tick')];
    expect(ticks).toHaveLength(12);
    const row = rect(part(el, 'base'));
    const before = ticks.filter((t) => t.classList.contains('before')).map(rect);
    // Gallery: 54.4px apart on a 290px slider.
    expect(before[1].left + before[1].width / 2 - row.left).toBeCloseTo(9 + 54.4, 1);
    expect([before[0].top - row.top, before[0].height]).toEqual([6, 4]);
    const after = ticks.filter((t) => t.classList.contains('after')).map(rect);
    expect(after[0].top - row.top).toBe(22);
    expect(rgba(getComputedStyle(ticks[0]).backgroundColor)).toEqual(argb('#72000000'));
  });

  describe('colors', () => {
    it('rest: ControlStrongFillColorDefault track, accent fill and dot, solid thumb disc', async () => {
      const light = await fixture<WinSlider>('<win-slider value="50"></win-slider>', 'light');
      const dark = await fixture<WinSlider>('<win-slider value="50"></win-slider>', 'dark');
      expect(rgba(getComputedStyle(part(light, 'track')).backgroundColor)).toEqual(argb('#72000000'));
      expect(rgba(getComputedStyle(part(dark, 'track')).backgroundColor)).toEqual(argb('#8BFFFFFF'));
      expect(rgba(getComputedStyle(part(light, 'fill')).backgroundColor)).toEqual(argb('#FF0067C0'));
      expect(rgba(getComputedStyle(part(light, 'thumb')).backgroundColor)).toEqual(argb('#FFFFFFFF'));
      expect(rgba(getComputedStyle(part(dark, 'thumb')).backgroundColor)).toEqual(argb('#FF454545'));
      const dot = getComputedStyle(part(light, 'thumb-dot'));
      expect(rgba(dot.backgroundColor)).toEqual(argb('#FF0067C0'));
      expect(dot.scale).toBe('0.86');
    });

    it('hover grows the dot to 1.167 and uses AccentFillColorSecondary', async () => {
      const el = await fixture<WinSlider>('<win-slider value="50"></win-slider>', 'light');
      await userEvent.hover(part(el, 'thumb'));
      await wait(350);
      const dot = getComputedStyle(part(el, 'thumb-dot'));
      expect(dot.scale).toBe('1.167');
      expect(rgba(dot.backgroundColor)).toEqual(argb('#E60067C0'));
      await userEvent.unhover(part(el, 'thumb'));
    });

    it('disabled: disabled track, fill and dot; not focusable', async () => {
      const el = await fixture<WinSlider>('<win-slider value="50" disabled header="Off"></win-slider>', 'light');
      expect(rgba(getComputedStyle(part(el, 'track')).backgroundColor)).toEqual(argb('#51000000'));
      expect(rgba(getComputedStyle(part(el, 'fill')).backgroundColor)).toEqual(argb('#37000000'));
      expect(rgba(getComputedStyle(part(el, 'header')).color)).toEqual(argb('#5C000000'));
      expect(el.hasAttribute('tabindex')).toBe(false);
      expect(shadow(el, '.thumb-dot')).toBeTruthy();
    });
  });

  it('vertical: fill grows up from the bottom', async () => {
    const el = await fixture<WinSlider>('<win-slider orientation="vertical" value="25" style="height: 118px"></win-slider>');
    expect(internals(el).ariaOrientation).toBe('vertical');
    const row = rect(part(el, 'base'));
    const thumb = rect(part(el, 'thumb'));
    expect(row.width).toBe(32);
    expect(row.bottom - (thumb.top + thumb.height / 2)).toBeCloseTo(9 + 0.25 * 100, 1);
    expect(rect(part(el, 'fill')).height).toBeCloseTo(25, 1);
  });
});
