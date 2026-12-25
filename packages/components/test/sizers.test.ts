import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinContentSizer, WinGridSplitter, WinPropertySizer } from '../src/index.js';
import type { SizerBase } from '../src/sizers/sizer-base.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, tokenValue, transitioned } from './helpers.js';

// The pointer stays where the last test left it.
beforeEach(async () => {
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } }).catch(() => {});
});
afterEach(cleanup);

async function update(el: Element): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await settle(el.parentElement ?? document);
    await nextFrame();
  }
}

/** A grid of 612 with a pane, a splitter and a pane. */
async function grid(columns = '200px auto 1fr', attrs = '', panes = 2, style = ''): Promise<WinGridSplitter> {
  const pane = '<div class="pane"></div>';
  const holder = await fixture<HTMLElement>(
    `<div style="display: grid; width: 612px; height: 100px; grid-template-columns: ${columns}; ${style}">${pane}<win-grid-splitter ${attrs}></win-grid-splitter>${pane.repeat(panes - 1)}</div>`,
  );
  const el = holder.querySelector('win-grid-splitter')!;
  await update(el);
  return el;
}
const widths = (el: Element) => [...el.parentElement!.querySelectorAll('.pane')].map((p) => Math.round(p.getBoundingClientRect().width * 10) / 10);
const heights = (el: Element) => [...el.parentElement!.querySelectorAll('.pane')].map((p) => Math.round(p.getBoundingClientRect().height * 10) / 10);

/** A pointer that is pressed on the control, moved in steps and let go. */
function drag(el: Element, ...steps: Array<[x: number, y: number]>): void {
  const r = el.getBoundingClientRect();
  const at = (type: string, x: number, y: number, buttons = 1) =>
    el.dispatchEvent(new PointerEvent(type, { pointerId: 1, bubbles: true, button: type === 'pointermove' ? -1 : 0, buttons, clientX: r.x + x, clientY: r.y + y }));
  at('pointerdown', 0, 0);
  for (const [x, y] of steps) at('pointermove', x, y);
  at('pointerup', ...(steps.at(-1) ?? [0, 0]), 0);
}
function log(el: Element): string[] {
  const events: string[] = [];
  for (const type of ['input', 'change']) el.addEventListener(type, () => events.push(type));
  return events;
}
async function press(el: HTMLElement, ...keys: string[]): Promise<void> {
  el.focus();
  for (const key of keys) await userEvent.keyboard(`{${key}}`);
  await update(el);
}
const aria = (el: SizerBase) => {
  const i = internals(el);
  return [i.ariaValueNow, i.ariaValueMin, i.ariaValueMax];
};

describe('sizers', () => {
  describe('look', () => {
    it('is 12 thick with a grip of 4 by 24', async () => {
      const el = await grid();
      const thumb = part(el, 'thumb');
      expect([el.offsetWidth, el.offsetHeight, thumb.offsetWidth, thumb.offsetHeight]).toEqual([12, 100, 4, 24]);
      expect(getComputedStyle(el).cursor).toBe('ew-resize');
      el.thumbVisible = false;
      await update(el);
      expect(el.offsetWidth).toBe(8);
    });

    it('lies down between rows', async () => {
      const el = await grid('none', '', 2, 'grid-template-rows: 40px auto 1fr; height: 200px');
      const thumb = part(el, 'thumb');
      expect([el.offsetWidth, el.offsetHeight, thumb.offsetWidth, thumb.offsetHeight]).toEqual([612, 12, 24, 4]);
      expect(getComputedStyle(el).cursor).toBe('ns-resize');
      expect(internals(el).ariaOrientation).toBe('horizontal');
    });

    it("has WinUI's fills", async () => {
      const el = await grid();
      const bg = () => rgba(getComputedStyle(el).backgroundColor);
      expect(bg()[3]).toBe(0);
      await userEvent.hover(el);
      await transitioned();
      expect(bg()).toEqual(rgba(tokenValue(el, '--win-control-alt-fill-color-tertiary')));
      const r = el.getBoundingClientRect();
      const send = (type: string, x: number) => el.dispatchEvent(new PointerEvent(type, { pointerId: 1, bubbles: true, button: 0, clientX: r.x + x, clientY: r.y + 9 }));
      send('pointerdown', 0);
      expect(el.matches(':state(dragging)')).toBe(false);
      send('pointermove', 9);
      expect(el.matches(':state(dragging)')).toBe(true);
      await transitioned();
      expect(bg()).toEqual(rgba(tokenValue(el, '--win-control-alt-fill-color-quarternary')));
      send('pointerup', 9);
      expect(el.matches(':state(dragging)')).toBe(false);
      el.disabled = true;
      await update(el);
      expect(getComputedStyle(part(el, 'thumb')).opacity).toBe('0.45');
      expect(el.tabIndex).toBe(-1);
    });

    it('takes a color by its WinUI name', async () => {
      const el = await grid();
      el.style.setProperty('--win-sizer-base-background', 'rgb(1, 2, 3)');
      el.style.setProperty('--win-sizer-base-foreground', 'rgb(4, 5, 6)');
      await transitioned();
      expect([getComputedStyle(el).backgroundColor, getComputedStyle(part(el, 'thumb')).backgroundColor]).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
    });
  });

  describe('win-grid-splitter', () => {
    it('gives a fixed column another size, and leaves the rest to the one that shares', async () => {
      const el = await grid();
      const events = log(el);
      drag(el, [10, 0], [50, 0]);
      expect(widths(el)).toEqual([250, 350]);
      expect(el.parentElement!.style.gridTemplateColumns).toBe('250px auto 1fr');
      expect(events).toEqual(['input', 'input', 'change']);
    });

    it('resizes the second one when only that is fixed', async () => {
      const el = await grid('1fr auto 200px');
      drag(el, [50, 0]);
      expect(widths(el)).toEqual([450, 150]);
      expect(el.parentElement!.style.gridTemplateColumns).toBe('1fr auto 150px');
    });

    it('resizes both when both are fixed, and another one shares what is left', async () => {
      const el = await grid('100px auto 200px 1fr', '', 3);
      drag(el, [50, 0]);
      expect(widths(el)).toEqual([150, 150, 300]);
    });

    it('keeps columns that share what is left sharing it', async () => {
      const el = await grid('1fr auto 1fr 2fr', '', 3);
      expect(widths(el)).toEqual([150, 150, 300]);
      drag(el, [50, 0]);
      expect(widths(el)).toEqual([200, 100, 300]);
      el.parentElement!.style.width = '1212px';
      expect(widths(el)).toEqual([400, 200, 600]);
    });

    it('stays within a minmax(), also the next time', async () => {
      const el = await grid('minmax(120px, 300px) auto minmax(200px, 1fr)');
      expect(widths(el)).toEqual([300, 300]);
      drag(el, [-500, 0]);
      expect(widths(el)).toEqual([120, 480]);
      drag(el, [500, 0]);
      expect(widths(el)).toEqual([300, 300]);
      const both = await grid('minmax(20%, 1fr) auto minmax(100px, 1fr)');
      drag(both, [-900, 0]);
      expect(widths(both)).toEqual([122.4, 477.6]);
      drag(both, [900, 0]);
      expect(widths(both)).toEqual([500, 100]);
    });

    it('does not make a column smaller than itself', async () => {
      const el = await grid();
      drag(el, [-900, 0]);
      expect(widths(el)).toEqual([12, 588]);
      drag(el, [900, 0]);
      expect(widths(el)).toEqual([588, 12]);
    });

    it('keeps the names of lines, a repeat() and gaps', async () => {
      const el = await grid('[a] 100px [b c] auto repeat(2, [d] 1fr [e])', '', 3, 'gap: 4px');
      const before = widths(el);
      drag(el, [30, 0]);
      expect(widths(el)[0]).toBe(130);
      expect(before[0]).toBe(100);
      expect(el.parentElement!.style.gridTemplateColumns.replace(/\s+/g, ' ')).toBe('[a] 130px [b c] auto [d] 1fr [e d] 1fr [e]');
    });

    it('leaves the grid as it was while it looks', async () => {
      const el = await grid();
      const holder = el.parentElement!;
      const style = () => holder.getAttribute('style')!.split(';').map((s) => s.trim()).filter(Boolean).sort();
      const before = style();
      drag(el);
      expect(style()).toEqual(before);
      expect(getComputedStyle(holder).display).toBe('grid');
    });

    it('works with columns from a style sheet, and in a slot', async () => {
      const holder = await fixture<HTMLElement>('<div style="width: 612px"></div>');
      const root = holder.attachShadow({ mode: 'open' });
      root.innerHTML = '<style>section { display: grid; grid-template-columns: 200px auto minmax(0, 1fr); height: 80px }</style><section><slot></slot></section>';
      holder.innerHTML = '<div class="pane"></div><win-grid-splitter></win-grid-splitter><div class="pane"></div>';
      const el = holder.querySelector('win-grid-splitter')!;
      await update(el);
      drag(el, [40, 0]);
      expect(widths(el)).toEqual([240, 360]);
    });

    it('resizes rows', async () => {
      const el = await grid('none', '', 2, 'grid-template-rows: 40px auto 1fr; height: 200px');
      drag(el, [0, 30]);
      expect(heights(el)).toEqual([70, 118]);
      await press(el, 'ArrowDown');
      expect(heights(el)).toEqual([78, 110]);
    });

    it('can be in one of the two columns', async () => {
      const at = async (style: string, attrs = '') => {
        const el = await grid('200px 1fr', `style="grid-area: 1 / 2; ${style}" ${attrs}`, 2);
        el.nextElementSibling!.setAttribute('style', 'grid-area: 1 / 2');
        drag(el, [50, 0]);
        return widths(el);
      };
      expect(await at('justify-self: start')).toEqual([250, 362]);
      expect(await at('width: 12px', 'resize-behavior="previous-and-current" resize-direction="columns"')).toEqual([250, 362]);
      const end = await grid('200px 1fr', 'style="grid-area: 1 / 1; justify-self: end"', 2);
      end.previousElementSibling!.setAttribute('style', 'grid-area: 1 / 1');
      end.nextElementSibling!.setAttribute('style', 'grid-area: 1 / 2');
      drag(end, [50, 0]);
      expect(widths(end)).toEqual([250, 362]);
    });

    it('does nothing without a grid or a column on each side', async () => {
      const el = await grid('200px auto', '', 1);
      const events = log(el);
      drag(el, [50, 0]);
      el.parentElement!.style.display = 'block';
      drag(el, [50, 0]);
      expect(events).toEqual([]);
    });

    it('tells how much the first one takes', async () => {
      const el = await grid('1fr auto 3fr');
      expect(internals(el).role).toBe('separator');
      expect(aria(el)).toEqual(['25', '0', '100']);
      drag(el, [150, 0]);
      expect(aria(el)).toEqual(['50', '0', '100']);
    });
  });

  describe('input', () => {
    it('moves with the arrow keys along its axis', async () => {
      const el = await grid();
      const events = log(el);
      await press(el, 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowDown');
      expect(widths(el)[0]).toBe(208);
      expect(events).toEqual(['input', 'change', 'input', 'change', 'input', 'change']);
      el.keyboardIncrement = 50;
      await press(el, 'ArrowRight');
      expect(widths(el)[0]).toBe(258);
    });

    it('follows the pointer and the keys from right to left', async () => {
      const el = await grid('200px auto 1fr', '', 2, 'direction: rtl');
      drag(el, [-50, 0]);
      expect(widths(el)[0]).toBe(250);
      await press(el, 'ArrowLeft');
      expect(widths(el)[0]).toBe(258);
      const own = await grid('200px auto 1fr', 'style="grid-column: auto"', 2, 'direction: rtl; padding: 0 30px 0 5px');
      drag(own, [-10, 0]);
      expect(widths(own)[0]).toBe(210);
    });

    it('snaps to the steps of a drag', async () => {
      const el = await grid('200px auto 1fr', 'drag-increment="16"');
      drag(el, [15, 0]);
      expect(widths(el)[0]).toBe(200);
      drag(el, [47, 0]);
      expect(widths(el)[0]).toBe(232);
      drag(el, [-31, 0]);
      expect(widths(el)[0]).toBe(216);
    });

    it('does nothing when it is disabled, or with another button', async () => {
      const el = await grid('200px auto 1fr');
      el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 2, clientX: 0 }));
      el.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 90 }));
      el.disabled = true;
      await update(el);
      drag(el, [50, 0]);
      expect(widths(el)[0]).toBe(200);
    });

    it('is dragged with a real pointer', async () => {
      const el = await grid();
      const target = el.parentElement!.lastElementChild!;
      await userEvent.dragAndDrop(el, target, { sourcePosition: { x: 6, y: 50 }, targetPosition: { x: 100, y: 50 } });
      expect(widths(el)[0]).toBeGreaterThan(280);
      expect(el.matches(':state(dragging)')).toBe(false);
    });
  });

  describe('win-content-sizer', () => {
    async function make(attrs = 'for="panel"', style = '', inside = false): Promise<[WinContentSizer, HTMLElement]> {
      const sizer = `<win-content-sizer ${attrs}></win-content-sizer>`;
      const holder = await fixture<HTMLElement>(
        `<div style="display: flex; width: 600px; height: 200px"><div id="panel" style="flex: none; width: 200px; height: 100px; ${style}">${inside ? sizer : ''}</div>${inside ? '' : sizer}</div>`,
      );
      const el = holder.querySelector('win-content-sizer')!;
      await update(el);
      return [el, holder.querySelector('#panel')!];
    }

    it('makes an element wider, within its limits', async () => {
      const [el, panel] = await make(undefined, 'min-width: 25%; max-width: 300px');
      const events = log(el);
      drag(el, [50, 0]);
      expect(panel.style.width).toBe('250px');
      drag(el, [500, 0]);
      expect(panel.offsetWidth).toBe(300);
      drag(el, [-500, 0]);
      expect(panel.offsetWidth).toBe(150);
      expect(events.filter((e) => e === 'change').length).toBe(3);
      expect(aria(el)).toEqual(['150', '150', '300']);
    });

    it('makes it higher', async () => {
      const [el, panel] = await make('for="panel" orientation="horizontal"');
      panel.parentElement!.style.flexDirection = 'column';
      drag(el, [0, 40]);
      expect(panel.offsetHeight).toBe(140);
      await press(el, 'ArrowUp');
      expect(panel.offsetHeight).toBe(132);
    });

    it('counts the padding and the border', async () => {
      const [el, panel] = await make(undefined, 'box-sizing: content-box; padding: 0 10px; border: 1px solid; min-width: 100px');
      expect(panel.offsetWidth).toBe(222);
      drag(el, [10, 0]);
      expect(panel.offsetWidth).toBe(232);
      drag(el, [-500, 0]);
      expect(panel.offsetWidth).toBe(122);
    });

    it('goes the other way around for what is after it', async () => {
      const [el, panel] = await make('for="panel" drag-inverted', 'max-width: 230px');
      drag(el, [20, 0]);
      expect(panel.offsetWidth).toBe(180);
      drag(el, [-500, 0]);
      expect(panel.offsetWidth).toBe(230);
    });

    it('resizes the element it is in, or the one it is given', async () => {
      const [el, panel] = await make('', '', true);
      drag(el, [30, 0]);
      expect(panel.offsetWidth).toBe(230);
      el.targetControl = panel.parentElement;
      drag(el, [30, 0]);
      expect(panel.parentElement!.offsetWidth).toBe(630);
      expect(panel.offsetWidth).toBe(230);
    });
  });

  describe('win-property-sizer', () => {
    const make = async (attrs: string): Promise<WinPropertySizer> => {
      const el = await fixture<WinPropertySizer>(`<win-property-sizer ${attrs}></win-property-sizer>`);
      await update(el);
      return el;
    };

    it('changes its value, within the limits', async () => {
      const el = await make('value="300" min="200" max="400"');
      const events = log(el);
      drag(el, [30, 0], [50, 0]);
      expect(el.value).toBe(350);
      drag(el, [500, 0]);
      expect(el.value).toBe(400);
      expect(events).toEqual(['input', 'input', 'change', 'input', 'change']);
      await update(el);
      expect(aria(el)).toEqual(['400', '200', '400']);
      await press(el, 'ArrowLeft');
      expect(el.value).toBe(392);
    });

    it('goes the other way around', async () => {
      const el = await make('value="300" max="320" drag-inverted');
      drag(el, [50, 0]);
      expect(el.value).toBe(250);
      drag(el, [-500, 0]);
      expect(el.value).toBe(320);
    });

    it('has no limits without min and max', async () => {
      const el = await make('orientation="horizontal"');
      drag(el, [0, -40]);
      expect(el.value).toBe(-40);
      await update(el);
      expect(internals(el).ariaValueMax).toBe(null);
    });
  });

  it.runIf(isChromium)('is a separator with a name and a value', async () => {
    const el = await grid('1fr auto 1fr');
    const ax = await axNode(el);
    expect([ax.role, ax.name]).toEqual(['separator', 'Resize']);
    el.setAttribute('aria-label', 'Width of the menu');
    expect((await axNode(el)).name).toBe('Width of the menu');
  });
});
