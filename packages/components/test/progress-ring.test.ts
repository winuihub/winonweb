import { afterEach, describe, expect, it } from 'vitest';
import type { WinProgressRing } from '../src/index.js';
import { progressRingTrim } from '../src/index.js';
import { argb, cleanup, fixture, internals, part, rgba, settle, wait } from './helpers.js';

afterEach(cleanup);

const DET_C = 2 * Math.PI * 14.16;
const dash = (el: WinProgressRing) => parseFloat(part(el, 'arc').getAttribute('stroke-dasharray')!.split(' ')[0]);

describe('win-progress-ring', () => {
  it('spins by default: 32x32, an 80-unit visual with radius 35 and stroke 7.5, 2s linear loop', async () => {
    const el = await fixture<WinProgressRing>('<win-progress-ring></win-progress-ring>', 'light');
    expect(el.isIndeterminate).toBe(true);
    const r = el.getBoundingClientRect();
    expect([r.width, r.height]).toEqual([32, 32]);
    const svg = part(el, 'base');
    expect(svg.getAttribute('viewBox')).toBe('0 0 80 80');
    const arc = part(el, 'arc');
    expect(arc.getAttribute('r')).toBe('35');
    expect(arc.getAttribute('stroke-width')).toBe('7.5');
    const s = getComputedStyle(arc);
    expect(s.animationName).toBe('win-progress-ring-spin');
    expect(s.animationDuration).toBe('2s');
    expect(s.animationTimingFunction).toBe('linear');
    expect(s.animationIterationCount).toBe('infinite');
    expect(s.strokeLinecap).toBe('round');
    expect(rgba(s.stroke)).toEqual(argb('#FF0067C0'));
    expect(rgba(getComputedStyle(part(el, 'track')).stroke)[3]).toBe(0);
  });

  it('scales the visual with the size: radius 0.4375 and stroke 0.09375 of it', async () => {
    const el = await fixture<WinProgressRing>('<win-progress-ring style="width: 60px; height: 60px"></win-progress-ring>');
    // Firefox's client rect for an SVG shape includes the stroke; the geometry box does not.
    const scale = part(el, 'base').getBoundingClientRect().width / 80;
    const bbox = (part(el, 'arc') as unknown as SVGGraphicsElement).getBBox();
    expect(bbox.width * scale).toBeCloseTo(52.5, 3);
    expect(Number(part(el, 'arc').getAttribute('stroke-width')) * scale).toBeCloseTo(5.625, 3);
    const small = await fixture<WinProgressRing>('<win-progress-ring style="width: 4px; height: 4px"></win-progress-ring>');
    expect(small.getBoundingClientRect().width).toBe(16);
  });

  it('is accent-colored in dark theme and takes color as WinUI Foreground', async () => {
    const dark = await fixture<WinProgressRing>('<win-progress-ring value="40"></win-progress-ring>', 'dark');
    expect(rgba(getComputedStyle(part(dark, 'arc')).stroke)).toEqual(argb('#FF4CC2FF'));
    const red = await fixture<WinProgressRing>('<win-progress-ring value="40" style="color: rgb(255, 0, 0)"></win-progress-ring>');
    expect(rgba(getComputedStyle(part(red, 'arc')).stroke)).toEqual([255, 0, 0, 1]);
  });

  it('maps progress to the trim as ProgressRingDeterminate does', () => {
    expect(progressRingTrim(0)).toBe(null);
    expect(progressRingTrim(0.008)).toBe(null);
    expect(progressRingTrim(0.0083)).toBeCloseTo(0.0001, 6);
    expect(progressRingTrim(0.61)).toBeCloseTo(0.61, 6);
    expect(progressRingTrim(0.9833)).toBeCloseTo(0.9667, 6);
    expect(progressRingTrim(0.9875)).toBeCloseTo(0.98335, 4);
    expect(progressRingTrim(1)).toBe(1);
  });

  it('determinate: a 32-unit visual, radius 14.16, stroke 2.655, nothing drawn at the minimum', async () => {
    const el = await fixture<WinProgressRing>('<win-progress-ring value="61"></win-progress-ring>');
    expect(el.isIndeterminate).toBe(false);
    expect(part(el, 'base').getAttribute('viewBox')).toBe('0 0 32 32');
    const arc = part(el, 'arc');
    expect(arc.getAttribute('r')).toBe('14.16');
    expect(arc.getAttribute('stroke-width')).toBe('2.655');
    expect(dash(el)).toBeCloseTo(0.61 * DET_C, 3);
    // Drawn as SVG, not an inert HTML <circle>: the geometry and the dashes apply.
    expect(arc.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect((arc as unknown as SVGGraphicsElement).getBBox().width).toBeCloseTo(28.32, 2);
    expect(parseFloat(getComputedStyle(arc).strokeDasharray)).toBeCloseTo(0.61 * DET_C, 2);
    expect(getComputedStyle(arc).animationName).toBe('none');
    const zero = await fixture<WinProgressRing>('<win-progress-ring value="0"></win-progress-ring>');
    expect(zero.shadowRoot!.querySelector('[part="arc"]')).toBe(null);
    const forced = await fixture<WinProgressRing>('<win-progress-ring value="61" indeterminate></win-progress-ring>');
    expect(part(forced, 'base').getAttribute('viewBox')).toBe('0 0 80 80');
  });

  it('plays an increase at 2s per turn and jumps on a decrease', async () => {
    const el = await fixture<WinProgressRing>('<win-progress-ring value="10"></win-progress-ring>');
    el.value = 35;
    await settle(el.parentElement!);
    await wait(100);
    const mid = dash(el) / DET_C;
    expect(mid).toBeGreaterThan(0.1);
    expect(mid).toBeLessThan(0.3);
    await wait(500);
    await settle(el.parentElement!);
    expect(dash(el) / DET_C).toBeCloseTo(0.35, 4);
    el.value = 20;
    await settle(el.parentElement!);
    expect(dash(el) / DET_C).toBeCloseTo(progressRingTrim(0.2)!, 6);
  });

  it('inactive: transparent and stopped, keeping its size', async () => {
    const el = await fixture<WinProgressRing>('<win-progress-ring inactive></win-progress-ring>');
    expect(el.active).toBe(false);
    expect(getComputedStyle(part(el, 'base')).opacity).toBe('0');
    expect(getComputedStyle(part(el, 'arc')).animationPlayState).toBe('paused');
    expect(el.getBoundingClientRect().width).toBe(32);
    el.active = true;
    await settle(el.parentElement!);
    expect(el.hasAttribute('inactive')).toBe(false);
    expect(getComputedStyle(part(el, 'base')).opacity).toBe('1');
  });

  it('is a progressbar: no value while spinning, value/min/max when determinate', async () => {
    const el = await fixture<WinProgressRing>('<win-progress-ring label="Loading"></win-progress-ring>');
    const i = internals(el);
    expect(i.role).toBe('progressbar');
    expect(i.ariaValueNow).toBe(null);
    expect(i.ariaLabel).toBe('Loading');
    el.value = 61;
    await settle(el.parentElement!);
    expect([i.ariaValueNow, i.ariaValueMin, i.ariaValueMax]).toEqual(['61', '0', '100']);
    expect(el.getAttribute('value')).toBe('61');
  });
});
