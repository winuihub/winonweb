import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { SegmentedSelectionChangedDetail, WinSegmented, WinSegmentedItem } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, isWebKit, nextFrame, part, rgba, settle, shadow, tokenValue } from './helpers.js';

afterEach(cleanup);

const item = (text: string, attrs = 'icon="&#xE8A5;"') => `<win-segmented-item ${attrs}>${text}</win-segmented-item>`;
const THREE = item('One', 'icon="&#xE8A5;" selected') + item('Two and more') + item('Three');
const NONE = item('One') + item('Two and more') + item('Three');
const ICON = 'icon="&#xE8A5;" aria-label="Files"';

async function make(body = THREE, attrs = '', theme?: 'light' | 'dark'): Promise<WinSegmented> {
  const el = await fixture<WinSegmented>(`<win-segmented aria-label="Views" ${attrs}>${body}</win-segmented>`, theme);
  await update(el);
  return el;
}

/** Let slot changes, the items' own updates and the rounding come through. */
async function update(el: Element): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await settle(el.parentElement ?? document);
    await nextFrame();
  }
}

const rel = (el: Element, child: Element) => {
  const a = el.getBoundingClientRect();
  const b = child.getBoundingClientRect();
  return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
};
const changes = (el: WinSegmented): SegmentedSelectionChangedDetail[] => {
  const seen: SegmentedSelectionChangedDetail[] = [];
  el.addEventListener('selectionchanged', (e) => seen.push((e as CustomEvent<SegmentedSelectionChangedDetail>).detail));
  return seen;
};
const selected = (el: WinSegmented) => el.items.map((i) => i.selected);
const stops = (el: WinSegmented) => el.items.map((i) => i.getAttribute('tabindex'));
const focused = (el: WinSegmented) => el.items.indexOf(document.activeElement as WinSegmentedItem);
const color = (i: Element, name = 'label') => rgba(getComputedStyle(part(i, name)).color);
const fill = (i: Element, name = 'content') => rgba(getComputedStyle(part(i, name)).backgroundColor);
const scroller = (el: WinSegmented) => shadow(el, '.scroller');
const widths = (el: WinSegmented) => el.items.map((i) => rel(el, i).w);

async function press(el: WinSegmented, keys: string): Promise<void> {
  await userEvent.keyboard(keys);
  await update(el);
}

describe('win-segmented', () => {
  describe('layout', () => {
    it('is 32 high, with items as wide as the widest and 1 apart', async () => {
      const el = await make();
      const boxes = el.items.map((i) => rel(el, i));
      const [one, two, three] = boxes;
      expect(rel(el, el).h).toBe(32);
      expect(boxes.map((b) => [b.y, b.h])).toEqual([
        [0, 32],
        [0, 32],
        [0, 32],
      ]);
      const label = rel(el.items[1], part(el.items[1], 'label'));
      expect(two.w).toBeCloseTo(1 + 11 + 16 + 8 + label.w + 11 + 1, 1);
      expect([one.w, three.w].every((w) => Math.abs(w - two.w) < 0.05)).toBe(true);
      expect(two.x).toBeCloseTo(one.w + 1, 1);
      expect(rel(el, el).w).toBeCloseTo(three.x + three.w, 1);
    });

    it('places the icon, the label and the pill', async () => {
      const el = await make(item('One', 'icon="&#xE8A5;" selected'));
      const [one] = el.items;
      const icon = rel(one, part(one, 'icon'));
      const label = rel(one, part(one, 'label'));
      const pill = rel(one, part(one, 'pill'));
      expect([icon.x, icon.y, icon.w, icon.h]).toEqual([12, 8, 16, 16]);
      // The half pixel is DirectWrite's baseline.
      expect(label.y).toBe(6.5);
      // Its ink starts at 36: the box is further left by the space the font has before the letter.
      // (WebKit on Windows does not tell how much that is.)
      if (isWebKit) expect(label.x).toBeLessThanOrEqual(36);
      else expect(label.x).toBeLessThan(36);
      expect(label.x).toBeGreaterThan(33);
      expect([pill.y, pill.w, pill.h]).toEqual([28, 16, 3]);
      expect(pill.x + 8).toBeCloseTo(36 + label.w / 2, 1);
    });

    it('makes an item with only an icon 40 by 32', async () => {
      const el = await make(item('', ICON));
      expect([rel(el, el.items[0]).w, rel(el, el.items[0]).h]).toEqual([40, 32]);
    });

    it('puts centered contents on the device pixel grid', async () => {
      const el = await make();
      for (const i of el.items) {
        const x = rel(i, part(i, 'icon')).x * devicePixelRatio;
        expect(x).toBeCloseTo(Math.round(x), 1);
      }
    });

    it('shares the width it is given', async () => {
      const el = await make(item('One') + item('Two') + item('Six'), 'style="width: 362px"');
      for (const w of widths(el)) expect(w).toBeCloseTo(120, 1);
    });

    it('leaves hidden items out', async () => {
      const el = await make(item('One', '') + item('Two', '') + item('A much longer label', 'hidden'));
      const [one, two] = widths(el);
      expect(one).toBeCloseTo(two, 1);
      expect(one).toBeLessThan(70);
      expect(rel(el, el).w).toBeCloseTo(one + two + 1, 1);
    });

    it('has the items at their own width in the pivot and the button appearance', async () => {
      for (const [look, height, gap, side] of [
        ['pivot', 38, 1, 12],
        ['button', 41, 2, 11],
      ] as const) {
        const el = await make(THREE, `appearance="${look}"`);
        const [one, two, three] = el.items.map((i) => rel(el, i));
        expect([rel(el, el).h, one.h]).toEqual([height, height]);
        const label = rel(el.items[0], part(el.items[0], 'label'));
        expect(one.w).toBeCloseTo(side + 16 + 8 + label.w + side, 1);
        expect(one.w).toBeLessThan(two.w - 20);
        expect(two.x - one.w).toBeCloseTo(gap, 1);
        expect(rel(el, el).w).toBeCloseTo(three.x + three.w, 1);
        expect(rel(el.items[0], part(el.items[0], 'icon')).x).toBe(side);
      }
    });

    it('makes an item with only an icon 38 high in the pivot and the button appearance', async () => {
      for (const [look, width] of [
        ['pivot', 40],
        ['button', 38],
      ] as const) {
        const el = await make(item('', ICON), `appearance="${look}"`);
        expect([rel(el, el.items[0]).w, rel(el, el.items[0]).h]).toEqual([width, 38]);
      }
    });

    it('has the pill only where WinUI has it, at the bottom of a pivot item', async () => {
      const pivot = await make(THREE, 'appearance="pivot"');
      expect(rel(pivot.items[0], part(pivot.items[0], 'pill')).y).toBe(35);
      const button = await make(THREE, 'appearance="button"');
      expect(button.items[0].renderRoot.querySelector('.pill')).toBeNull();
    });

    it('insets the fill under the pointer by 3, and by 1 between the items', async () => {
      const el = await make();
      const fills = el.items.map((i) => {
        const r = rel(i, shadow(i, '.hover'));
        return [r.x, r.y, rel(i, i).w - r.x - r.w].map((v) => Math.round(v));
      });
      // The item's border adds 1.
      expect(fills).toEqual([
        [4, 4, 2],
        [2, 4, 2],
        [2, 4, 4],
      ]);
    });

    it('keeps the focus ring inside the row in the pivot and the button appearance', async () => {
      const rings = (el: WinSegmented) =>
        el.items.map((i) => {
          const r = rel(i, shadow(i, '.focus-ring'));
          return [r.x, r.y, rel(i, i).w - r.x - r.w].map((v) => Math.round(v));
        });
      expect(rings(await make())).toEqual([
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]);
      expect(rings(await make(THREE, 'appearance="pivot"'))).toEqual([
        [3, 3, 0],
        [0, 3, 0],
        [0, 3, 3],
      ]);
    });

    it('mirrors from right to left', async () => {
      const el = await make(THREE, 'dir="rtl"');
      const [one, two] = el.items.map((i) => i.getBoundingClientRect());
      expect(one.left).toBeCloseTo(two.right + 1, 1);
      const icon = part(el.items[0], 'icon').getBoundingClientRect();
      const label = part(el.items[0], 'label').getBoundingClientRect();
      // The ink of the label ends 8 before the icon, its box a little closer.
      expect(icon.left - label.right).toBeGreaterThan(5);
      expect(icon.left - label.right).toBeLessThan(8.5);
    });

    it('takes its own icon markup', async () => {
      const el = await make(`<win-segmented-item><svg slot="icon" width="24" height="24"></svg>One</win-segmented-item>`);
      expect(part(el.items[0], 'icon').hidden).toBe(false);
      expect(rel(el, el.items[0].querySelector('svg')!).w).toBe(16);
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const) {
      it(`uses the toolkit's brushes, ${theme}`, async () => {
        const token = (name: string) => rgba(tokenValue(document.querySelector('win-segmented')!, `--win-${name}`));
        const box = (el: WinSegmented) => rgba(getComputedStyle(el, '::before').backgroundColor);
        const standard = await make(THREE, '', theme);
        const [one, two] = standard.items;
        expect(box(standard)).toEqual(token('control-alt-fill-color-secondary'));
        expect([fill(one), fill(two)[3]]).toEqual([token('control-fill-color-default'), 0]);
        expect([color(one), color(two)]).toEqual([token('text-fill-color-primary'), token('text-fill-color-primary')]);
        expect(fill(one, 'pill')).toEqual(token('accent-fill-color-default'));
        expect([one, two].map((i) => getComputedStyle(part(i, 'pill')).opacity)).toEqual(['1', '0']);
        cleanup();
        const button = await make(THREE, 'appearance="button"', theme);
        expect(fill(button.items[0])).toEqual(token('accent-fill-color-default'));
        expect(color(button.items[0])).toEqual(token('text-on-accent-fill-color-primary'));
        expect(getComputedStyle(button, '::before').content).toBe('none');
      });
    }

    it('fades what is disabled', async () => {
      const el = await make(item('One', 'selected disabled') + item('Two'));
      expect(el.items.map((i) => getComputedStyle(part(i, 'content')).opacity)).toEqual(['0.55', '1']);
      el.disabled = true;
      await update(el);
      expect(el.items.map((i) => getComputedStyle(part(i, 'content')).opacity)).toEqual(['0.55', '0.55']);
    });

    it('shows the pointer with a fill, and in the pivot appearance with a lighter text', async () => {
      const el = await make();
      const [one, two] = el.items;
      const hover = (i: Element) => getComputedStyle(shadow(i, '.hover'));
      await userEvent.hover(two);
      await expect.poll(() => rgba(hover(two).backgroundColor)).toEqual(rgba(tokenValue(el, '--win-subtle-fill-color-secondary')));
      await userEvent.hover(one);
      expect(rgba(hover(one).backgroundColor)[3]).toBe(0);
      expect(fill(one, 'pill')).toEqual(rgba(tokenValue(el, '--win-accent-fill-color-secondary')));
      el.appearance = 'pivot';
      await update(el);
      await userEvent.hover(el.items[2]);
      expect(color(el.items[2])).toEqual(rgba(tokenValue(el, '--win-text-fill-color-secondary')));
      await userEvent.unhover(el.items[2]);
    });
  });

  describe('selection', () => {
    it('selects nothing by itself, nor when it gets focus', async () => {
      const el = await make(NONE);
      el.focus();
      await update(el);
      expect([focused(el), el.selectedIndex, el.selectedItem]).toEqual([0, -1, null]);
    });

    it('takes the selection from the markup, by index or on an item', async () => {
      expect(selected(await make(NONE, 'selected-index="2"'))).toEqual([false, false, true]);
      const el = await make(item('One') + item('Two', 'selected'), 'selected-index="0"');
      expect([el.selectedIndex, el.getAttribute('selected-index')]).toEqual([1, '1']);
    });

    it('selects by click and reports it once', async () => {
      const el = await make();
      const seen = changes(el);
      const [one, two] = el.items;
      await userEvent.click(two);
      await userEvent.click(two);
      await update(el);
      expect(selected(el)).toEqual([false, true, false]);
      expect(seen).toEqual([{ item: two, previous: one, added: [two], removed: [one] }]);
    });

    it('can be set by index, by item and on the item', async () => {
      const el = await make();
      const [one, two, three] = el.items;
      el.selectedIndex = 2;
      await update(el);
      expect(el.selectedItem).toBe(three);
      el.selectedItem = two;
      await update(el);
      expect(el.selectedIndex).toBe(1);
      one.selected = true;
      await update(el);
      expect([el.selectedIndex, ...selected(el)]).toEqual([0, true, false, false]);
    });

    it('ignores disabled items', async () => {
      const el = await make(item('One', 'selected') + item('Two', 'disabled'));
      el.items[1].click();
      await update(el);
      expect(el.selectedIndex).toBe(0);
    });
  });

  describe('multiple selection', () => {
    const MANY = 'selection-mode="multiple"';

    it('keeps all the selected items of the markup', async () => {
      const el = await make(item('One') + item('Two', 'selected') + item('Three', 'selected'), MANY);
      expect([el.selectedIndex, el.selectedItem, el.selectedItems]).toEqual([1, el.items[1], el.items.slice(1)]);
      expect(selected(el)).toEqual([false, true, true]);
    });

    it('turns items on and off', async () => {
      const el = await make(NONE, MANY);
      const seen = changes(el);
      const [one, , three] = el.items;
      for (const i of [three, one, three]) {
        await userEvent.click(i);
        await update(el);
      }
      expect(el.selectedItems).toEqual([one]);
      expect(seen).toEqual([
        { item: three, previous: null, added: [three], removed: [] },
        { item: one, previous: three, added: [one], removed: [] },
        { item: one, previous: one, added: [], removed: [three] },
      ]);
    });

    it('turns them off with Space too', async () => {
      const el = await make(THREE, MANY);
      el.focus();
      await press(el, ' ');
      expect([el.selectedIndex, el.selectedItems]).toEqual([-1, []]);
      await press(el, '{ArrowRight}{Enter}');
      expect(selected(el)).toEqual([false, true, false]);
    });

    it('selects only the item of an index that is set', async () => {
      const el = await make(item('One', 'selected') + item('Two', 'selected') + item('Three'), MANY);
      el.selectedIndex = 2;
      await update(el);
      expect(selected(el)).toEqual([false, false, true]);
    });

    it('keeps the first item when it goes back to one', async () => {
      const el = await make(item('One') + item('Two', 'selected') + item('Three', 'selected'), MANY);
      el.selectionMode = 'single';
      await update(el);
      expect(selected(el)).toEqual([false, true, false]);
      await userEvent.click(el.items[1]);
      await update(el);
      expect(selected(el)).toEqual([false, true, false]);
    });
  });

  describe('keyboard', () => {
    it('moves only focus with the arrows, and selects with Space or Enter', async () => {
      const el = await make(item('One', 'selected') + item('Two', 'disabled') + item('Three') + item('Four'));
      el.focus();
      await press(el, '{ArrowRight}');
      expect([focused(el), el.selectedIndex]).toEqual([2, 0]);
      expect(stops(el)).toEqual(['-1', null, '0', '-1']);
      await press(el, '{Enter}');
      expect(el.selectedIndex).toBe(2);
      await press(el, '{ArrowRight}{ArrowRight}');
      expect([focused(el), el.selectedIndex]).toEqual([3, 2]);
      await press(el, ' ');
      expect(el.selectedIndex).toBe(3);
    });

    it('goes to the ends with Home and End', async () => {
      const el = await make();
      el.focus();
      await press(el, '{End}');
      expect([focused(el), el.selectedIndex]).toEqual([2, 0]);
      await press(el, '{Home}');
      expect(focused(el)).toBe(0);
    });

    it('mirrors the arrows from right to left', async () => {
      const el = await make(THREE, 'dir="rtl"');
      el.focus();
      await press(el, '{ArrowLeft}');
      expect(focused(el)).toBe(1);
    });
  });

  describe('where there is no room', () => {
    const narrow = async (attrs = '', width = 160): Promise<WinSegmented> => {
      const host = await fixture(`<div style="width: ${width}px"><win-segmented ${attrs}>${THREE}</win-segmented></div>`);
      const el = host.querySelector('win-segmented')!;
      await update(el);
      return el;
    };

    it('scrolls inside its border, with the focus rings inside too', async () => {
      for (const attrs of ['', 'appearance="pivot"', 'appearance="button"']) {
        const el = await narrow(attrs);
        expect(rel(el, el).w).toBe(160);
        expect(getComputedStyle(scroller(el)).overflowX).toBe('auto');
        expect(scroller(el).scrollWidth).toBeGreaterThan(200);
        expect(rel(el.items[1], shadow(el.items[1], '.focus-ring')).x).toBeCloseTo(3, 1);
      }
    });

    it('does not clip anything where there is room', async () => {
      const el = await narrow('', 800);
      expect(getComputedStyle(scroller(el)).overflowX).toBe('visible');
      el.parentElement!.style.width = '160px';
      await update(el);
      expect(getComputedStyle(scroller(el)).overflowX).toBe('auto');
      el.parentElement!.style.width = '800px';
      await update(el);
      expect(getComputedStyle(scroller(el)).overflowX).toBe('visible');
    });

    it('shows the selected item', async () => {
      const el = await narrow('selected-index="2"');
      el.selectedIndex = 2;
      await update(el);
      await expect
        .poll(() => el.items[2].getBoundingClientRect().right - el.getBoundingClientRect().right)
        .toBeLessThan(1);
    });
  });

  describe('accessibility', () => {
    it('is a horizontal list of options', async () => {
      const el = await make(item('One', 'selected') + item('Two', 'disabled'));
      expect([internals(el).role, internals(el).ariaOrientation, internals(el).ariaMultiSelectable]).toEqual([
        'listbox',
        'horizontal',
        null,
      ]);
      expect(el.items.map((i) => internals(i)).map((i) => [i.role, i.ariaSelected, i.ariaDisabled])).toEqual([
        ['option', 'true', null],
        ['option', 'false', 'true'],
      ]);
      el.selectionMode = 'multiple';
      await update(el);
      expect(internals(el).ariaMultiSelectable).toBe('true');
    });

    it.runIf(isChromium)('names the items by their label, without the icon', async () => {
      const el = await make(item('One', 'icon="&#xE8A5;" selected') + item('', ICON));
      const [list, one, files] = await Promise.all([axNode(el), axNode(el.items[0]), axNode(el.items[1])]);
      expect([list.role, list.name]).toEqual(['listbox', 'Views']);
      expect([one.role, one.name, one.props.selected]).toEqual(['option', 'One', true]);
      expect([files.role, files.name]).toEqual(['option', 'Files']);
    });
  });
});
