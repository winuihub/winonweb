import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { GridViewSelectionChangedDetail, WinGridView, WinGridViewItem } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue } from './helpers.js';

// The pointer stays where the last test left it.
beforeEach(async () => {
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } }).catch(() => {});
});
afterEach(cleanup);

const tile = (text: string) => `<div style="width: 76px; height: 56px">${text}</div>`;
const item = (content: string, attrs = '') => `<win-grid-view-item ${attrs}>${content}</win-grid-view-item>`;
/** Items of 76 by 56: with their margins 80 by 60, so three next to each other in 260. */
const tiles = (count: number, attrs: Record<number, string> = {}) => Array.from({ length: count }, (_, i) => item(tile(`${i}`), attrs[i])).join('');

async function make(body = tiles(8), attrs = '', theme?: 'light' | 'dark'): Promise<WinGridView> {
  const el = await fixture<WinGridView>(`<win-grid-view aria-label="Things" ${attrs}>${body}</win-grid-view>`, theme);
  el.style.width = '260px';
  el.style.margin = '20px';
  await update(el);
  return el;
}
async function update(el: Element): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await settle(el.parentElement ?? document);
    await nextFrame();
  }
}

const rel = (el: Element, child: Element) => {
  const a = el.getBoundingClientRect();
  const b = child.getBoundingClientRect();
  return [b.left - a.left, b.top - a.top, b.width, b.height].map((v) => Math.round(v * 100) / 100);
};
const at = (el: WinGridView, n: number) => rel(el, el.items[n]).slice(0, 2);
const on = (el: WinGridView) => el.items.flatMap((i, n) => (i.selected ? [n] : []));
const focused = (el: WinGridView) => el.items.indexOf(document.activeElement as WinGridViewItem);
const color = (where: Element, token: string) => rgba(tokenValue(where, token));
const css = (i: Element, name: string) => getComputedStyle(part(i, name));

async function press(el: WinGridView, ...keys: string[]): Promise<number> {
  for (const key of keys) await userEvent.keyboard(key);
  await update(el);
  return focused(el);
}
async function click(el: WinGridView, n: number, keys = ''): Promise<void> {
  if (keys) await userEvent.keyboard(`{${keys}>}`);
  await userEvent.click(el.items[n], { position: { x: 20, y: 40 } });
  if (keys) await userEvent.keyboard(`{/${keys}}`);
  await update(el);
}

describe('win-grid-view', () => {
  describe('layout', () => {
    it('puts as many items next to each other as fit, 4 apart, with 10 below them', async () => {
      const el = await make();
      expect([0, 1, 2, 3, 7].map((n) => at(el, n))).toEqual([[0, 0], [80, 0], [160, 0], [0, 60], [80, 120]]);
      expect(rel(el, el)[3]).toBe(3 * 60 + 10);
      el.style.width = '180px';
      await update(el);
      expect([2, 7].map((n) => at(el, n))).toEqual([[0, 60], [80, 180]]);
    });

    it('gives all items the size of the first one', async () => {
      const box = (w: number, h: number) => `<div style="width: ${w}px; height: ${h}px"></div>`;
      const el = await make(item(box(70, 50)) + item(box(30, 20)) + item(box(120, 90)) + item('Text that is wider than that'));
      for (const i of el.items) expect(rel(i, i)).toEqual([0, 0, 70, 50]);
      const [, small, large] = el.items;
      // In the middle, or from the start when it is too large.
      expect(rel(small, small.firstElementChild!)).toEqual([20, 15, 30, 20]);
      expect(rel(large, large.firstElementChild!)).toEqual([0, 0, 120, 90]);
      expect(css(large, 'content').overflowX).toBe('clip');

      (el.items[0].firstElementChild as HTMLElement).style.width = '90px';
      await expect.poll(() => rel(small, small)[2]).toBe(90);
      el.items[0].remove();
      await expect.poll(() => rel(large, large).slice(2)).toEqual([44, 44]);
    });

    it('is at least 44 by 44, and takes a size from the page', async () => {
      const el = await make(item('A') + item('B'));
      for (const i of el.items) expect(rel(i, i)).toEqual([0, 0, 44, 44]);
      for (const i of el.items) i.style.cssText = 'width: 60px; height: 80px';
      el.items[1].innerHTML = '<img alt="" style="width: 100%; height: 100%">';
      await update(el);
      expect(at(el, 1)).toEqual([64, 0]);
      expect(rel(el.items[1], el.items[1].firstElementChild!)).toEqual([0, 0, 60, 80]);
    });

    it('has a check box in the corner of each item in the multiple mode', async () => {
      const el = await make(tiles(2), 'selection-mode="multiple"');
      const [one] = el.items;
      expect(rel(one, part(one, 'check-box'))).toEqual([76 - 4 - 20, 4, 20, 20]);
      expect(css(one, 'check-box').visibility).toBe('visible');
      el.checkBoxesVisible = false;
      await update(el);
      expect(css(one, 'check-box').visibility).toBe('hidden');
    });

    it('mirrors from right to left', async () => {
      const el = await make(tiles(4), 'dir="rtl" selection-mode="multiple"');
      expect([0, 1, 3].map((n) => at(el, n))).toEqual([[184, 0], [104, 0], [184, 60]]);
      expect(rel(el.items[0], part(el.items[0], 'check-box'))[0]).toBe(4);
    });

    it('has room for the focus ring at its edges, but not for items that have scrolled out', async () => {
      const el = await make(tiles(30), 'style="height: 200px"');
      el.style.height = '200px';
      const scroller = part(el, 'scroller');
      expect(rel(el, scroller).slice(0, 2)).toEqual([-3, -3]);
      expect(getComputedStyle(scroller).clipPath).toBe('none');
      scroller.scrollTop = 30;
      await expect.poll(() => getComputedStyle(scroller).clipPath).toContain('3px');
    });
  });

  describe('looks', () => {
    for (const theme of ['light', 'dark'] as const)
      it(`uses WinUI's brushes (${theme})`, async () => {
        const el = await make(tiles(4, { 1: 'selected', 2: 'disabled', 3: 'selected disabled' }), 'selection-mode="multiple"', theme);
        const [one, two, three, four] = el.items;
        const fill = (i: Element) => rgba(css(i, 'fill').backgroundColor);
        const box = (i: Element) => rgba(css(i, 'check-box').backgroundColor);
        const border = (i: Element, name = 'border') => [css(i, name).borderTopWidth, rgba(css(i, name).borderTopColor)];
        expect(fill(one)[3]).toBe(0);
        expect(fill(two)).toEqual(color(el, '--win-subtle-fill-color-tertiary'));
        expect(fill(four)).toEqual(color(el, '--win-subtle-fill-color-secondary'));
        expect(border(one)[0]).toBe('0px');
        expect(border(two)).toEqual(['2px', color(el, '--win-accent-fill-color-default')]);
        expect(border(two, 'inner-border')).toEqual(['2px', color(el, '--win-control-solid-fill-color-default')]);
        expect(border(four)).toEqual(['2px', color(el, '--win-accent-fill-color-disabled')]);
        expect(border(four, 'inner-border')[0]).toBe('3px');
        expect(box(one)).toEqual(color(el, '--win-control-on-image-fill-color-default'));
        expect(box(two)).toEqual(color(el, '--win-accent-fill-color-default'));
        expect(box(three)).toEqual(color(el, '--win-control-on-image-fill-color-disabled'));
        expect(css(three, 'content').opacity).toBe('0.3');

        await userEvent.hover(one);
        expect(fill(one)).toEqual(color(el, '--win-subtle-fill-color-secondary'));
        expect(border(one)).toEqual(['1px', color(el, '--win-control-stroke-color-on-accent-tertiary')]);
        await userEvent.hover(two);
        expect(border(two)).toEqual(['2px', color(el, '--win-accent-fill-color-secondary')]);
      });

    it('shows no hover when there is nothing to do', async () => {
      const el = await make(tiles(2), 'selection-mode="none"');
      await userEvent.hover(el.items[0]);
      expect(css(el.items[0], 'border').borderTopWidth).toBe('0px');
    });
  });

  describe('selection', () => {
    it('selects with clicks and says so', async () => {
      const el = await make();
      const seen: GridViewSelectionChangedDetail[] = [];
      el.addEventListener('selectionchanged', (e) => seen.push((e as CustomEvent<GridViewSelectionChangedDetail>).detail));
      await click(el, 4);
      expect([el.selectedIndex, on(el), el.selectedItem === el.items[4]]).toEqual([4, [4], true]);
      expect(seen).toEqual([{ item: el.items[4], previous: null, added: [el.items[4]], removed: [] }]);
      el.selectedIndex = 1;
      await update(el);
      expect(on(el)).toEqual([1]);
      expect(seen).toHaveLength(2);
    });

    it('selects several in the multiple and the extended mode', async () => {
      const el = await make(tiles(8), 'selection-mode="multiple"');
      await click(el, 1);
      await click(el, 4, 'Shift');
      expect(on(el)).toEqual([1, 2, 3, 4]);
      el.selectionMode = 'extended';
      await update(el);
      await click(el, 6);
      expect(on(el)).toEqual([6]);
      await click(el, 0, 'Control');
      expect(on(el)).toEqual([0, 6]);
    });

    it('fires itemclick when that is enabled', async () => {
      const el = await make(tiles(3), 'selection-mode="none" item-click-enabled');
      const clicked: number[] = [];
      el.addEventListener('itemclick', (e) => clicked.push(el.items.indexOf((e as CustomEvent).detail.item)));
      await click(el, 2);
      await press(el, '{ArrowLeft}', '{Enter}');
      expect(clicked).toEqual([2, 1]);
    });
  });

  describe('keyboard', () => {
    it('goes along the rows with Left and Right, and on in the next one', async () => {
      const el = await make();
      el.items[1].focus();
      expect(await press(el, '{ArrowRight}', '{ArrowRight}')).toBe(3);
      expect(on(el)).toEqual([3]);
      expect(await press(el, '{ArrowLeft}')).toBe(2);
      expect(await press(el, '{Home}', '{ArrowLeft}')).toBe(0);
      expect(await press(el, '{End}', '{ArrowRight}')).toBe(7);
    });

    it('goes to the same place of another row with Up and Down, and stays when there is none', async () => {
      const el = await make();
      el.items[1].focus();
      expect(await press(el, '{ArrowDown}')).toBe(4);
      expect(await press(el, '{ArrowDown}')).toBe(7);
      expect(await press(el, '{ArrowDown}')).toBe(7);
      expect(await press(el, '{ArrowUp}', '{ArrowUp}', '{ArrowUp}')).toBe(1);
      el.items[5].focus();
      expect(await press(el, '{ArrowDown}')).toBe(5);
    });

    it('skips disabled items', async () => {
      const el = await make(tiles(9, { 1: 'disabled', 4: 'disabled' }));
      el.items[0].focus();
      expect(await press(el, '{ArrowRight}')).toBe(2);
      el.items[7].focus();
      expect(await press(el, '{ArrowUp}')).toBe(7);
      el.items[6].focus();
      expect(await press(el, '{ArrowUp}')).toBe(3);
    });

    it('is mirrored from right to left', async () => {
      const el = await make(tiles(4), 'dir="rtl"');
      el.items[0].focus();
      expect(await press(el, '{ArrowLeft}')).toBe(1);
      expect(await press(el, '{ArrowRight}')).toBe(0);
    });

    it('extends a range with Shift', async () => {
      const el = await make(tiles(8), 'selection-mode="extended"');
      await click(el, 1);
      await press(el, '{Shift>}{ArrowDown}{/Shift}');
      expect(on(el)).toEqual([1, 2, 3, 4]);
    });

    it('scrolls to the item, a page with Page Down', async () => {
      const el = await make(tiles(60));
      el.style.height = '200px';
      await update(el);
      el.items[0].focus();
      // Three rows of 60 show: the last item of the third.
      expect(await press(el, '{PageDown}')).toBe(8);
      const next = await press(el, '{PageDown}');
      expect(next).toBeGreaterThan(12);
      const box = rel(el, el.items[next]);
      expect(box[1]).toBeGreaterThanOrEqual(0);
      expect(box[1] + box[3]).toBeLessThanOrEqual(200);
      expect(await press(el, '{End}')).toBe(59);
      expect(await press(el, '{Home}')).toBe(0);
    });
  });

  describe('groups', () => {
    const GROUPS = `<win-grid-view-group header="Fruit">${tiles(5)}</win-grid-view-group><win-grid-view-group header="Vegetables">${tiles(4)}</win-grid-view-group>`;

    it('have a header of 44 and 4 below it, and rows of their own', async () => {
      const el = await make(GROUPS);
      expect([0, 3, 5, 8].map((n) => at(el, n))).toEqual([[0, 48], [0, 108], [0, 216], [0, 276]]);
      expect(rel(el, part(el.querySelector('win-grid-view-group')!, 'header'))).toEqual([0, 0, 260, 44]);
    });

    it('go on from one to the next, to the end of a shorter row', async () => {
      const el = await make(GROUPS);
      el.items[2].focus();
      expect(await press(el, '{ArrowDown}')).toBe(4);
      expect(await press(el, '{ArrowDown}')).toBe(6);
      expect(await press(el, '{ArrowUp}')).toBe(4);
      expect(await press(el, '{ArrowRight}')).toBe(5);
    });

    it('keep the header at the top', async () => {
      const el = await make(GROUPS);
      el.style.height = '150px';
      await update(el);
      part(el, 'scroller').scrollTop = 40;
      await nextFrame();
      await nextFrame();
      expect(rel(el, part(el.querySelector('win-grid-view-group')!, 'header'))[1]).toBe(0);
    });
  });

  describe('when items change', () => {
    const still = (el: WinGridView) => {
      for (const a of el.getAnimations({ subtree: true })) a.pause();
    };
    const time = (el: WinGridView, ms: number) => {
      for (const a of el.getAnimations({ subtree: true })) a.currentTime = ms;
    };
    const copies = (el: WinGridView) => [...el.children].filter((c) => c.slot === 'win-leaving') as HTMLElement[];
    const changed = async (el: WinGridView) => {
      await Promise.resolve();
      await settle(el.parentElement!);
      await settle(el.parentElement!);
      still(el);
    };
    const text = (el: WinGridView, t: string) => el.items.find((i) => i.textContent === t)!;

    it('moves the others along, and from one row to another through the edges', async () => {
      const el = await make(tiles(5));
      el.items[0].before(document.createRange().createContextualFragment(item(tile('new'))));
      await changed(el);
      time(el, 0);
      expect(rel(el, text(el, '0')).slice(0, 2)).toEqual([0, 0]);
      // The third goes from the end of the first row to the start of the second.
      const two = text(el, '2');
      expect(rel(el, two)[1]).toBe(60);
      expect(rel(el, two)[0]).toBeLessThanOrEqual(-76);
      const [copy] = copies(el);
      expect(copies(el)).toHaveLength(1);
      expect(rel(el, copy)).toEqual([160, 0, 76, 56]);
      time(el, 400);
      expect(rel(el, copy)[0]).toBeGreaterThanOrEqual(236);
      expect([rel(el, two).slice(0, 2), rel(el, text(el, '0')).slice(0, 2)]).toEqual([[0, 60], [80, 0]]);
      expect(getComputedStyle(text(el, 'new')).opacity).toBe('0');
      time(el, 799);
      expect(getComputedStyle(text(el, 'new')).opacity).toBe('1');
      for (const a of el.getAnimations({ subtree: true })) a.finish();
      await expect.poll(() => copies(el).length).toBe(0);
    });

    it('goes back up through the other edge when one is removed', async () => {
      const el = await make(tiles(5));
      el.items[0].remove();
      await changed(el);
      time(el, 220);
      const three = text(el, '3');
      expect(rel(el, three)[1]).toBe(0);
      expect(rel(el, three)[0]).toBeGreaterThanOrEqual(236);
      time(el, 553);
      expect(rel(el, three).slice(0, 2)).toEqual([160, 0]);
    });

    it('fades the others over when several are', async () => {
      const el = await make(tiles(6));
      const [a, b] = el.items;
      a.remove();
      b.remove();
      await changed(el);
      const two = text(el, '2');
      time(el, 220 + 83.5);
      expect(rel(el, two).slice(0, 2)).toEqual([0, 0]);
      expect(Number(getComputedStyle(two).opacity)).toBeCloseTo(0.5, 1);
      // Two that are gone, and four that were somewhere else.
      expect(copies(el)).toHaveLength(6);
    });
  });

  describe('accessibility', () => {
    it('is a list box with options', async () => {
      const el = await make(tiles(2, { 1: 'selected' }), 'selection-mode="multiple"');
      expect([internals(el).role, internals(el).ariaMultiSelectable]).toEqual(['listbox', 'true']);
      expect(el.items.map((i) => [internals(i).role, internals(i).ariaSelected])).toEqual([['option', 'false'], ['option', 'true']]);
      if (isChromium) expect(await axNode(el)).toMatchObject({ role: 'listbox', name: 'Things' });
    });

    it('names a group by its header', async () => {
      const el = await make(`<win-grid-view-group header="Fruit">${tiles(1)}</win-grid-view-group>`);
      const group = el.querySelector('win-grid-view-group')!;
      expect([internals(group).role, internals(group).ariaLabel]).toEqual(['group', 'Fruit']);
      expect(shadow(group, '.title').textContent).toContain('Fruit');
    });
  });
});
