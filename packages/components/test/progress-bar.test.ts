import { afterEach, describe, expect, it } from 'vitest';
import type { WinProgressBar } from '../src/index.js';
import { argb, axNode, cleanup, fixture, internals, isChromium, part, rgba, settle, shadow, wait } from './helpers.js';

afterEach(cleanup);

describe('win-progress-bar', () => {
  it('is a progressbar with its value, and drops the value while indeterminate', async () => {
    const el = await fixture<WinProgressBar>('<win-progress-bar value="61" label="Download"></win-progress-bar>');
    const i = internals(el);
    expect(i.role).toBe('progressbar');
    expect([i.ariaValueNow, i.ariaValueMin, i.ariaValueMax]).toEqual(['61', '0', '100']);
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('progressbar');
      expect(ax.name).toBe('Download');
    }
    el.indeterminate = true;
    await settle(el.parentElement!);
    expect(i.ariaValueNow).toBeNull();
    expect(el.hasAttribute('tabindex')).toBe(false);
  });

  it('matches WinUI geometry: 3px row, 1px centred track, 3px rounded indicator sized to the value', async () => {
    const el = await fixture<WinProgressBar>('<win-progress-bar value="61" style="width: 200px"></win-progress-bar>');
    const base = part(el, 'base').getBoundingClientRect();
    const track = part(el, 'track').getBoundingClientRect();
    const indicator = part(el, 'indicator').getBoundingClientRect();
    expect(base.height).toBe(3);
    expect([track.top - base.top, track.height, track.width]).toEqual([1, 1, 200]);
    expect([indicator.height, indicator.width]).toEqual([3, 122]);
    expect(getComputedStyle(part(el, 'indicator')).borderTopLeftRadius).toBe('1.5px');
  });

  it('clamps the indicator to the range', async () => {
    const el = await fixture<WinProgressBar>('<win-progress-bar min="10" max="20" value="25" style="width: 100px"></win-progress-bar>');
    expect(part(el, 'indicator').getBoundingClientRect().width).toBe(100);
    expect(internals(el).ariaValueNow).toBe('20');
  });

  describe('colors', () => {
    it('ControlStrongStrokeColorDefault track and accent indicator', async () => {
      const light = await fixture<WinProgressBar>('<win-progress-bar value="50"></win-progress-bar>', 'light');
      const dark = await fixture<WinProgressBar>('<win-progress-bar value="50"></win-progress-bar>', 'dark');
      expect(rgba(getComputedStyle(part(light, 'track')).backgroundColor)).toEqual(argb('#72000000'));
      expect(rgba(getComputedStyle(part(light, 'indicator')).backgroundColor)).toEqual(argb('#FF0067C0'));
      expect(rgba(getComputedStyle(part(dark, 'indicator')).backgroundColor)).toEqual(argb('#FF4CC2FF'));
    });

    it('paused: SystemFillColorCaution; error: SystemFillColorCritical (XAML values in dark)', async () => {
      const paused = await fixture<WinProgressBar>('<win-progress-bar value="50" paused></win-progress-bar>', 'light');
      const pausedDark = await fixture<WinProgressBar>('<win-progress-bar value="50" paused></win-progress-bar>', 'dark');
      const error = await fixture<WinProgressBar>('<win-progress-bar value="50" error></win-progress-bar>', 'light');
      const errorDark = await fixture<WinProgressBar>('<win-progress-bar value="50" error></win-progress-bar>', 'dark');
      const color = (el: WinProgressBar) => rgba(getComputedStyle(part(el, 'indicator')).backgroundColor);
      expect(color(paused)).toEqual(argb('#FF9D5D00'));
      expect(color(pausedDark)).toEqual(argb('#FFFCE100'));
      expect(color(error)).toEqual(argb('#FFC42B1C'));
      expect(color(errorDark)).toEqual(argb('#FFFF99A4'));
    });
  });

  describe('indeterminate', () => {
    it('hides the track and runs a 40% and a 60% segment on a 2s loop', async () => {
      const el = await fixture<WinProgressBar>('<win-progress-bar indeterminate style="width: 200px"></win-progress-bar>');
      expect(getComputedStyle(part(el, 'track')).display).toBe('none');
      const one = shadow(el, '.segment.one');
      const two = shadow(el, '.segment.two');
      expect(one.getBoundingClientRect().width).toBe(80);
      expect(two.getBoundingClientRect().width).toBe(120);
      expect(getComputedStyle(one).animationName).toBe('win-progress-one');
      expect(getComputedStyle(two).animationDuration).toBe('2s');
      expect(getComputedStyle(two).animationIterationCount).toBe('infinite');
    });

    it('paused or error: a single full-width bar in the state color', async () => {
      const el = await fixture<WinProgressBar>('<win-progress-bar indeterminate paused style="width: 200px"></win-progress-bar>', 'light');
      await wait(900);
      const two = shadow(el, '.segment.two');
      const box = two.getBoundingClientRect();
      const base = part(el, 'base').getBoundingClientRect();
      expect([box.left, box.width]).toEqual([base.left, 200]);
      expect(getComputedStyle(shadow(el, '.segment.one')).display).toBe('none');
      expect(rgba(getComputedStyle(two).backgroundColor)).toEqual(argb('#FF9D5D00'));
    });
  });
});
