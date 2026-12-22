import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { BreadcrumbBarItemClickDetail, WinBreadcrumbBar, WinBreadcrumbBarItem, WinMenuFlyout } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, outerRect, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

// The pointer stays where the last test left it.
beforeEach(async () => {
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } }).catch(() => {});
});
afterEach(() => {
  cleanup();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
});

const item = (text: string, attrs = '') => `<win-breadcrumb-bar-item ${attrs}>${text}</win-breadcrumb-bar-item>`;
const THREE = ['Home', 'Documents', 'Design'].map((t) => item(t)).join('');
/** Items of 60, 80, 100, 120, 140 and 160 wide, whatever the fonts of this machine. */
const sized = (count = 6) =>
  Array.from({ length: count }, (_, i) =>
    item(`<span style="display: inline-block; width: ${60 + 20 * i - (i === count - 1 ? 2 : 18)}px">i${i}</span>`),
  ).join('');

async function make(body = THREE, width = 600, attrs = '', theme?: 'light' | 'dark'): Promise<WinBreadcrumbBar> {
  const el = await fixture<WinBreadcrumbBar>(`<win-breadcrumb-bar aria-label="Path" ${attrs}>${body}</win-breadcrumb-bar>`, theme);
  el.style.width = `${width}px`;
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
const more = (el: WinBreadcrumbBar) => shadow(el, '.more .button') as HTMLButtonElement;
const moreShown = (el: WinBreadcrumbBar) => getComputedStyle(more(el)).visibility === 'visible';
const menu = (el: WinBreadcrumbBar) => shadow(el, 'win-menu-flyout') as WinMenuFlyout;
const rows = (el: WinBreadcrumbBar) => [...menu(el).querySelectorAll<HTMLElement>('win-menu-flyout-item')];
/** The numbers of the items in view. */
const shown = (el: WinBreadcrumbBar) => el.items.flatMap((i, n) => (i.offsetWidth ? [n] : []));
/** What has focus: an item's number, `more`, or null. */
const focused = (el: WinBreadcrumbBar) => {
  if (el.shadowRoot!.activeElement === more(el)) return 'more';
  const n = el.items.indexOf(document.activeElement as WinBreadcrumbBarItem);
  return n < 0 ? null : n;
};
const stops = (el: WinBreadcrumbBar) => [
  ...(more(el).tabIndex === 0 && moreShown(el) ? ['more'] : []),
  ...el.items.flatMap((i, n) => (i.getAttribute('tabindex') === '0' ? [n] : [])),
];
const log = (el: WinBreadcrumbBar) => {
  const seen: number[] = [];
  el.addEventListener('itemclick', (e) => {
    const { item, index } = (e as CustomEvent<BreadcrumbBarItemClickDetail>).detail;
    expect(el.items[index]).toBe(item);
    seen.push(index);
  });
  return seen;
};
const color = (where: Element, token: string) => rgba(tokenValue(where, token));
const textColor = (i: Element) => rgba(getComputedStyle(part(i, 'button')).color);
async function press(el: WinBreadcrumbBar, keys: string): Promise<void> {
  await userEvent.keyboard(keys);
  await update(el);
}
async function openMenu(el: WinBreadcrumbBar): Promise<void> {
  more(el).click();
  await vi.waitFor(() => expect(menu(el).open).toBe(true));
  await update(el);
}

describe('win-breadcrumb-bar', () => {
  describe('layout', () => {
    it('has a line of 20 with a padding of 3 and 1, then a chevron of 16, and the next item right after it', async () => {
      const el = await make();
      const [one, two, last] = el.items;
      const [, , width, height] = rel(el, part(one, 'button'));
      expect(rel(el, el)[3]).toBe(26);
      expect(height).toBe(26);
      expect(rel(part(one, 'button'), part(one, 'label')).slice(0, 2)).toEqual([1, 3]);
      expect(width).toBeCloseTo(part(one, 'label').getBoundingClientRect().width + 2, 2);
      expect(rel(one, part(one, 'chevron'))).toEqual([width, 7, 16, 12]);
      expect(rel(el, two)[0]).toBeCloseTo(width + 16, 1);
      expect(getComputedStyle(part(last, 'chevron')).display).toBe('none');
    });

    it('rounds the width of a text up to whole device pixels', async () => {
      const el = await make();
      for (const i of el.items) {
        const width = part(i, 'label').getBoundingClientRect().width * devicePixelRatio;
        expect(width).toBeCloseTo(Math.round(width), 1);
      }
    });

    it('grows with the font, but not the chevron', async () => {
      const el = await make();
      el.style.fontSize = '28px';
      await update(el);
      const [one] = el.items;
      expect(rel(el, el)[3]).toBeGreaterThan(40);
      expect(rel(el, el)[3]).toBeLessThan(46);
      expect(rel(one, part(one, 'chevron'))[3]).toBe(12);
    });

    it('shows everything when it fits exactly', async () => {
      const el = await make(sized(), 660);
      expect(shown(el)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(moreShown(el)).toBe(false);
    });

    // The "..." is 38 wide: 22 and a chevron of 16.
    it.each([
      [659, [1, 2, 3, 4, 5]],
      [638, [1, 2, 3, 4, 5]],
      [637, [2, 3, 4, 5]],
      [558, [2, 3, 4, 5]],
      [557, [3, 4, 5]],
      [458, [3, 4, 5]],
      [457, [4, 5]],
      [338, [4, 5]],
      [337, [5]],
      [100, [5]],
    ])('at %i wide it keeps the last items that fit', async (width, expected) => {
      const el = await make(sized(), width);
      expect(shown(el)).toEqual(expected);
      expect(moreShown(el)).toBe(true);
      expect(rel(el, part(el, 'more'))).toEqual([0, 0, 38, 26]);
      expect(rel(el, el.items[expected[0]])[0]).toBe(38);
    });

    it('follows its width, both ways', async () => {
      const el = await make(sized(), 660);
      el.style.width = '400px';
      await update(el);
      expect(shown(el)).toEqual([4, 5]);
      el.style.width = '660px';
      await update(el);
      expect(shown(el)).toEqual([0, 1, 2, 3, 4, 5]);
    });

    it('follows its items', async () => {
      const el = await make(sized(), 400);
      el.items[5].remove();
      await update(el);
      expect(el.items[4].matches(':state(last)')).toBe(true);
      expect(getComputedStyle(part(el.items[4], 'chevron')).display).toBe('none');
      expect(shown(el)).toEqual([2, 3, 4]);
      el.items[4].hidden = true;
      el.items[3].textContent = 'Shorter';
      await update(el);
      el.items[4].remove();
      await update(el);
      expect(shown(el)).toEqual([0, 1, 2, 3]);
    });

    it('follows the text of an item', async () => {
      const el = await make(item('Home') + item('Documents') + item('Design'), 260);
      expect(shown(el)).toEqual([0, 1, 2]);
      el.items[1].textContent = 'Documents of the whole year';
      await update(el);
      expect(shown(el)).toEqual([2]);
      el.items[1].textContent = 'Docs';
      await update(el);
      expect(shown(el)).toEqual([0, 1, 2]);
    });

    it('cuts off the last item when not even that fits', async () => {
      const el = await make(item('Home') + item('A name that is far too long for this'), 120);
      expect(shown(el)).toEqual([1]);
      expect(rel(el, el.items[1])).toEqual([38, 0, 82, 26]);
      expect(getComputedStyle(part(el.items[1], 'label')).overflowX).toMatch(/clip|hidden/);
    });

    it('takes the width of its content when it is sized by it', async () => {
      const el = await make(sized(), 660);
      const row = document.createElement('div');
      row.style.cssText = 'display: flex; width: 400px';
      el.before(row);
      row.append(el);
      el.style.width = '';
      el.style.margin = '0';
      await update(el);
      expect(el.getBoundingClientRect().width).toBe(400);
      expect(shown(el)).toEqual([4, 5]);
      row.style.width = '900px';
      await update(el);
      expect(el.getBoundingClientRect().width).toBe(660);
      expect(shown(el)).toEqual([0, 1, 2, 3, 4, 5]);
    });

    it('mirrors in a right-to-left page', async () => {
      const el = await make(sized(), 400, 'dir="rtl"');
      const box = el.getBoundingClientRect();
      expect(box.right - part(el, 'more').getBoundingClientRect().right).toBeCloseTo(0, 1);
      expect(box.right - el.items[4].getBoundingClientRect().right).toBeCloseTo(38, 1);
      expect(getComputedStyle(shadow(el, '.more .chevron'), '::before').content).toBe('"\uE973"');
    });

    it('is a plain line with one item, and survives none', async () => {
      const el = await make(item('Home'), 20);
      expect(shown(el)).toEqual([0]);
      expect(moreShown(el)).toBe(false);
      el.items[0].remove();
      await update(el);
      expect(el.items).toEqual([]);
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const) {
      it(`has WinUI's text colors in ${theme}`, async () => {
        const el = await make(THREE, 600, '', theme);
        const [one, , last] = el.items;
        expect(textColor(one)).toEqual(color(el, '--win-text-fill-color-primary'));
        await userEvent.hover(part(one, 'button'));
        expect(textColor(one)).toEqual(color(el, '--win-text-fill-color-secondary'));
        expect(rgba(getComputedStyle(part(one, 'chevron')).color)).toEqual(color(el, '--win-text-fill-color-primary'));
        await userEvent.hover(part(last, 'button'));
        expect(textColor(last)).toEqual(color(el, '--win-text-fill-color-primary'));
      });
    }

    it('shows a held key as pressed', async () => {
      const el = await make();
      el.items[0].focus();
      await press(el, '{Enter>}');
      expect(textColor(el.items[0])).toEqual(color(el, '--win-text-fill-color-tertiary'));
      await press(el, '{/Enter}');
      expect(textColor(el.items[0])).toEqual(color(el, '--win-text-fill-color-primary'));
    });

    it('fades everything but the last item when disabled', async () => {
      const el = await make(THREE, 600, 'disabled');
      const faded = color(el, '--win-text-fill-color-disabled');
      expect(el.items.map((i) => textColor(i))).toEqual([faded, faded, color(el, '--win-text-fill-color-primary')]);
      el.disabled = false;
      await update(el);
      expect(textColor(el.items[0])).toEqual(color(el, '--win-text-fill-color-primary'));
    });
  });

  describe('choosing', () => {
    it('says which item was clicked', async () => {
      const el = await make();
      const seen = log(el);
      await userEvent.click(part(el.items[1], 'button'));
      el.items[0].focus();
      await press(el, '{Enter}');
      await press(el, ' ');
      expect(seen).toEqual([1, 0, 0]);
    });

    it('does nothing for the last item with the pointer, but does with the keyboard, as in WinUI', async () => {
      const el = await make(item('Home') + item('Here', 'href="#win-bc-last"'));
      const seen = log(el);
      await userEvent.click(part(el.items[1], 'button'));
      await wait(50);
      expect(seen).toEqual([]);
      expect(location.hash).toBe('');
      el.items[1].focus();
      await press(el, '{Enter}');
      expect(seen).toEqual([1]);
      await vi.waitFor(() => expect(location.hash).toBe('#win-bc-last'));
    });

    it('follows a link, unless itemclick is canceled', async () => {
      const el = await make(item('Home', 'href="#win-bc-1"') + item('Here'));
      await userEvent.click(part(el.items[0], 'button'));
      await vi.waitFor(() => expect(location.hash).toBe('#win-bc-1'));
      history.replaceState(null, '', location.pathname + location.search);
      el.addEventListener('itemclick', (e) => e.preventDefault());
      await userEvent.click(part(el.items[0], 'button'));
      await wait(50);
      expect(location.hash).toBe('');
    });

    it('is quiet when disabled', async () => {
      const el = await make(THREE, 600, 'disabled');
      const seen = log(el);
      el.items[0].click();
      await userEvent.click(part(el.items[0], 'button'), { force: true });
      expect(seen).toEqual([]);
      expect(stops(el)).toEqual([]);
    });

    it('can disable one item', async () => {
      const el = await make(item('Home', 'disabled') + item('Documents') + item('Design'));
      const seen = log(el);
      el.items[0].click();
      el.items[1].click();
      expect(seen).toEqual([1]);
      expect(stops(el)).toEqual([1]);
    });

    it('moves the tab stop on when its item is disabled later', async () => {
      const el = await make();
      expect(stops(el)).toEqual([0]);
      el.items[0].disabled = true;
      await update(el);
      expect(stops(el)).toEqual([1]);
    });

    it('can be cut to the chosen step', async () => {
      const el = await make();
      el.addEventListener('itemclick', (e) => {
        for (const i of el.items.slice((e as CustomEvent<BreadcrumbBarItemClickDetail>).detail.index + 1)) i.remove();
      });
      el.items[1].focus();
      await press(el, '{Enter}');
      expect(el.items.length).toBe(2);
      expect(focused(el)).toBe(1);
      expect(internals(el.items[1]).ariaCurrent).toBe('page');
    });
  });

  describe('the menu', () => {
    it('lists the hidden items, the nearest first, centered 4 below the button', async () => {
      const el = await make(sized(), 400);
      el.style.marginInlineStart = '150px';
      await update(el);
      await openMenu(el);
      expect(rows(el).map((r) => r.textContent!.trim())).toEqual(['i3', 'i2', 'i1', 'i0']);
      expect(more(el).getAttribute('aria-expanded')).toBe('true');
      const anchor = part(el, 'more').getBoundingClientRect();
      const popup = outerRect(shadow(menu(el), '.popup'));
      await vi.waitFor(() =>
        expect(Math.round(outerRect(shadow(menu(el), '.popup')).top - anchor.bottom)).toBe(4),
      );
      expect(popup.left + popup.width / 2).toBeCloseTo(anchor.left + anchor.width / 2, 0);
      expect([popup.width, popup.height]).toEqual([96, 4 + 4 * 41]);
      expect(rel(shadow(menu(el), '.popup'), part(rows(el)[0], 'base'))).toEqual([4, 4, 86, 35]); // from inside the border
    });

    it('chooses the hidden item, closes, and gives focus back', async () => {
      const el = await make(sized(), 400);
      const seen = log(el);
      const wrong = vi.fn();
      el.addEventListener('close', wrong);
      await openMenu(el);
      await userEvent.click(rows(el)[1]);
      await vi.waitFor(() => expect(seen).toEqual([2]));
      expect(menu(el).open).toBe(false);
      expect(more(el).getAttribute('aria-expanded')).toBe('false');
      expect(wrong).not.toHaveBeenCalled();
    });

    it('works with the keyboard', async () => {
      const el = await make(sized(), 400);
      const seen = log(el);
      more(el).focus();
      await press(el, '{Enter}');
      await vi.waitFor(() => expect(menu(el).open).toBe(true));
      await update(el);
      await press(el, '{ArrowDown}');
      await press(el, '{Enter}');
      await vi.waitFor(() => expect(seen).toEqual([2]));
      expect(focused(el)).toBe('more');
      await press(el, '{Enter}');
      await vi.waitFor(() => expect(menu(el).open).toBe(true));
      await press(el, '{Escape}');
      expect(menu(el).open).toBe(false);
      expect(focused(el)).toBe('more');
    });

    it('follows the link of a hidden item', async () => {
      const el = await make(item('Home', 'href="#win-bc-menu"') + item('A folder') + item('Here'), 90);
      await openMenu(el);
      await userEvent.click(rows(el)[1]);
      await vi.waitFor(() => expect(location.hash).toBe('#win-bc-menu'));
    });

    it('closes when there is room again, and when the items change', async () => {
      const el = await make(sized(), 400);
      await openMenu(el);
      el.style.width = '660px';
      await update(el);
      expect(menu(el).open).toBe(false);
      el.style.width = '400px';
      await update(el);
      await openMenu(el);
      el.items[0].remove();
      await update(el);
      expect(menu(el).open).toBe(false);
    });

    it('a second click on the button closes it', async () => {
      const el = await make(sized(), 400);
      await userEvent.click(more(el));
      await vi.waitFor(() => expect(menu(el).open).toBe(true));
      await userEvent.click(more(el));
      await wait(50);
      expect(menu(el).open).toBe(false);
    });

    it('names an item by its aria-label, and shows a disabled one so', async () => {
      const el = await make(item('<b>x</b>', 'aria-label="Root"') + item('A  folder\n name', 'disabled') + item('Here'), 60);
      await openMenu(el);
      expect(rows(el).map((r) => r.textContent!.trim())).toEqual(['A folder name', 'Root']);
      expect(rows(el).map((r) => r.hasAttribute('disabled'))).toEqual([true, false]);
    });
  });

  describe('keyboard', () => {
    it('is one stop for Tab, on the first in view, and the arrows go on from there', async () => {
      const el = await make(sized(), 460);
      expect(stops(el)).toEqual(['more']);
      el.focus();
      expect(focused(el)).toBe('more');
      await press(el, '{ArrowLeft}');
      expect(focused(el)).toBe('more');
      await press(el, '{ArrowRight}');
      expect(focused(el)).toBe(3);
      expect(stops(el)).toEqual([3]);
      await press(el, '{ArrowRight}{ArrowRight}{ArrowRight}');
      expect(focused(el)).toBe(5);
      await press(el, '{Home}');
      expect(focused(el)).toBe(5);
      (document.activeElement as HTMLElement).blur();
      await update(el);
      expect(stops(el)).toEqual(['more']);
    });

    it('turns the arrows around in a right-to-left page, and passes over a disabled item', async () => {
      const el = await make(item('Home') + item('Documents', 'disabled') + item('Design'), 600, 'dir="rtl"');
      el.focus();
      await press(el, '{ArrowRight}');
      expect(focused(el)).toBe(0);
      await press(el, '{ArrowLeft}');
      expect(focused(el)).toBe(2);
    });

    it('moves focus to the button when the focused item goes into the menu, and back', async () => {
      const el = await make(sized(), 660);
      el.items[0].focus();
      el.style.width = '400px';
      await vi.waitFor(() => expect(focused(el)).toBe('more'));
      el.style.width = '660px';
      await vi.waitFor(() => expect(focused(el)).toBe(0));
    });

    it('moves focus to the last item when the focused one is taken out', async () => {
      const el = await make();
      el.items[2].focus();
      el.items[2].remove();
      await update(el);
      expect(focused(el)).toBe(1);
    });

    it('does not take focus that has gone elsewhere', async () => {
      const el = await make(sized(), 660);
      const button = document.createElement('button');
      el.after(button);
      el.items[0].focus();
      button.focus();
      el.items[0].remove();
      await update(el);
      expect(document.activeElement).toBe(button);
      el.items[0].focus();
      (document.activeElement as HTMLElement).blur();
      await update(el);
      el.style.width = '400px';
      await update(el);
      expect(document.activeElement).toBe(document.body);
    });

    it('draws the ring around the item, and within the bar when there is a menu', async () => {
      const el = await make(sized(), 660);
      const ring = (i: Element) => rel(i, shadow(i, '.focus-ring'));
      expect(ring(el.items[0]).slice(0, 2)).toEqual([0, 0]);
      expect(ring(el.items[0])[3]).toBe(26);
      el.style.width = '400px';
      await update(el);
      expect(rel(more(el), shadow(el, '.more .focus-ring'))).toEqual([3, 3, 19, 20]);
      expect(ring(el.items[4])).toEqual([0, 3, 124, 20]);
      await userEvent.keyboard('{Shift}');
      el.focus();
      expect(getComputedStyle(shadow(el, '.more .focus-ring')).outlineStyle).toBe('solid');
      expect(getComputedStyle(shadow(el.items[4], '.focus-ring')).outlineStyle).toBe('none');
      await press(el, '{ArrowRight}');
      expect(getComputedStyle(shadow(el, '.more .focus-ring')).outlineStyle).toBe('none');
      expect(getComputedStyle(shadow(el.items[4], '.focus-ring')).outlineStyle).toBe('solid');
    });
  });

  describe('accessibility', () => {
    it('is a navigation landmark of links and buttons, with the current page marked', async () => {
      const el = await make(item('Home', 'href="#x"') + item('Documents') + item('Design'));
      expect(internals(el).role).toBe('navigation');
      expect(el.items.map((i) => internals(i).role)).toEqual(['link', 'button', 'button']);
      expect(el.items.map((i) => internals(i).ariaCurrent)).toEqual([null, null, 'page']);
      if (isChromium) {
        const ax = await axNode(el);
        expect([ax.role, ax.name]).toEqual(['navigation', 'Path']);
        expect((await axNode(el.items[0])).name).toBe('Home');
      }
    });

    it('names the "..." button, in the language of the page', async () => {
      const el = await make(sized(), 400);
      expect(more(el).getAttribute('aria-label')).toBe('More');
      expect(more(el).getAttribute('aria-haspopup')).toBe('menu');
      el.setAttribute('more-label', 'Mehr');
      await update(el);
      expect(more(el).getAttribute('aria-label')).toBe('Mehr');
    });
  });
});
