import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { ListViewSelectionChangedDetail, WinListView, WinListViewItem } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue } from './helpers.js';

// The pointer stays where the last test left it.
beforeEach(async () => {
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } }).catch(() => {});
});
afterEach(cleanup);

const item = (text: string, attrs = '') => `<win-list-view-item ${attrs}>${text}</win-list-view-item>`;
const FIVE = ['One', 'Two', 'Three', 'Four', 'Five'].map((t) => item(t)).join('');
const many = (count: number) => Array.from({ length: count }, (_, i) => item(`Item ${i}`)).join('');

async function make(body = FIVE, attrs = '', theme?: 'light' | 'dark'): Promise<WinListView> {
  const el = await fixture<WinListView>(`<win-list-view aria-label="Things" ${attrs}>${body}</win-list-view>`, theme);
  el.style.width = '240px';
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
const log = (el: WinListView) => {
  const seen: ListViewSelectionChangedDetail[] = [];
  el.addEventListener('selectionchanged', (e) => seen.push((e as CustomEvent<ListViewSelectionChangedDetail>).detail));
  return seen;
};
/** The selected items, as their numbers. */
const on = (el: WinListView) => el.items.flatMap((i, n) => (i.selected ? [n] : []));
const focused = (el: WinListView) => el.items.indexOf(document.activeElement as WinListViewItem);
const stops = (el: WinListView) => el.items.flatMap((i, n) => (i.getAttribute('tabindex') === '0' ? [n] : []));
const scroller = (el: WinListView) => part(el, 'scroller');
const fill = (i: Element) => rgba(getComputedStyle(part(i, 'fill')).backgroundColor);
const color = (where: Element, token: string) => rgba(tokenValue(where, token));

async function press(el: WinListView, keys: string): Promise<void> {
  await userEvent.keyboard(keys);
  await update(el);
}
async function click(el: WinListView, n: number, keys = ''): Promise<void> {
  if (keys) await userEvent.keyboard(`{${keys}>}`);
  await userEvent.click(el.items[n], { position: { x: 120, y: 20 } });
  if (keys) await userEvent.keyboard(`{/${keys}}`);
  await update(el);
}
async function focusItem(el: WinListView, n: number): Promise<void> {
  el.items[n].focus();
  await update(el);
}

describe('win-list-view', () => {
  describe('layout', () => {
    it('gives an item 40, with the fill 4 from the sides and 2 from the next', async () => {
      const el = await make(item('One', 'selected') + item('Two'));
      const [one, two] = el.items;
      expect(rel(el, el)).toEqual([0, 0, 240, 80]);
      expect(rel(el, two)).toEqual([0, 40, 240, 40]);
      expect(rel(one, part(one, 'fill'))).toEqual([4, 2, 232, 36]);
      expect(rel(one, part(one, 'content'))[0]).toBe(16);
      expect(rel(one, part(one, 'content'))[2]).toBe(212);
      expect(rel(one, part(one, 'indicator'))).toEqual([4, 12, 3, 16]);
      expect(getComputedStyle(part(one, 'fill')).borderRadius).toBe('4px');
    });

    it('grows with its content, and the indicator from 56 on', async () => {
      const el = await make(item('<div style="height: 52px"></div>', 'selected') + item('<div style="height: 100px"></div>', 'selected'), 'selection-mode="extended"');
      const [a, b] = el.items;
      await expect.poll(() => rel(a, part(a, 'indicator'))).toEqual([4, 18, 3, 16]);
      await expect.poll(() => rel(b, part(b, 'indicator'))).toEqual([4, 20, 3, 60]);
    });

    it('cuts a long text off, or wraps it when told to', async () => {
      const text = 'A longer text that does not fit on one line of the list, so that it wraps onto several lines.';
      const el = await make(item(text) + item(text, 'style="white-space: normal"'));
      const [cut, wrapped] = el.items;
      expect(rel(cut, cut)).toEqual([0, 0, 240, 40]);
      expect(getComputedStyle(part(cut, 'content')).overflowX).toBe('clip');
      expect(rel(wrapped, wrapped)[3]).toBeGreaterThan(50);
    });

    it('has a check box in front of each item in the multiple mode', async () => {
      const el = await make(FIVE, 'selection-mode="multiple"');
      const [one] = el.items;
      expect(rel(one, part(one, 'check-box'))).toEqual([14, 10, 20, 20]);
      expect(rel(one, part(one, 'content'))[0]).toBe(44);
      el.checkBoxesVisible = false;
      await update(el);
      await expect.poll(() => rel(one, part(one, 'content'))[0]).toBe(16);
      expect(el.hasAttribute('no-check-boxes')).toBe(true);
      expect(getComputedStyle(shadow(one, '.box-clip')).visibility).toBe('hidden');
    });

    it('mirrors from right to left', async () => {
      const el = await make(item('One', 'selected') + item('Two'), 'dir="rtl" selection-mode="multiple"');
      const [one] = el.items;
      expect(rel(one, part(one, 'check-box'))[0]).toBe(240 - 14 - 20);
      expect(rel(one, part(one, 'content')).slice(0, 1)).toEqual([12]);
      el.selectionMode = 'single';
      await update(el);
      expect(rel(one, part(one, 'indicator'))[0]).toBe(240 - 4 - 3);
    });

    it('scrolls inside a height, the header and the footer with the items', async () => {
      const el = await make(`<b slot="header">Header</b>${many(20)}<b slot="footer">Footer</b>`, 'style="height: 200px"');
      expect(rel(el, el)[3]).toBe(200);
      expect(scroller(el).clientHeight).toBe(200);
      expect(scroller(el).scrollHeight).toBeGreaterThan(830);
      scroller(el).scrollTop = 100;
      await nextFrame();
      expect(el.querySelector('b')!.getBoundingClientRect().top).toBeLessThan(el.getBoundingClientRect().top);
      el.style.height = '';
      el.style.maxHeight = '120px';
      expect(rel(el, el)[3]).toBe(120);
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const)
      it(`uses WinUI's brushes (${theme})`, async () => {
        const el = await make(item('One') + item('Two', 'selected') + item('Three', 'disabled') + item('Four', 'selected disabled'), 'selection-mode="multiple"', theme);
        const [one, two, three, four] = el.items;
        const box = (i: Element) => rgba(getComputedStyle(part(i, 'check-box')).backgroundColor);
        expect(fill(one)[3]).toBe(0);
        expect(fill(two)).toEqual(color(el, '--win-subtle-fill-color-secondary'));
        expect(fill(four)).toEqual(color(el, '--win-subtle-fill-color-secondary'));
        expect(box(one)).toEqual(color(el, '--win-control-alt-fill-color-secondary'));
        expect(box(two)).toEqual(color(el, '--win-accent-fill-color-default'));
        expect(box(three)).toEqual(color(el, '--win-control-alt-fill-color-secondary'));
        expect(box(four)).toEqual(color(el, '--win-accent-fill-color-disabled'));
        expect(getComputedStyle(part(three, 'content')).opacity).toBe('0.3');
        await userEvent.hover(one);
        expect(fill(one)).toEqual(color(el, '--win-subtle-fill-color-secondary'));
        await userEvent.hover(two);
        expect(fill(one)[3]).toBe(0);
        expect(fill(two)).toEqual(color(el, '--win-subtle-fill-color-tertiary'));
        expect(box(two)).toEqual(color(el, '--win-accent-fill-color-secondary'));
        await userEvent.hover(three, { force: true });
        expect(fill(three)[3]).toBe(0);
      });

    it('shows no hover when there is nothing to do', async () => {
      const el = await make(FIVE, 'selection-mode="none"');
      await userEvent.hover(el.items[0]);
      expect(fill(el.items[0])[3]).toBe(0);
      el.itemClickEnabled = true;
      await update(el);
      expect(fill(el.items[0])[3]).toBeGreaterThan(0);
    });

    it('shows the indicator in the single and the extended mode only', async () => {
      const el = await make(item('One', 'selected'));
      const opacity = () => getComputedStyle(part(el.items[0], 'indicator')).opacity;
      for (const [mode, value] of [['single', '1'], ['extended', '1'], ['multiple', '0']] as const) {
        el.selectionMode = mode;
        await update(el);
        await expect.poll(opacity).toBe(value);
      }
    });
  });

  describe('selection', () => {
    it('starts with the item that is marked, or with selected-index', async () => {
      const marked = await make(item('One') + item('Two', 'selected') + item('Three'));
      expect([marked.selectedIndex, marked.selectedItem, on(marked)]).toEqual([1, marked.items[1], [1]]);
      const indexed = await make(FIVE, 'selected-index="3"');
      expect(on(indexed)).toEqual([3]);
      const none = await make();
      expect([none.selectedIndex, none.selectedItem]).toEqual([-1, null]);
    });

    it('waits for an item that comes later, and keeps the index right', async () => {
      const el = await make('', 'selected-index="1"');
      el.innerHTML = FIVE;
      await update(el);
      expect(on(el)).toEqual([1]);
      el.prepend(Object.assign(document.createElement('win-list-view-item'), { textContent: 'Zero' }));
      await update(el);
      expect([el.selectedIndex, on(el)]).toEqual([2, [2]]);
    });

    it('reports what has changed, once', async () => {
      const el = await make();
      const seen = log(el);
      const [one, two] = el.items;
      await click(el, 0);
      await click(el, 0);
      await click(el, 1);
      expect(seen).toEqual([
        { item: one, previous: null, added: [one], removed: [] },
        { item: two, previous: one, added: [two], removed: [one] },
      ]);
      two.remove();
      await update(el);
      expect(seen[2]).toEqual({ item: null, previous: two, added: [], removed: [two] });
      expect(two.selected).toBe(false);
    });

    it('single: a click selects, Ctrl+click deselects', async () => {
      const el = await make();
      await click(el, 1);
      await click(el, 3);
      expect(on(el)).toEqual([3]);
      await click(el, 3, 'Control');
      expect(on(el)).toEqual([]);
      await click(el, 2, 'Control');
      expect(on(el)).toEqual([2]);
    });

    it('multiple: a click toggles, Shift+click makes a range like its start', async () => {
      const el = await make(FIVE, 'selection-mode="multiple"');
      await click(el, 0);
      await click(el, 1);
      expect(on(el)).toEqual([0, 1]);
      await click(el, 4, 'Shift');
      expect(on(el)).toEqual([0, 1, 2, 3, 4]);
      await click(el, 1);
      await click(el, 3, 'Shift');
      expect(on(el)).toEqual([0, 4]);
      expect(el.selectedItems).toEqual([el.items[0], el.items[4]]);
      expect(el.selectedIndex).toBe(0);
    });

    it('extended: a click selects one, Ctrl adds, Shift makes a range', async () => {
      const el = await make(FIVE, 'selection-mode="extended"');
      await click(el, 0);
      await click(el, 1);
      expect(on(el)).toEqual([1]);
      await click(el, 3, 'Shift');
      expect(on(el)).toEqual([1, 2, 3]);
      await click(el, 0, 'Shift');
      expect(on(el)).toEqual([0, 1]);
      await click(el, 4, 'Control');
      expect(on(el)).toEqual([0, 1, 4]);
      await click(el, 1, 'Control');
      expect(on(el)).toEqual([0, 4]);
    });

    it('none: nothing can be selected', async () => {
      const el = await make(item('One', 'selected') + item('Two'), 'selection-mode="none"');
      await click(el, 1);
      expect([on(el), el.selectedIndex]).toEqual([[], -1]);
    });

    it('leaves disabled items alone', async () => {
      const el = await make(item('One') + item('Two', 'disabled') + item('Three'), 'selection-mode="extended"');
      await userEvent.click(el.items[1], { force: true });
      await update(el);
      expect(on(el)).toEqual([]);
      await click(el, 0);
      await click(el, 2, 'Shift');
      expect(on(el)).toEqual([0, 2]);
      el.disabled = true;
      await update(el);
      await userEvent.click(el.items[0], { force: true });
      expect(on(el)).toEqual([0, 2]);
      expect(stops(el)).toEqual([]);
    });

    it('keeps the first one when the mode becomes single, and none in none', async () => {
      const el = await make(FIVE, 'selection-mode="multiple"');
      el.selectAll();
      await update(el);
      expect(on(el)).toHaveLength(5);
      el.selectionMode = 'single';
      await update(el);
      expect(on(el)).toEqual([0]);
      el.selectionMode = 'none';
      await update(el);
      expect(on(el)).toEqual([]);
    });

    it('can be set from script', async () => {
      const el = await make(FIVE, 'selection-mode="extended"');
      el.items[1].selected = true;
      el.items[2].selected = true;
      await update(el);
      expect(el.selectedItems).toEqual([el.items[1], el.items[2]]);
      el.selectedItem = el.items[4];
      await update(el);
      expect(on(el)).toEqual([4]);
      el.deselectAll();
      await update(el);
      expect(el.selectedIndex).toBe(-1);
    });
  });

  describe('item clicks', () => {
    it('come before the selection changes, from the mouse and the keyboard', async () => {
      const el = await make(FIVE, 'item-click-enabled');
      const seen: string[] = [];
      el.addEventListener('itemclick', (e) => seen.push(`click ${el.items.indexOf((e as CustomEvent).detail.item)} ${on(el)}`));
      el.addEventListener('selectionchanged', () => seen.push(`selected ${on(el)}`));
      await click(el, 1);
      await press(el, '{Enter}');
      await press(el, ' ');
      expect(seen).toEqual(['click 1 ', 'selected 1', 'click 1 1', 'click 1 1']);
    });

    it('come in the none mode too, and only when enabled', async () => {
      const el = await make(FIVE, 'selection-mode="none"');
      let clicks = 0;
      el.addEventListener('itemclick', () => clicks++);
      await click(el, 1);
      expect(clicks).toBe(0);
      el.itemClickEnabled = true;
      await update(el);
      await click(el, 1);
      await press(el, '{Enter}');
      expect(clicks).toBe(2);
    });

    it('leave a control inside the item alone', async () => {
      const el = await make(item('One <win-button>More</win-button>') + item('Two'), 'item-click-enabled');
      let clicks = 0;
      el.addEventListener('itemclick', () => clicks++);
      const button = el.querySelector('win-button')!;
      await userEvent.click(button);
      await press(el, ' ');
      expect([clicks, on(el)]).toEqual([0, []]);
      button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      expect(el.items[0].matches(':state(control-pressed)')).toBe(true);
      window.dispatchEvent(new PointerEvent('pointerup'));
      expect(el.items[0].matches(':state(control-pressed)')).toBe(false);
    });
  });

  describe('keyboard', () => {
    it('has one tab stop: the selected item, or the one that had focus last', async () => {
      const el = await make(FIVE, 'selected-index="2"');
      expect(stops(el)).toEqual([2]);
      const multiple = await make(FIVE, 'selection-mode="multiple"');
      expect(stops(multiple)).toEqual([0]);
      await click(multiple, 3);
      (document.activeElement as HTMLElement).blur();
      await update(multiple);
      expect(stops(multiple)).toEqual([3]);
    });

    it('single: the arrow keys select, and stop at the ends', async () => {
      const el = await make(item('One') + item('Two', 'disabled') + item('Three') + item('Four', 'hidden') + item('Five'));
      await focusItem(el, 0);
      expect(on(el)).toEqual([]);
      await press(el, '{ArrowDown}');
      expect([focused(el), on(el)]).toEqual([2, [2]]);
      await press(el, '{ArrowDown}{ArrowDown}');
      expect([focused(el), on(el)]).toEqual([4, [4]]);
      await press(el, '{Home}');
      expect([focused(el), on(el)]).toEqual([0, [0]]);
      await press(el, '{Control>}{End}{/Control}');
      expect([focused(el), on(el)]).toEqual([4, [0]]);
      await press(el, '{Control>} {/Control}');
      expect(on(el)).toEqual([4]);
      await press(el, '{Control>} {/Control}');
      expect(on(el)).toEqual([]);
    });

    it('single: they only move focus with no-selection-follows-focus', async () => {
      const el = await make(FIVE, 'no-selection-follows-focus selected-index="0"');
      expect(el.selectionFollowsFocus).toBe(false);
      await focusItem(el, 0);
      await press(el, '{ArrowDown}');
      expect([focused(el), on(el)]).toEqual([1, [0]]);
      await press(el, '{Enter}');
      expect(on(el)).toEqual([1]);
    });

    it('multiple: they move focus, Space toggles, Shift goes on with what was done', async () => {
      const el = await make(FIVE, 'selection-mode="multiple"');
      await focusItem(el, 0);
      await press(el, '{ArrowDown}');
      expect([focused(el), on(el)]).toEqual([1, []]);
      await press(el, ' ');
      await press(el, '{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
      expect([focused(el), on(el)]).toEqual([3, [1, 2, 3]]);
      await press(el, ' ');
      expect(on(el)).toEqual([1, 2]);
    });

    it('extended: they select, Shift extends, Ctrl only moves', async () => {
      const el = await make(FIVE, 'selection-mode="extended"');
      await focusItem(el, 0);
      await press(el, '{ArrowDown}');
      expect(on(el)).toEqual([1]);
      await press(el, '{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
      expect(on(el)).toEqual([1, 2, 3]);
      await press(el, '{Shift>}{ArrowUp}{/Shift}');
      expect(on(el)).toEqual([1, 2]);
      await press(el, '{Control>}{End}{/Control}');
      expect([focused(el), on(el)]).toEqual([4, [1, 2]]);
      await press(el, '{Control>} {/Control}');
      expect(on(el)).toEqual([1, 2, 4]);
    });

    it('Ctrl+A selects everything, and then nothing', async () => {
      const el = await make(FIVE + item('Off', 'disabled'), 'selection-mode="extended"');
      await focusItem(el, 1);
      await press(el, '{Control>}a{/Control}');
      expect(on(el)).toEqual([0, 1, 2, 3, 4]);
      await press(el, '{Control>}a{/Control}');
      expect(on(el)).toEqual([]);
    });

    it('Page Down goes to the last item in view, and from there a page on', async () => {
      const el = await make(many(30), 'style="height: 200px"');
      await focusItem(el, 0);
      const went: number[] = [];
      for (const key of ['PageDown', 'PageDown', 'PageDown', 'PageUp', 'PageUp']) {
        await press(el, `{${key}}`);
        went.push(focused(el));
        const view = el.getBoundingClientRect();
        const box = document.activeElement!.getBoundingClientRect();
        expect(box.top).toBeGreaterThanOrEqual(view.top - 0.5);
        expect(box.bottom).toBeLessThanOrEqual(view.bottom + 0.5);
      }
      expect(went[0]).toBe(4);
      expect(went[1]).toBeGreaterThanOrEqual(8);
      expect(went[2]).toBeGreaterThan(went[1] + 3);
      expect(went[3]).toBeLessThan(went[2]);
      expect(went[4]).toBeLessThan(went[3]);
      await press(el, '{End}{PageDown}');
      expect(focused(el)).toBe(29);
      await press(el, '{Home}{PageUp}');
      expect(focused(el)).toBe(0);
    });

    it('keeps 20 around the item it moves to', async () => {
      const el = await make(many(30), 'style="height: 200px"');
      await focusItem(el, 3);
      await press(el, '{ArrowDown}');
      expect(scroller(el).scrollTop).toBe(20);
      await press(el, '{ArrowDown}');
      expect(scroller(el).scrollTop).toBe(60);
    });

    it('keeps its keys from the page, and leaves the others', async () => {
      const el = await make();
      const kept: string[] = [];
      document.addEventListener('keydown', (e) => e.defaultPrevented && kept.push(e.key), { once: false, signal: AbortSignal.timeout(5000) });
      await focusItem(el, 1);
      await press(el, '{ArrowUp}{Home} {Enter}x{ArrowLeft}');
      expect(kept).toEqual(['ArrowUp', 'Home', ' ', 'Enter']);
    });

    it('moves focus to the item in its place when the focused one is removed', async () => {
      const el = await make();
      await focusItem(el, 1);
      el.items[1].remove();
      await update(el);
      expect([focused(el), el.items[1].textContent]).toEqual([1, 'Three']);
      el.items[1].remove();
      el.items[2].remove();
      await update(el);
      expect(el.items[focused(el)]?.textContent).toBe('Four');
    });

    it('does not take focus when an item is removed from elsewhere', async () => {
      const el = await make(FIVE + '', 'selected-index="1"');
      const button = document.createElement('button');
      el.after(button);
      await focusItem(el, 1);
      button.focus();
      await update(el);
      el.items[1].remove();
      await update(el);
      expect(document.activeElement).toBe(button);
    });
  });

  describe('groups', () => {
    const GROUPS = `<win-list-view-group header="Fruit">${['Apple', 'Banana', 'Cherry'].map((t) => item(t)).join('')}</win-list-view-group>
      <win-list-view-group header="Vegetables">${['Carrot', 'Leek', 'Onion', 'Pea'].map((t) => item(t)).join('')}</win-list-view-group>`;
    const header = (el: WinListView, n = 0) => part(el.querySelectorAll('win-list-view-group')[n], 'header');

    it('have a header of 44 and 4 below it', async () => {
      const el = await make(GROUPS);
      expect(rel(el, header(el))).toEqual([0, 0, 240, 44]);
      expect(rel(el, el.items[0])[1]).toBe(48);
      expect(rel(el, header(el, 1))[1]).toBe(168);
    });

    it('count as one list', async () => {
      const el = await make(GROUPS);
      await click(el, 2);
      await press(el, '{ArrowDown}');
      expect([focused(el), el.selectedIndex, el.items.length]).toEqual([3, 3, 7]);
      const extra = document.createElement('win-list-view-item');
      el.querySelector('win-list-view-group')!.append(extra);
      await update(el);
      expect([el.items.length, el.selectedIndex, extra.tabIndex]).toEqual([8, 4, -1]);
    });

    it('keep the header at the top, cut the items off below it, and push it out', async () => {
      const el = await make(GROUPS, 'style="height: 200px"');
      const items = part(el.querySelector('win-list-view-group')!, 'items');
      const scroll = async (to: number) => {
        scroller(el).scrollTop = to;
        await nextFrame();
        await nextFrame();
      };
      expect(items.style.clipPath).toBe('');
      await scroll(30);
      expect(rel(el, header(el))[1]).toBe(0);
      expect(items.style.clipPath).toContain('inset(30px');
      await scroll(130);
      expect(rel(el, header(el))[1]).toBe(-10);
      expect(rel(el, header(el, 1))[1]).toBe(38);
      await scroll(0);
      expect(items.style.clipPath).toBe('');
    });

    it('do not hide the item that gets focus', async () => {
      const el = await make(GROUPS, 'style="height: 200px"');
      await focusItem(el, 6);
      await press(el, '{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}');
      expect(focused(el)).toBe(0);
      expect(rel(el, el.items[0])[1]).toBeGreaterThanOrEqual(48);
    });

    it('are named by their header', async () => {
      const el = await make(`${GROUPS}<win-list-view-group><b slot="header">More  things</b>${item('Other')}</win-list-view-group>`);
      const groups = [...el.querySelectorAll('win-list-view-group')];
      expect(groups.map((g) => [internals(g).role, internals(g).ariaLabel])).toEqual([
        ['group', 'Fruit'],
        ['group', 'Vegetables'],
        ['group', 'More things'],
      ]);
    });
  });

  describe('accessibility', () => {
    it('is a list box with options', async () => {
      const el = await make(item('One', 'selected') + item('Two', 'disabled'), 'selection-mode="multiple"');
      const [one, two] = el.items.map(internals);
      expect([internals(el).role, internals(el).ariaMultiSelectable]).toEqual(['listbox', 'true']);
      expect([one.role, one.ariaSelected, one.ariaDisabled]).toEqual(['option', 'true', null]);
      expect([two.role, two.ariaSelected, two.ariaDisabled]).toEqual(['option', 'false', 'true']);
      el.selectionMode = 'single';
      await update(el);
      expect(internals(el).ariaMultiSelectable).toBe(null);
    });

    it('is a plain list when its items do nothing', async () => {
      const el = await make(FIVE, 'selection-mode="none"');
      expect([internals(el).role, internals(el.items[0]).role, internals(el.items[0]).ariaSelected]).toEqual(['list', 'listitem', null]);
      el.itemClickEnabled = true;
      await update(el);
      expect([internals(el).role, internals(el.items[0]).role, internals(el.items[0]).ariaSelected]).toEqual(['listbox', 'option', null]);
    });

    it.runIf(isChromium)('reads the name without the check mark', async () => {
      const el = await make(item('One', 'selected'), 'selection-mode="multiple"');
      const node = await axNode(el.items[0]);
      expect([node.role, node.name]).toEqual(['option', 'One']);
    });
  });
});
