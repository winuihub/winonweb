import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { TabViewTabReorderDetail, WinTabView, WinTabViewItem } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(cleanup);

const ICON = 'icon="&#xE8A5;"';
const tab = (header: string, attrs = ICON, body = `Page of ${header}`) =>
  `<win-tab-view-item header="${header}" ${attrs}>${body}</win-tab-view-item>`;
const THREE = tab('One') + tab('Two') + tab('Three');

async function make(attrs = '', body = THREE, width = 800, theme?: 'light' | 'dark'): Promise<WinTabView> {
  const el = await fixture<WinTabView>(`<win-tab-view style="width: ${width}px" ${attrs}>${body}</win-tab-view>`, theme);
  await update(el);
  return el;
}

/** Let slot changes, the tabs' own updates and the overflow measurement come through. */
async function update(el: Element): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await settle(el.parentElement ?? document);
    await nextFrame();
  }
  await settle(el.parentElement ?? document);
}

const all = (el: WinTabView, selector: string) => [...el.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
const boxes = (el: WinTabView) => all(el, '.item');
const tabs = (el: WinTabView) => all(el, '[role="tab"]');
const closes = (el: WinTabView) => all(el, '.close');
const titles = (el: WinTabView) => tabs(el).map((t) => t.getAttribute('aria-label'));
const focused = (el: WinTabView) => {
  const active = el.shadowRoot!.activeElement;
  if (!active) return null;
  return active.matches('.add') ? 'add' : `${active.matches('.close') ? 'x ' : ''}${titles(el)[boxes(el).indexOf(active.closest('.item')!)]}`;
};
const rel = (el: Element, child: Element) => {
  const a = el.getBoundingClientRect();
  const b = child.getBoundingClientRect();
  return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height, right: a.right - b.right };
};
const listen = <T>(el: Element, type: string): T[] => {
  const seen: T[] = [];
  el.addEventListener(type, (e) => seen.push((e as CustomEvent<T>).detail));
  return seen;
};
const pointer = (target: EventTarget, type: string, x: number, y: number, init: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, composed: true, cancelable: true, pointerId: 7, pointerType: 'mouse', clientX: x, clientY: y, ...init }),
  );
const center = (el: Element) => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2] as const;
};
/** Drag a tab by a distance, and leave it lifted. */
async function lift(el: WinTabView, index: number, by: number): Promise<{ drop: () => Promise<void> }> {
  const target = tabs(el)[index];
  const [x, y] = center(target);
  pointer(target, 'pointerdown', x, y, { button: 0 });
  pointer(window, 'pointermove', x + by / 2, y);
  pointer(window, 'pointermove', x + by, y);
  await update(el);
  return {
    drop: async () => {
      pointer(window, 'pointerup', x + by, y, { button: 0 });
      await update(el);
      await update(el);
    },
  };
}

describe('win-tab-view', () => {
  describe('layout', () => {
    it('has tabs of 240 by 32 under 8 of padding, the first at 8, and the add button after them', async () => {
      const el = await make();
      expect(rel(el, part(el, 'strip')).h).toBe(40);
      expect(boxes(el).map((b) => rel(el, b).x)).toEqual([8, 248, 488]);
      expect(boxes(el).map((b) => [rel(el, b).y, rel(el, b).w, rel(el, b).h])).toEqual(Array(3).fill([8, 240, 32]));
      const add = rel(el, part(el, 'add-button'));
      expect([add.x, add.y, add.w, add.h]).toEqual([735, 13, 32, 24]);
      expect(rel(el, part(el, 'content')).y).toBe(40);
    });

    it('places the icon, the title and the close button, 1px further out in the selected tab', async () => {
      const el = await make();
      const [selected, other] = boxes(el);
      const at = (box: HTMLElement) => ({
        icon: rel(box, box.querySelector('.icon')!).x,
        close: rel(box, box.querySelector('.close')!).right,
      });
      expect(at(selected)).toEqual({ icon: 8, close: 4 });
      expect(at(other)).toEqual({ icon: 9, close: 5 });
      const icon = rel(other, other.querySelector('.icon')!);
      expect([icon.w, icon.h, icon.y]).toEqual([16, 16, 8]);
      const close = rel(other, other.querySelector('.close')!);
      expect([close.w, close.h, close.y]).toEqual([32, 24, 4]);
      const text = getComputedStyle(other.querySelector('.text')!);
      expect([text.fontSize, text.fontWeight]).toEqual(['12px', '400']);
      expect(getComputedStyle(selected.querySelector('.text')!).fontWeight).toBe('600');
    });

    it('shares the width equally, down to 100', async () => {
      const el = await make('', THREE, 500);
      // 500 less 4 before the tabs, 8 around them and the add button's 35.
      for (const box of boxes(el)) expect(rel(el, box).w).toBeCloseTo(453 / 3, 1);
      expect(all(el, '.scroll').length).toBe(0);
      expect(rel(el, part(el, 'add-button')).right).toBeCloseTo(0, 1);
      el.style.width = '300px';
      await update(el);
      expect(boxes(el).map((b) => rel(el, b).w)).toEqual([100, 100, 100]);
      expect(all(el, '.scroll').length).toBe(2);
    });

    it('sizes tabs to their content', async () => {
      const el = await make('tab-width-mode="size-to-content"', tab('Home') + tab('Hi', '') + tab('A document with a long name that goes on', ICON));
      const [home, hi, long] = boxes(el).map((b) => rel(el, b).w);
      const text = (i: number) => {
        const t = boxes(el)[i].querySelector<HTMLElement>('.text')!;
        const s = getComputedStyle(t);
        return t.getBoundingClientRect().width + parseFloat(s.marginLeft);
      };
      // Icon and gap 26, close button and gap 36, padding and border 14; less 2 for the selected one.
      expect(home).toBeCloseTo(text(0) + 26 + 36 + 14 - 2, 1);
      expect(hi).toBeCloseTo(text(1) + 36 + 14, 1);
      expect(long).toBeGreaterThan(240);
    });

    it('shows only the icon of unselected tabs in compact mode, with room for a missing one', async () => {
      const el = await make('tab-width-mode="compact"', tab('One') + tab('Two') + tab('Three', ''));
      expect(boxes(el).slice(1).map((b) => rel(el, b).w)).toEqual([66, 66]);
      expect(getComputedStyle(boxes(el)[1].querySelector('.text')!).display).toBe('none');
      expect(rel(el, boxes(el)[0]).w).toBeGreaterThan(66);
      expect(titles(el)).toEqual(['One', 'Two', 'Three']);
    });

    it('fills the strip with a header and a footer, and takes their width off the tabs', async () => {
      const el = await make(
        '',
        `<span slot="tab-strip-header" style="width: 60px">H</span><span slot="tab-strip-footer" style="width: 100px">F</span>${THREE}`,
      );
      expect(rel(el, boxes(el)[0]).x).toBe(66);
      expect(rel(el, boxes(el)[0]).w).toBeCloseTo((800 - 60 - 2 - 8 - 35 - 100) / 3, 1);
      expect(rel(el, el.querySelector('[slot="tab-strip-footer"]')!).right).toBeCloseTo(0, 1);
    });

    it('gives the page a set height, or takes the height of the page', async () => {
      const el = await make('', tab('One', '', '<div style="height: 70px"></div>'));
      expect(rel(el, el).h).toBe(110);
      el.style.height = '400px';
      await update(el);
      expect(rel(el, el.items[0]).h).toBe(360);
    });

    it('is as tall as a tall title, with the other tabs', async () => {
      const el = await make('', `${tab('One', 'header-slot="rich"')}${tab('Two')}<b slot="rich" style="display: block; height: 40px">Rich</b>`);
      const heights = boxes(el).map((b) => rel(el, b).h);
      expect(heights).toEqual([48, 48]);
      expect(rel(el, part(el, 'strip')).h).toBe(56);
    });
  });

  describe('look', () => {
    it.each(['light', 'dark'] as const)('matches the theme resources in %s', async (theme) => {
      const el = await make('', THREE, 800, theme);
      const [selected, other] = boxes(el);
      const fill = getComputedStyle(selected.querySelector('.shape')!).backgroundColor;
      expect(rgba(fill)).toEqual(rgba(tokenValue(el, '--win-solid-background-fill-color-tertiary')));
      const color = (box: HTMLElement) => rgba(getComputedStyle(box.querySelector('.tab')!).color);
      expect(color(selected)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary', 'color')));
      expect(color(other)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-secondary', 'color')));
      expect(rgba(getComputedStyle(closes(el)[1]).color)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary', 'color')));
      const separator = getComputedStyle(other.querySelector('.separator')!);
      expect([separator.width, separator.height]).toEqual(['1px', '16px']);
      expect(rgba(separator.backgroundColor)).toEqual(rgba(tokenValue(el, '--win-divider-stroke-color-default')));
    });

    it('draws the line along the strip but not under the selected tab, 2px clear of it', async () => {
      const el = await make('selected-index="1"');
      const line = (e: Element) => getComputedStyle(e, '::before');
      const [a, b, c] = boxes(el);
      expect([line(a).right, line(a).left]).toEqual(['2px', '0px']);
      expect(line(b).display).toBe('none');
      expect([line(c).right, line(c).left]).toEqual(['0px', '2px']);
      el.selectedIndex = 0;
      await update(el);
      expect(line(all(el, '.edge')[0]).right).toBe('2px');
      expect(line(all(el, '.edge')[1]).left).toBe('0px');
    });

    it('shows separators except beside the selected tab and a hovered one', async () => {
      const el = await make('selected-index="1"', THREE + tab('Four') + tab('Five'));
      const shown = () => boxes(el).map((b) => getComputedStyle(b.querySelector('.separator')!).display !== 'none');
      expect(shown()).toEqual([false, false, true, true, true]);
      await userEvent.hover(tabs(el)[3]);
      expect(shown()).toEqual([false, false, false, false, true]);
      await userEvent.unhover(tabs(el)[3]);
    });

    it('fills a hovered tab', async () => {
      const el = await make();
      await userEvent.hover(tabs(el)[1]);
      expect(rgba(getComputedStyle(tabs(el)[1]).backgroundColor)).toEqual(
        rgba(tokenValue(el, '--win-layer-on-mica-base-alt-fill-color-secondary')),
      );
      await userEvent.hover(closes(el)[1]);
      expect(rgba(getComputedStyle(closes(el)[1]).backgroundColor)).toEqual(rgba(tokenValue(el, '--win-subtle-fill-color-secondary')));
      await userEvent.unhover(closes(el)[1]);
    });

    it('shows close buttons only under the pointer with pointer-over', async () => {
      const el = await make('close-button-overlay-mode="pointer-over"');
      const shown = () => closes(el).map((b) => getComputedStyle(b).display !== 'none');
      expect(shown()).toEqual([true, false, false]);
      await userEvent.hover(tabs(el)[2]);
      expect(shown()).toEqual([true, false, true]);
      await userEvent.unhover(tabs(el)[2]);
    });

    it('takes an image or markup for an icon', async () => {
      const src = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22/%3E';
      const el = await make('', `${tab('One', `icon-src="${src}"`)}${tab('Two', 'icon-slot="flag"')}<i slot="flag" style="width: 12px; height: 12px"></i>`);
      await wait(50);
      const image = boxes(el)[0].querySelector('img')!;
      expect([image.getBoundingClientRect().width, image.getAttribute('alt')]).toEqual([16, '']);
      const flag = rel(boxes(el)[1], el.querySelector('i')!);
      expect([flag.x, flag.y, flag.w]).toEqual([11, 10, 12]);
    });
  });

  describe('selection', () => {
    it('selects the first tab and shows its page', async () => {
      const el = await make();
      expect([el.selectedIndex, el.selectedItem === el.items[0]]).toEqual([0, true]);
      expect(el.items.map((i) => i.selected)).toEqual([true, false, false]);
      expect(el.items.map((i) => getComputedStyle(i).display)).toEqual(['block', 'none', 'none']);
    });

    it('takes selected-index, a selected attribute, or neither', async () => {
      expect((await make('selected-index="2"')).selectedItem!.header).toBe('Three');
      expect((await make('', tab('One') + tab('Two', 'selected'))).selectedIndex).toBe(1);
      const none = await make('selected-index="-1"');
      expect([none.selectedIndex, none.selectedItem]).toEqual([-1, null]);
    });

    it('waits for the tab of an index that is not there yet', async () => {
      const el = await make('selected-index="2"', '');
      expect([el.selectedIndex, el.selectedItem]).toEqual([2, null]);
      el.innerHTML = THREE;
      await update(el);
      expect(el.selectedItem!.header).toBe('Three');
    });

    it('selects by click, index, item and the selected property, and says so', async () => {
      const el = await make();
      const seen = listen<{ item: WinTabViewItem; previous: WinTabViewItem }>(el, 'selectionchanged');
      await userEvent.click(tabs(el)[1]);
      await update(el);
      expect(el.selectedIndex).toBe(1);
      el.selectedIndex = 2;
      await update(el);
      el.selectedItem = el.items[0];
      await update(el);
      el.items[0].selected = false;
      el.items[1].selected = true;
      await update(el);
      expect(el.selectedIndex).toBe(1);
      expect(seen.map((d) => [d.previous.header, d.item.header])).toEqual([
        ['One', 'Two'],
        ['Two', 'Three'],
        ['Three', 'One'],
        ['One', 'Two'],
      ]);
    });

    it('selects as the mouse goes down, but not a touch', async () => {
      const el = await make();
      const press = async (i: number, pointerType: string) => {
        pointer(tabs(el)[i], 'pointerdown', ...center(tabs(el)[i]), { button: 0, pointerType });
        pointer(window, 'pointerup', 0, 0, { button: 0, pointerType });
        await update(el);
      };
      await press(1, 'touch');
      expect(el.selectedIndex).toBe(0);
      await press(1, 'mouse');
      expect(el.selectedIndex).toBe(1);
    });

    it('does not select a disabled tab', async () => {
      const el = await make('', tab('One') + tab('Two', 'disabled') + tab('Three'));
      tabs(el)[1].click();
      await update(el);
      expect(el.selectedIndex).toBe(0);
      expect((closes(el)[1] as HTMLButtonElement).disabled).toBe(true);
    });

    it('keeps the selected tab when others come and go before it', async () => {
      const el = await make('selected-index="1"');
      const seen = listen(el, 'selectionchanged');
      const two = el.selectedItem;
      el.insertAdjacentHTML('afterbegin', tab('Zero'));
      await update(el);
      expect([el.selectedIndex, el.selectedItem === two]).toEqual([2, true]);
      el.items[0].remove();
      el.items[0].remove();
      await update(el);
      expect([el.selectedIndex, el.selectedItem === two]).toEqual([0, true]);
      expect(seen).toEqual([]);
    });

    it('selects what takes the place of the selected tab, else the last, past disabled ones', async () => {
      const el = await make('selected-index="1"', THREE + tab('Four'));
      el.selectedItem!.remove();
      await update(el);
      expect(el.selectedItem!.header).toBe('Three');
      el.selectedIndex = 2;
      await update(el);
      el.items[1].disabled = true;
      el.selectedItem!.remove();
      await update(el);
      expect(el.selectedItem!.header).toBe('One');
    });

    it('selects the first tab to come when all had gone', async () => {
      const el = await make();
      el.replaceChildren();
      await update(el);
      expect(el.selectedItem).toBe(null);
      el.innerHTML = tab('New') + tab('Newer');
      await update(el);
      expect(el.selectedItem!.header).toBe('New');
    });

    it('moves focus from the old page to the first stop of the new one, or its tab', async () => {
      const el = await make('', tab('One', '', '<button>A</button>') + tab('Two', '', '<p>x</p><button>B</button>') + tab('Three'));
      el.items[0].querySelector('button')!.focus();
      el.selectedIndex = 1;
      await update(el);
      expect(document.activeElement).toBe(el.items[1].querySelector('button'));
      el.selectedIndex = 2;
      await update(el);
      expect(focused(el)).toBe('Three');
    });
  });

  describe('closing and adding', () => {
    it('asks to close from the button, a middle click and the method, and closes nothing', async () => {
      const el = await make();
      const seen = listen<{ item: WinTabViewItem; index: number }>(el, 'tabcloserequested');
      const own = vi.fn();
      el.items[1].addEventListener('closerequested', own);
      closes(el)[1].click();
      tabs(el)[1].dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true }));
      el.items[1].requestClose();
      expect(seen.map((d) => [d.item.header, d.index])).toEqual(Array(3).fill(['Two', 1]));
      expect(own).toHaveBeenCalledTimes(3);
      await update(el);
      expect([el.items.length, el.selectedIndex]).toEqual([3, 0]);
    });

    it('has no close button on a tab that cannot be closed', async () => {
      const el = await make('', tab('One', 'no-close') + tab('Two'));
      const seen = listen(el, 'tabcloserequested');
      expect(closes(el).length).toBe(1);
      tabs(el)[0].dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true }));
      tabs(el)[0].focus();
      await userEvent.keyboard('{Control>}{F4}{/Control}');
      expect(seen).toEqual([]);
    });

    it('asks to add, announces the new tab, and can hide the button', async () => {
      const el = await make();
      el.addEventListener('addtabbuttonclick', () => {
        el.insertAdjacentHTML('beforeend', tab('Four'));
        el.selectedIndex = 3;
      });
      await userEvent.click(part(el, 'add-button'));
      await update(el);
      expect(el.selectedItem!.header).toBe('Four');
      expect(shadow(el, '[role="status"]').textContent).toBe('New tab added.');
      el.addTabButtonVisible = false;
      await update(el);
      expect(el.shadowRoot!.querySelector('.add')).toBe(null);
      expect(el.hasAttribute('no-add-tab-button')).toBe(true);
    });

    it('keeps the tabs\u2019 width while the pointer closes them, and lets it go when it leaves', async () => {
      const five = THREE + tab('Four') + tab('Five');
      const el = await make('', five);
      const width = () => rel(el, boxes(el)[0]).w;
      const before = width();
      expect(before).toBeLessThan(240);
      const strip = part(el, 'strip');
      pointer(strip, 'pointerenter', 0, 0);
      el.items[1].remove();
      await update(el);
      expect(width()).toBeCloseTo(before, 1);
      // The last tab: the others share its room, so that the new last close button comes under the pointer.
      const right = boxes(el)[3].getBoundingClientRect().right;
      el.items[3].remove();
      await update(el);
      expect(boxes(el)[2].getBoundingClientRect().right).toBeCloseTo(right, 0);
      pointer(strip, 'pointerleave', 0, 0);
      await update(el);
      expect(width()).toBe(240);
    });

    it('moves focus from a closed tab to the next, the one before, and the add button', async () => {
      const el = await make('', tab('One') + tab('Two') + tab('Three', 'disabled'));
      el.addEventListener('tabcloserequested', (e) => (e as CustomEvent).detail.item.remove());
      tabs(el)[0].focus();
      el.items[0].requestClose();
      await update(el);
      expect(focused(el)).toBe('Two');
      el.items[0].requestClose();
      await update(el);
      expect(focused(el)).toBe('add');
    });

    it('moves focus on when the tab is closed from within its page', async () => {
      const el = await make('', tab('One', '', '<button>A</button>') + tab('Two', '', '<button>B</button>'));
      el.addEventListener('tabcloserequested', (e) => (e as CustomEvent).detail.item.remove());
      el.items[0].querySelector('button')!.focus();
      await userEvent.keyboard('{Control>}{F4}{/Control}');
      await update(el);
      expect(document.activeElement?.textContent).toBe('B');
    });
  });

  describe('keyboard', () => {
    it('is one Tab stop for the tabs and one for the add button', async () => {
      const el = await make('selected-index="1"', tab('One', '') + tab('Two', '', '<button>B</button>'));
      const before = document.createElement('button');
      el.before(before);
      before.focus();
      await userEvent.tab();
      expect(focused(el)).toBe('Two');
      await userEvent.tab();
      expect(focused(el)).toBe('add');
      await userEvent.tab();
      expect(document.activeElement).toBe(el.items[1].querySelector('button'));
    });

    it('moves with the arrows over tabs, close buttons and the add button, round and round', async () => {
      const el = await make('', tab('One') + tab('Two', 'disabled') + tab('Three', 'no-close'));
      tabs(el)[0].focus();
      const seen: (string | null)[] = [];
      for (let i = 0; i < 4; i++) {
        await userEvent.keyboard('{ArrowRight}');
        seen.push(focused(el));
      }
      expect(seen).toEqual(['x One', 'Three', 'add', 'One']);
      await userEvent.keyboard('{ArrowLeft}');
      expect(focused(el)).toBe('add');
      await userEvent.keyboard('{Home}');
      await update(el);
      expect(el.selectedIndex).toBe(0);
    });

    it('goes to the ends with Home and End, and selects with Space and Enter', async () => {
      const el = await make();
      tabs(el)[0].focus();
      await userEvent.keyboard('{End}');
      expect([focused(el), el.selectedIndex]).toEqual(['Three', 0]);
      await userEvent.keyboard(' ');
      await update(el);
      expect(el.selectedIndex).toBe(2);
      await userEvent.keyboard('{Home}{Enter}');
      await update(el);
      expect([focused(el), el.selectedIndex]).toEqual(['One', 0]);
    });

    it('mirrors the arrows from right to left', async () => {
      const el = await make('dir="rtl"');
      tabs(el)[0].focus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(focused(el)).toBe('x One');
      expect(rel(el, boxes(el)[0]).right).toBe(8);
      expect(rel(el, boxes(el)[1]).right).toBe(248);
    });

    it('changes tabs with Ctrl+Tab from anywhere in it, past disabled ones', async () => {
      const el = await make('', tab('One', '', '<button>A</button>') + tab('Two', 'disabled') + tab('Three'));
      const press = async (shiftKey = false) => {
        const target = el.selectedItem!.querySelector('button') ?? el;
        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', ctrlKey: true, shiftKey, bubbles: true, cancelable: true }));
        await update(el);
        return el.selectedItem!.header;
      };
      expect(await press()).toBe('Three');
      expect(await press()).toBe('One');
      expect(await press(true)).toBe('Three');
    });

    it('asks to close the selected tab with Ctrl+F4', async () => {
      const el = await make('selected-index="1"');
      const seen = listen<{ index: number }>(el, 'tabcloserequested');
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', ctrlKey: true, bubbles: true, cancelable: true }));
      expect(seen.map((d) => d.index)).toEqual([1]);
    });

    it('draws WinUI\u2019s ring inside the focused tab', async () => {
      const el = await make();
      tabs(el)[0].focus();
      await userEvent.keyboard('{End}');
      const ring = getComputedStyle(tabs(el)[2], '::after');
      expect([ring.outlineWidth, ring.outlineStyle, ring.top, ring.left]).toEqual(['2px', 'solid', '2px', '2px']);
      expect([ring.borderTopLeftRadius, ring.borderBottomLeftRadius]).toEqual(['6px', '0px']);
    });
  });

  describe('reordering', () => {
    it('lifts a tab, makes room for it, and moves its element', async () => {
      const el = await make();
      const [one] = el.items;
      const seen = listen<TabViewTabReorderDetail>(el, 'tabreorder');
      const drag = await lift(el, 0, 300);
      expect(boxes(el)[0].classList.contains('dragged')).toBe(true);
      expect(boxes(el).map((b) => b.style.translate)).toEqual(['300px', '-240px', '']);
      expect(el.items[0] === one).toBe(true);
      await drag.drop();
      expect(titles(el)).toEqual(['Two', 'One', 'Three']);
      expect(el.items.map((i) => i.header)).toEqual(['Two', 'One', 'Three']);
      expect(seen.map((d) => [d.item === one, d.from, d.to])).toEqual([[true, 0, 1]]);
      expect([el.selectedItem === one, el.selectedIndex]).toEqual([true, 1]);
      expect(boxes(el).every((b) => !b.style.translate && !b.classList.contains('dragged'))).toBe(true);
    });

    it('has one line under all tabs while one is lifted', async () => {
      const el = await make();
      const scroller = shadow(el, '.scroller');
      const pieces = () => all(el, '.tabs > .line').filter((b) => getComputedStyle(b, '::before').display !== 'none').length;
      expect([pieces(), getComputedStyle(scroller).backgroundImage]).toEqual([4, 'none']);
      const drag = await lift(el, 0, 60);
      expect(pieces()).toBe(0);
      expect(getComputedStyle(scroller).backgroundImage).toContain('linear-gradient');
      await drag.drop();
      expect([pieces(), getComputedStyle(scroller).backgroundImage]).toEqual([4, 'none']);
    });

    it('does not take a tab that is still off its place for overflow', async () => {
      const el = await make('', THREE, 760);
      const drag = await lift(el, 0, 600);
      expect(all(el, '.scroll').length).toBe(0);
      await drag.drop();
      expect(titles(el)).toEqual(['Two', 'Three', 'One']);
      expect(all(el, '.scroll').length).toBe(0);
    });

    it('stays on the strip, and goes back to the start', async () => {
      const el = await make();
      const drag = await lift(el, 2, -5000);
      expect(boxes(el)[2].style.translate).toBe('-480px');
      await drag.drop();
      expect(titles(el)).toEqual(['Three', 'One', 'Two']);
    });

    it('takes less than 8px, or a touch, for no drag', async () => {
      const el = await make();
      await lift(el, 0, 8);
      expect(all(el, '.dragged').length).toBe(0);
      pointer(window, 'pointerup', 0, 0, { button: 0 });
      const target = tabs(el)[0];
      pointer(target, 'pointerdown', 50, 20, { button: 0, pointerType: 'touch' });
      pointer(window, 'pointermove', 350, 20, { pointerType: 'touch' });
      await update(el);
      expect(all(el, '.dragged').length).toBe(0);
    });

    it('puts the tab back on Escape', async () => {
      const el = await make();
      const drag = await lift(el, 0, 300);
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await update(el);
      expect(all(el, '.dragged').length).toBe(0);
      await drag.drop();
      expect(titles(el)).toEqual(['One', 'Two', 'Three']);
    });

    it('leaves the order to the page that cancels the event', async () => {
      const el = await make();
      el.addEventListener('tabreorder', (e) => {
        e.preventDefault();
        el.append((e as CustomEvent<TabViewTabReorderDetail>).detail.item);
      });
      await (await lift(el, 0, 300)).drop();
      expect(titles(el)).toEqual(['Two', 'Three', 'One']);
    });

    it('moves the focused tab with Alt+Shift and an arrow, and keeps it focused', async () => {
      const el = await make();
      tabs(el)[0].focus();
      await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
      await update(el);
      expect([titles(el), focused(el)]).toEqual([['Two', 'One', 'Three'], 'One']);
      el.canReorderTabs = false;
      await update(el);
      await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
      await update(el);
      expect(titles(el)).toEqual(['Two', 'One', 'Three']);
      await lift(el, 0, 300);
      expect(all(el, '.dragged').length).toBe(0);
      pointer(window, 'pointerup', 0, 0, { button: 0 });
    });

    it('follows the pointer from right to left', async () => {
      const el = await make('dir="rtl"');
      await (await lift(el, 0, -300)).drop();
      expect(titles(el)).toEqual(['Two', 'One', 'Three']);
    });
  });

  describe('scrolling', () => {
    const MANY = Array.from({ length: 12 }, (_, i) => tab(`Tab ${i}`)).join('');
    const scroller = (el: WinTabView) => shadow(el, '.scroller');

    it('has scroll buttons when the tabs do not fit, off at the ends', async () => {
      const el = await make('', MANY);
      const buttons = () => all(el, '.scroll') as HTMLButtonElement[];
      expect(buttons().map((b) => b.disabled)).toEqual([true, false]);
      expect(rel(el, scroller(el)).x).toBe(45);
      expect(rel(el, buttons()[0]).x).toBe(10);
      expect(rel(el, scroller(el)).w).toBe(800 - 2 - 43 - 43 - 35);
      scroller(el).scrollLeft = 9999;
      await wait(80);
      await update(el);
      expect(buttons().map((b) => b.disabled)).toEqual([false, true]);
      el.style.width = '1300px';
      await update(el);
      expect(buttons().length).toBe(0);
    });

    it('scrolls by 50 for a press, and on while held', async () => {
      const el = await make('', MANY);
      const forward = all(el, '.scroll')[1];
      forward.dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true }));
      await vi.waitFor(() => expect(scroller(el).scrollLeft).toBe(50));
      pointer(forward, 'pointerdown', ...center(forward), { button: 0 });
      await wait(320);
      pointer(window, 'pointerup', 0, 0, { button: 0 });
      await vi.waitFor(() => expect(scroller(el).scrollLeft).toBeGreaterThanOrEqual(150));
    });

    it('brings the selected and the focused tab into view', async () => {
      const el = await make('', MANY);
      el.selectedIndex = 11;
      const inView = (i: number) => {
        const s = scroller(el).getBoundingClientRect();
        const b = boxes(el)[i].getBoundingClientRect();
        return b.left >= s.left - 0.5 && b.right <= s.right + 0.5;
      };
      await vi.waitFor(() => expect(inView(11)).toBe(true), 3000);
      // All the way, so that the button for more goes off.
      await vi.waitFor(() => expect((all(el, '.scroll')[1] as HTMLButtonElement).disabled).toBe(true), 3000);
      tabs(el)[11].focus({ preventScroll: true });
      await userEvent.keyboard('{Home}');
      await vi.waitFor(() => expect(scroller(el).scrollLeft).toBe(0), 3000);
      expect(inView(0)).toBe(true);
    });

    it('starts with the selected tab in view', async () => {
      const el = await make('selected-index="11"', MANY);
      const s = scroller(el);
      expect(s.scrollLeft).toBeGreaterThan(0);
      expect(boxes(el)[11].getBoundingClientRect().right).toBeLessThanOrEqual(s.getBoundingClientRect().right + 0.5);
      expect((await make('selected-index="2"', MANY)).shadowRoot!.querySelector('.scroller')!.scrollLeft).toBe(0);
    });

    it('scrolls a dropped tab no further than into view', async () => {
      const el = await make('', MANY);
      tabs(el)[0].focus();
      const drag = await lift(el, 0, 300);
      await drag.drop();
      await wait(300);
      expect(titles(el).indexOf('Tab 0')).toBe(3);
      expect(scroller(el).scrollLeft).toBe(0);
    });

    it('scrolls sideways with the wheel, and lets the page have it at the end', async () => {
      const el = await make('', MANY);
      const turn = (deltaY: number) => {
        const e = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
        boxes(el)[0].dispatchEvent(e);
        return e.defaultPrevented;
      };
      expect(turn(100)).toBe(true);
      expect(scroller(el).scrollLeft).toBe(100);
      expect(turn(-100)).toBe(true);
      expect(turn(-100)).toBe(false);
    });
  });

  describe('accessibility', () => {
    it('is a list of tabs that own their panels', async () => {
      const el = await make('label="Documents"', tab('One') + tab('Two', 'disabled'));
      const list = shadow(el, '[role="tablist"]');
      expect(list.getAttribute('aria-label')).toBe('Documents');
      expect(list.getAttribute('aria-owns')).toBe(tabs(el).map((t) => t.id).join(' '));
      expect(tabs(el).map((t) => [t.getAttribute('aria-selected'), t.getAttribute('aria-disabled')])).toEqual([
        ['true', null],
        ['false', 'true'],
      ]);
      expect(closes(el).map((c) => c.getAttribute('aria-label'))).toEqual(['Close Tab One', 'Close Tab Two']);
      expect(part(el, 'add-button').getAttribute('aria-label')).toBe('Add New Tab');
      const [one] = el.items;
      expect([internals(one).role, internals(one).ariaLabel]).toEqual(['tabpanel', 'One']);
      if (isChromium) {
        const ax = await axNode(one);
        expect([ax.role, ax.name]).toEqual(['tabpanel', 'One']);
      }
    });

    it('has the title, a text of its own, or no tooltip', async () => {
      const el = await make('', tab('One') + tab('Two', 'tooltip="C:/two.txt"') + tab('Three', 'tooltip=""'));
      const tips = tabs(el).map((t) => el.shadowRoot!.querySelector(`win-tooltip[for="${t.id}"]`)?.textContent ?? null);
      expect(tips).toEqual(['One', 'C:/two.txt', null]);
      const close = (i: number) => el.shadowRoot!.querySelector(`win-tooltip[for="${closes(el)[i].id}"]`)!.textContent;
      expect([close(0), close(1)]).toEqual(['Close tab (Ctrl+F4)', 'Close tab']);
    });

    it('follows changes to its tabs', async () => {
      const el = await make();
      el.items[1].header = 'Renamed';
      el.items[2].closable = false;
      await update(el);
      expect(titles(el)).toEqual(['One', 'Renamed', 'Three']);
      expect(closes(el).length).toBe(2);
      expect(el.items[2].hasAttribute('no-close')).toBe(true);
    });

    it('can be focused, and stays put when its element moves', async () => {
      const el = await make('selected-index="1"');
      el.focus();
      expect(focused(el)).toBe('Two');
      el.parentElement!.append(el);
      await update(el);
      expect([el.selectedIndex, titles(el)]).toEqual([1, ['One', 'Two', 'Three']]);
    });
  });
});
