import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WinListView } from '../src/index.js';
import { ceilToDevicePixel } from '../src/base/layout-round.js';
import { cleanup, fixture, nextFrame, settle, shadow } from './helpers.js';

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

/** A height that is on no device pixel, so that every row has something to round. */
const ROWS = Array.from({ length: 20 }, (_, i) => `<win-list-view-item><div style="height: 18.3px">Item ${i}</div></win-list-view-item>`).join('');

describe('layout rounding', () => {
  // Measuring after a change lays out the page again: 5000 rows, each on its own, took ten seconds.
  it('measures all rows of a list before it changes one', async () => {
    const measure = Element.prototype.getBoundingClientRect;
    let measured = 0;
    let late = 0;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const row = (this.getRootNode() as ShadowRoot).host;
      if (row?.localName === 'win-list-view-item' && this.matches('.content')) {
        measured++;
        const rows = [...row.parentElement!.children];
        if (rows.some((r) => shadow(r, '.content').style.minHeight)) late++;
      }
      return measure.call(this);
    });
    const list = await fixture<WinListView>(`<win-list-view aria-label="Things">${ROWS}</win-list-view>`);
    for (let i = 0; i < 3; i++) {
      await settle();
      await nextFrame();
    }
    expect(measured).toBeGreaterThanOrEqual(20);
    expect(late).toBe(0);
    const heights = list.items.map((r) => measure.call(shadow(r, '.content')).height);
    for (const h of heights) expect(h).toBeCloseTo(ceilToDevicePixel(h), 2);
    expect(list.items.every((r) => shadow(r, '.content').style.minHeight)).toBe(true);
  });

  it('leaves a list where it is scrolled to when all rows are rounded again', async () => {
    const list = await fixture<WinListView>(`<win-list-view aria-label="Things" style="height: 200px">${ROWS}</win-list-view>`);
    // Higher than the least height of a row, so that the rounding adds to the height of the list.
    for (const row of list.items) row.querySelector('div')!.style.height = '60.3px';
    for (let i = 0; i < 3; i++) {
      await settle();
      await nextFrame();
    }
    const scroller = shadow(list, '.scroller');
    for (const to of [1e6, 300]) {
      scroller.scrollTop = to;
      const before = scroller.scrollTop;
      expect(before).toBeGreaterThan(200);
      document.fonts.dispatchEvent(new Event('loadingdone'));
      for (let i = 0; i < 3; i++) await nextFrame();
      expect(scroller.scrollTop).toBe(before);
    }
  });

  it('goes on with the others when one goes away before its turn', async () => {
    const list = await fixture<WinListView>(`<win-list-view aria-label="Things">${ROWS}</win-list-view>`);
    const [first, second] = list.items;
    for (const row of [first, second]) row.querySelector('div')!.style.height = '21.3px';
    await new Promise((r) => requestAnimationFrame(r));
    first.remove();
    for (let i = 0; i < 3; i++) {
      await settle();
      await nextFrame();
    }
    expect(measure(second)).toBeCloseTo(ceilToDevicePixel(21.3), 2);
  });
});

const measure = (row: Element) => shadow(row, '.content').getBoundingClientRect().height;
