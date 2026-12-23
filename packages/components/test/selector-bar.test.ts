import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { SelectorBarSelectionChangedDetail, WinSelectorBar, WinSelectorBarItem } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue } from './helpers.js';

afterEach(cleanup);

const item = (text: string, attrs = 'icon="&#xE8A5;"') => `<win-selector-bar-item ${attrs}>${text}</win-selector-bar-item>`;
const THREE = item('One', 'icon="&#xE8A5;" selected') + item('Two') + item('Three');
const NONE = item('One') + item('Two') + item('Three');

async function make(body = THREE, attrs = '', theme?: 'light' | 'dark'): Promise<WinSelectorBar> {
  const el = await fixture<WinSelectorBar>(`<win-selector-bar aria-label="Views" ${attrs}>${body}</win-selector-bar>`, theme);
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
const changes = (el: WinSelectorBar): SelectorBarSelectionChangedDetail[] => {
  const seen: SelectorBarSelectionChangedDetail[] = [];
  el.addEventListener('selectionchanged', (e) => seen.push((e as CustomEvent<SelectorBarSelectionChangedDetail>).detail));
  return seen;
};
const selected = (el: WinSelectorBar) => el.items.map((i) => i.selected);
const stops = (el: WinSelectorBar) => el.items.map((i) => i.getAttribute('tabindex'));
const focused = (el: WinSelectorBar) => el.items.indexOf(document.activeElement as WinSelectorBarItem);
const color = (el: Element, name: string) => rgba(getComputedStyle(part(el, name)).color);
const scroller = (el: WinSelectorBar) => shadow(el, '.scroller');

async function press(el: WinSelectorBar, keys: string): Promise<void> {
  await userEvent.keyboard(keys);
  await update(el);
}

describe('win-selector-bar', () => {
  describe('layout', () => {
    it('is as wide as its items and 48 high, with items of 40', async () => {
      const el = await make();
      const [one, two, three] = el.items.map((i) => rel(el, i));
      expect(rel(el, el).h).toBe(48);
      expect([one.x, one.y, one.h]).toEqual([0, 4, 40]);
      expect(two.x).toBeCloseTo(one.w, 2);
      expect(rel(el, el).w).toBeCloseTo(three.x + three.w, 2);
    });

    it('places the icon, the label and the pill', async () => {
      const el = await make();
      const [one] = el.items;
      const icon = rel(one, part(one, 'icon'));
      const label = rel(one, part(one, 'label'));
      const pill = rel(one, part(one, 'pill'));
      expect([icon.x, icon.y, icon.w, icon.h]).toEqual([12, 10, 16, 20]);
      // The half pixel is DirectWrite's baseline.
      expect([label.x, label.y]).toEqual([36, 10.5]);
      expect(rel(one, one).w).toBeCloseTo(36 + label.w + 12, 2);
      expect([pill.y, pill.w, pill.h]).toEqual([37, 16, 3]);
      expect(pill.x + 8).toBeCloseTo(rel(one, one).w / 2, 1);
    });

    it('makes an item with only an icon 40 by 40', async () => {
      const el = await make(item('', 'icon="&#xE8A5;" aria-label="Files"'));
      const box = rel(el, el.items[0]);
      expect([box.w, box.h]).toEqual([40, 40]);
    });

    it('rounds the label up to the device pixel, so a bar of text is 47 high', async () => {
      const el = await make(item('One', '') + item('Two', ''));
      const step = 1 / devicePixelRatio;
      const label = rel(el, part(el.items[0], 'label'));
      expect(label.w / step).toBeCloseTo(Math.round(label.w / step), 2);
      const line = (el.items[0].getBoundingClientRect().height - 20) / step;
      expect(line).toBeCloseTo(Math.round(line), 2);
      if (devicePixelRatio === 1) expect(rel(el, el).h).toBe(47);
    });

    it('centers the pill under the contents when the item is wider', async () => {
      const el = await make(item('One', 'selected style="width: 160px"'));
      const [one] = el.items;
      expect(rel(one, one).w).toBe(160);
      const pill = rel(one, part(one, 'pill'));
      expect(pill.x + 8).toBeCloseTo(rel(one, part(one, 'content')).w / 2, 1);
    });

    it('mirrors from right to left', async () => {
      const el = await make(THREE, 'dir="rtl"');
      const [one, two] = el.items.map((i) => i.getBoundingClientRect());
      expect(one.left).toBeCloseTo(two.right, 1);
      expect(one.right - part(el.items[0], 'icon').getBoundingClientRect().right).toBeCloseTo(12, 1);
    });

    it('keeps the focus ring inside the bar beside the first and the last item', async () => {
      const el = await make();
      const rings = el.items.map((i) => {
        const r = rel(i, shadow(i, '.focus-ring'));
        return [r.x, rel(i, i).w - r.x - r.w].map((v) => Math.round(v));
      });
      // 3 of ring around it: an edge at 1 reaches 2 past the item.
      expect(rings).toEqual([
        [3, 1],
        [1, 1],
        [1, 3],
      ]);
    });

    it('takes its own icon markup', async () => {
      const el = await make(`<win-selector-bar-item><svg slot="icon" width="24" height="24"></svg>One</win-selector-bar-item>`);
      expect(part(el.items[0], 'icon').hidden).toBe(false);
      expect(rel(el, el.items[0].querySelector('svg')!).w).toBe(16);
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const) {
      it(`uses the WinUI brushes, ${theme}`, async () => {
        const el = await make(item('One', 'selected') + item('Two') + item('Three', 'disabled'), '', theme);
        const token = (name: string) => rgba(tokenValue(el, `--win-${name}`));
        expect(el.items.map((i) => color(i, 'label'))).toEqual([
          token('text-fill-color-primary'),
          token('text-fill-color-primary'),
          token('text-fill-color-disabled'),
        ]);
        expect(rgba(getComputedStyle(part(el.items[0], 'pill')).backgroundColor)).toEqual(token('accent-fill-color-default'));
        expect(el.items.map((i) => getComputedStyle(part(i, 'pill')).opacity)).toEqual(['1', '0', '0']);
      });
    }

    it('keeps the full color of a selected item that is disabled, with a gray pill', async () => {
      const el = await make(item('One', 'selected disabled') + item('Two'));
      expect(color(el.items[0], 'label')).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary')));
      expect(rgba(getComputedStyle(part(el.items[0], 'pill')).backgroundColor)).toEqual(
        rgba(tokenValue(el, '--win-accent-fill-color-disabled')),
      );
    });

    it('turns secondary under the pointer', async () => {
      const el = await make();
      await userEvent.hover(el.items[1]);
      expect(color(el.items[1], 'label')).toEqual(rgba(tokenValue(el, '--win-text-fill-color-secondary')));
      await userEvent.unhover(el.items[1]);
    });
  });

  describe('selection', () => {
    it('selects nothing by itself', async () => {
      const el = await make(NONE);
      expect([el.selectedIndex, el.selectedItem]).toEqual([-1, null]);
      expect(selected(el)).toEqual([false, false, false]);
    });

    it('takes the selection from the markup, without an event', async () => {
      const el = document.createElement('win-selector-bar') as WinSelectorBar;
      const seen = changes(el);
      el.innerHTML = item('One') + item('Two', 'selected');
      const host = await fixture('<div></div>');
      host.append(el);
      await update(el);
      expect([el.selectedIndex, el.selectedItem, el.getAttribute('selected-index')]).toEqual([1, el.items[1], '1']);
      expect(seen).toEqual([]);
    });

    it('takes an index from the markup', async () => {
      const el = await make(NONE, 'selected-index="2"');
      expect(selected(el)).toEqual([false, false, true]);
    });

    it('selects by click and reports it once', async () => {
      const el = await make();
      const seen = changes(el);
      const [one, two] = el.items;
      await userEvent.click(two);
      await update(el);
      expect(selected(el)).toEqual([false, true, false]);
      expect(el.selectedIndex).toBe(1);
      await userEvent.click(two);
      await update(el);
      expect(seen).toEqual([{ item: two, previous: one }]);
    });

    it('can be set by index, by item and on the item', async () => {
      const el = await make();
      const seen = changes(el);
      const [one, two, three] = el.items;
      el.selectedIndex = 2;
      await update(el);
      expect(el.selectedItem).toBe(three);
      el.selectedItem = two;
      await update(el);
      expect(el.selectedIndex).toBe(1);
      one.selected = true;
      await update(el);
      expect(selected(el)).toEqual([true, false, false]);
      el.selectedItem = null;
      await update(el);
      expect([el.selectedIndex, ...selected(el)]).toEqual([-1, false, false, false]);
      expect(seen).toEqual([
        { item: three, previous: one },
        { item: two, previous: three },
        { item: one, previous: two },
        { item: null, previous: one },
      ]);
    });

    it('keeps the item when others come before it, and nothing when it is removed', async () => {
      const el = await make();
      const seen = changes(el);
      const [one] = el.items;
      el.insertAdjacentHTML('afterbegin', item('Zero'));
      await update(el);
      expect([el.selectedIndex, el.selectedItem]).toEqual([1, one]);
      expect(seen).toEqual([]);
      one.remove();
      await update(el);
      expect([el.selectedIndex, el.selectedItem, one.selected]).toEqual([-1, null, false]);
      expect(seen).toEqual([{ item: null, previous: one }]);
    });

    it('waits for the item of an index', async () => {
      const el = await make('', 'selected-index="1"');
      expect([el.selectedIndex, el.selectedItem]).toEqual([1, null]);
      el.innerHTML = NONE;
      await update(el);
      expect(el.selectedItem).toBe(el.items[1]);
    });

    it('ignores disabled items', async () => {
      const el = await make(item('One', 'selected') + item('Two', 'disabled'));
      el.items[1].click();
      await update(el);
      expect(el.selectedIndex).toBe(0);
    });

    it('ignores everything when the bar is disabled', async () => {
      const el = await make(THREE, 'disabled');
      el.items[1].click();
      await update(el);
      expect(el.selectedIndex).toBe(0);
      expect(stops(el)).toEqual([null, null, null]);
      el.disabled = false;
      await update(el);
      expect(stops(el)).toEqual(['0', '-1', '-1']);
    });
  });

  describe('keyboard', () => {
    it('has one tab stop: the selected item, or the first', async () => {
      const el = await make(item('One') + item('Two', 'selected') + item('Three'));
      expect(stops(el)).toEqual(['-1', '0', '-1']);
      const none = await make(item('One', 'disabled') + item('Two') + item('Three'));
      expect(stops(none)).toEqual([null, '0', '-1']);
    });

    it('selects with the arrows, skips disabled items and stops at the ends', async () => {
      const el = await make(item('One', 'selected') + item('Two', 'disabled') + item('Three'));
      el.focus();
      await press(el, '{ArrowRight}');
      expect([focused(el), el.selectedIndex]).toEqual([2, 2]);
      await press(el, '{ArrowRight}');
      expect([focused(el), el.selectedIndex]).toEqual([2, 2]);
      await press(el, '{ArrowLeft}');
      expect([focused(el), el.selectedIndex]).toEqual([0, 0]);
      await press(el, '{ArrowDown}');
      expect(focused(el)).toBe(0);
    });

    it('mirrors the arrows from right to left', async () => {
      const el = await make(THREE, 'dir="rtl"');
      el.focus();
      await press(el, '{ArrowLeft}');
      expect(el.selectedIndex).toBe(1);
    });

    it('goes to the ends with Home, End, Page Up and Page Down', async () => {
      const el = await make();
      el.focus();
      const seen: number[] = [];
      for (const key of ['{End}', '{Home}', '{PageDown}', '{PageUp}']) {
        await press(el, key);
        seen.push(el.selectedIndex);
      }
      expect(seen).toEqual([2, 0, 2, 0]);
    });

    it('moves only focus with Ctrl, and selects with Space or Enter', async () => {
      const el = await make();
      el.focus();
      await press(el, '{Control>}{ArrowRight}{/Control}');
      expect([focused(el), el.selectedIndex]).toEqual([1, 0]);
      expect(stops(el)).toEqual(['-1', '0', '-1']);
      await press(el, ' ');
      expect(el.selectedIndex).toBe(1);
      await press(el, '{Control>}{ArrowRight}{/Control}{Enter}');
      expect(el.selectedIndex).toBe(2);
      el.items[2].blur();
      await update(el);
      expect(stops(el)).toEqual(['-1', '-1', '0']);
    });

    it('selects the item that gets focus when nothing is selected', async () => {
      const el = await make(NONE);
      const seen = changes(el);
      el.focus();
      await update(el);
      expect(seen).toEqual([{ item: el.items[0], previous: null }]);
      el.selectedItem = null;
      await update(el);
      expect(el.selectedIndex).toBe(-1);
      expect(focused(el)).toBe(0);
    });

    it('lets go of focus when the item is disabled, and keeps it selected', async () => {
      const el = await make();
      el.focus();
      el.items[0].disabled = true;
      await update(el);
      expect([focused(el), el.selectedIndex]).toEqual([-1, 0]);
      expect(stops(el)).toEqual([null, '0', '-1']);
    });
  });

  describe('overflow', () => {
    const many = Array.from({ length: 8 }, (_, i) => item(`View number ${i + 1}`)).join('');
    const narrow = (attrs = '') => make(many, `style="max-width: 250px" ${attrs}`);
    const inside = (el: WinSelectorBar, i: number) => {
      const r = rel(el, el.items[i]);
      return r.x >= 0 && r.x + r.w <= 250.5;
    };

    it('never gets wider than its container', async () => {
      const box = await fixture(`<div style="width: 250px"><win-selector-bar>${many}</win-selector-bar></div>`);
      await update(box);
      const el = box.firstElementChild as WinSelectorBar;
      expect(el.getBoundingClientRect().width).toBe(250);
      expect(box.scrollWidth).toBe(250);
      expect(scroller(el).scrollWidth).toBeGreaterThan(600);
    });

    it('shows the selected item, at first and on a change', async () => {
      const el = await narrow('selected-index="4"');
      await expect.poll(() => inside(el, 4)).toBe(true);
      el.selectedIndex = 0;
      await expect.poll(() => inside(el, 0)).toBe(true);
      expect(window.scrollY).toBe(0);
    });

    it('shows all of the last item when it is selected at first', async () => {
      const el = await narrow('selected-index="7"');
      await expect.poll(() => inside(el, 7)).toBe(true);
      await update(el);
      const { scrollLeft, scrollWidth, clientWidth } = scroller(el);
      expect(scrollLeft).toBeCloseTo(scrollWidth - clientWidth, 0);
      expect(inside(el, 7)).toBe(true);
    });

    it('shows the selected item of a bar that was hidden at first', async () => {
      const box = await fixture(`<div style="width: 250px" hidden><win-selector-bar selected-index="5">${many}</win-selector-bar></div>`);
      await update(box);
      box.hidden = false;
      const el = box.firstElementChild as WinSelectorBar;
      await expect.poll(() => inside(el, 5)).toBe(true);
    });

    it('stays where the user scrolled it when its width changes', async () => {
      const el = await narrow('selected-index="4"');
      await expect.poll(() => inside(el, 4)).toBe(true);
      scroller(el).dispatchEvent(new WheelEvent('wheel', { deltaY: -5000, bubbles: true, composed: true, cancelable: true }));
      expect(scroller(el).scrollLeft).toBe(0);
      el.style.maxWidth = '240px';
      await update(el);
      expect(scroller(el).scrollLeft).toBe(0);
    });

    it('shows the focused item', async () => {
      const el = await narrow('selected-index="0"');
      el.focus();
      await press(el, '{Control>}{End}{/Control}');
      await expect.poll(() => inside(el, 7)).toBe(true);
      expect(el.selectedIndex).toBe(0);
    });

    it('scrolls with the wheel and leaves the wheel to the page at the end', async () => {
      const el = await narrow();
      const wheel = (deltaY: number) => {
        const e = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
        scroller(el).dispatchEvent(e);
        return e.defaultPrevented;
      };
      expect(wheel(100)).toBe(true);
      expect(scroller(el).scrollLeft).toBe(100);
      expect(wheel(5000)).toBe(true);
      expect(wheel(100)).toBe(false);
    });
  });

  describe('accessibility', () => {
    it('is a horizontal list of tabs', async () => {
      const el = await make(item('One', 'selected') + item('Two', 'disabled'));
      expect([internals(el).role, internals(el).ariaOrientation]).toEqual(['tablist', 'horizontal']);
      expect(el.items.map((i) => internals(i)).map((i) => [i.role, i.ariaSelected, i.ariaDisabled])).toEqual([
        ['tab', 'true', null],
        ['tab', 'false', 'true'],
      ]);
    });

    it.runIf(isChromium)('names the items by their label, without the icon', async () => {
      const el = await make(item('One', 'icon="&#xE8A5;" selected') + item('', 'icon="&#xE8A5;" aria-label="Files"'));
      const [bar, one, files] = await Promise.all([axNode(el), axNode(el.items[0]), axNode(el.items[1])]);
      expect([bar.role, bar.name]).toEqual(['tablist', 'Views']);
      expect([one.role, one.name, one.props.selected]).toEqual(['tab', 'One', true]);
      expect([files.role, files.name]).toEqual(['tab', 'Files']);
    });

    it('follows a label that is edited in place', async () => {
      const el = await make(item('One') + `<win-selector-bar-item icon="&#xE8A5;"> </win-selector-bar-item>`);
      const [, two] = el.items;
      expect(part(two, 'label').hidden).toBe(true);
      two.firstChild!.nodeValue = 'Two';
      await update(el);
      expect(part(two, 'label').hidden).toBe(false);
    });
  });
});
