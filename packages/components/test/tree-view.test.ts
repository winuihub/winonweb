import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { TreeViewSelectionChangedDetail, WinCheckbox, WinTreeView, WinTreeViewItem } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue } from './helpers.js';

// The pointer stays where the last test left it.
beforeEach(async () => {
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } }).catch(() => {});
});
afterEach(cleanup);

const node = (text: string, children = '', attrs = '') => `<win-tree-view-item value="${text}" ${attrs}>${text}${children}</win-tree-view-item>`;
/** Work: Budget (2025, 2026), Plan and Notes (closed, with Old). Personal is closed too. */
const docs = (on: Record<string, string> = {}) => {
  const n = (text: string, children = '', attrs = '') => node(text, children, `${attrs} ${on[text] ?? ''}`);
  return (
    n('Work', n('Budget', n('2025') + n('2026'), 'expanded') + n('Plan') + n('Notes', n('Old')), 'expanded') +
    n('Personal', n('Photos') + n('Recipes')) +
    n('Read me')
  );
};

async function make(body = docs(), attrs = '', theme?: 'light' | 'dark', height = 'auto'): Promise<WinTreeView> {
  const el = await fixture<WinTreeView>(
    `<win-tree-view aria-label="Files" style="width: 300px; height: ${height}" ${attrs}>${body}</win-tree-view>`,
    theme,
  );
  await update(el);
  return el;
}
async function update(el: Element): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await settle(el.parentElement ?? document);
    await nextFrame();
  }
}

const get = (el: WinTreeView, name: string) => el.querySelector<WinTreeViewItem>(`[value="${name}"]`)!;
const names = (items: WinTreeViewItem[]) => items.map((i) => i.value);
const focused = () => (document.activeElement as WinTreeViewItem).value;
const row = (el: WinTreeView, name: string) => part(get(el, name), 'row');
const shown = (el: WinTreeView) =>
  names([...el.querySelectorAll('win-tree-view-item')].filter((i) => part(i, 'row').getClientRects().length > 0));
const box = (el: WinTreeView, name: string, p = 'row') => {
  const a = el.getBoundingClientRect();
  const b = part(get(el, name), p).getBoundingClientRect();
  return [b.left - a.left, b.top - a.top, b.width, b.height].map((v) => Math.round(v * 100) / 100);
};
const color = (where: Element, token: string) => rgba(tokenValue(where, token));
const css = (el: Element, name: string) => getComputedStyle(part(el, name));

async function press(el: WinTreeView, ...keys: string[]): Promise<string | undefined> {
  for (const key of keys) {
    await userEvent.keyboard(key);
    await update(el);
  }
  return focused();
}
async function click(el: WinTreeView, name: string, keys = ''): Promise<void> {
  if (keys) await userEvent.keyboard(`{${keys}>}`);
  await userEvent.click(part(get(el, name), 'content'));
  if (keys) await userEvent.keyboard(`{/${keys}}`);
  await update(el);
}
async function chevron(el: WinTreeView, name: string): Promise<void> {
  await userEvent.click(part(get(el, name), 'chevron'));
  await update(el);
}
function log(el: WinTreeView): string[] {
  const events: string[] = [];
  for (const type of ['iteminvoked', 'expanding', 'collapsed'])
    el.addEventListener(type, (e) => events.push(`${type} ${(e as CustomEvent<{ item: WinTreeViewItem }>).detail.item.value}`));
  el.addEventListener('selectionchanged', (e) => {
    const { added, removed } = (e as CustomEvent<TreeViewSelectionChangedDetail>).detail;
    events.push(`selectionchanged +${names(added)} -${names(removed)}`);
  });
  return events;
}

describe('win-tree-view', () => {
  describe('layout', () => {
    it('has rows of 28, 32 apart, and each level 16 further on', async () => {
      const el = await make();
      expect(shown(el)).toEqual(['Work', 'Budget', '2025', '2026', 'Plan', 'Notes', 'Personal', 'Read me']);
      expect(el.getBoundingClientRect().height).toBe(8 * 32);
      expect(box(el, 'Work')).toEqual([4, 2, 292, 28]);
      expect(box(el, '2025')).toEqual([4, 66, 292, 28]);
      expect([box(el, 'Work', 'chevron'), box(el, '2025', 'chevron')]).toEqual([[4, 5, 40, 20], [36, 69, 40, 20]]);
      expect([box(el, 'Work', 'content')[0], box(el, 'Budget', 'content')[0], box(el, '2025', 'content')[0]]).toEqual([44, 60, 76]);
    });

    it('has a check box in front of the chevron in the multiple mode', async () => {
      const el = await make(docs(), 'selection-mode="multiple"');
      expect(box(el, 'Work')).toEqual([4, 2, 292, 28]);
      expect(box(el, 'Work', 'check-box')).toEqual([14, 2, 32, 28]);
      expect(box(el, 'Work', 'chevron')[0]).toBe(46);
      expect([box(el, 'Work', 'content')[0], box(el, '2025', 'content')[0]]).toEqual([72, 104]);
    });

    it('is mirrored from right to left', async () => {
      const el = await make(docs({ Plan: 'selected' }), 'dir="rtl"');
      expect(box(el, 'Work', 'chevron')[0]).toBe(300 - 44);
      expect(box(el, 'Plan', 'indicator')).toEqual([293, 135, 3, 16]);
    });

    it('grows with its label, and cuts off what is too wide', async () => {
      const el = await make(node('Tall', '', '').replace('>Tall', '><div style="width: 900px; height: 50px"></div>') + node('Next'));
      expect(box(el, 'Tall')).toEqual([4, 2, 292, 58]);
      expect(box(el, 'Next')[1]).toBe(64);
      expect(box(el, 'Tall', 'content')[2]).toBe(252);
    });

    it('scrolls in a height, and has room for the focus ring of the first item', async () => {
      const el = await make(docs(), '', undefined, '100px');
      const scroller = part(el, 'scroller');
      expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
      expect(scroller.getBoundingClientRect().top).toBe(el.getBoundingClientRect().top - 1);
    });
  });

  describe('children', () => {
    it('puts the items in an item below it, without a slot attribute', async () => {
      const el = await make();
      const budget = get(el, 'Budget');
      expect(names(el.items)).toEqual(['Work', 'Personal', 'Read me']);
      expect(names(budget.items)).toEqual(['2025', '2026']);
      expect(budget.parentItem).toBe(get(el, 'Work'));
      expect(get(el, 'Work').parentItem).toBe(null);
      expect(el.querySelector('[slot]')).toBe(null);
    });

    it('shows the chevron only where there are children', async () => {
      const el = await make();
      const seen = (name: string) => css(get(el, name), 'chevron').visibility;
      expect([seen('Work'), seen('Plan'), seen('Notes')]).toEqual(['visible', 'hidden', 'visible']);
      get(el, 'Plan').hasUnrealizedChildren = true;
      get(el, 'Old').remove();
      await update(el);
      expect([seen('Plan'), seen('Notes')]).toEqual(['visible', 'hidden']);
      expect(part(get(el, 'Work'), 'chevron').textContent).toBe('\uE70D');
      expect(part(get(el, 'Personal'), 'chevron').textContent).toBe('\uE76C');
    });

    it('opens and closes with the chevron, when it is pressed, and leaves focus and selection', async () => {
      const el = await make();
      const events = log(el);
      await chevron(el, 'Personal');
      expect(shown(el)).toContain('Photos');
      await chevron(el, 'Budget');
      expect(shown(el)).not.toContain('2025');
      expect(events).toEqual(['expanding Personal', 'collapsed Budget']);
      expect(el.selectedItem).toBe(null);
      expect(document.activeElement).toBe(document.body);
    });

    it('fires the events for a change by script, but not for the first markup', async () => {
      const events: string[] = [];
      const holder = document.createElement('div');
      for (const type of ['expanding', 'collapsed']) holder.addEventListener(type, () => events.push(type), true);
      document.body.append(holder);
      holder.innerHTML = `<win-tree-view>${docs()}</win-tree-view>`;
      await update(holder);
      expect(events).toEqual([]);
      holder.querySelector('win-tree-view-item')!.expanded = false;
      await update(holder);
      expect(events).toEqual(['collapsed']);
      holder.remove();
    });

    it('takes children that are added on expanding', async () => {
      const el = await make(node('Later', '', 'has-unrealized-children'));
      el.addEventListener('expanding', (e) => {
        const { item } = (e as CustomEvent<{ item: WinTreeViewItem }>).detail;
        item.insertAdjacentHTML('beforeend', node('One') + node('Two'));
        item.hasUnrealizedChildren = false;
      });
      await chevron(el, 'Later');
      expect(shown(el)).toEqual(['Later', 'One', 'Two']);
      expect(internals(get(el, 'Two')).ariaLevel).toBe('2');
      expect(internals(get(el, 'Two')).ariaPosInSet).toBe('2');
    });

    it('follows items that move to another parent', async () => {
      const el = await make();
      get(el, 'Read me').append(get(el, 'Plan'));
      get(el, 'Read me').expanded = true;
      await update(el);
      expect(shown(el)).toEqual(['Work', 'Budget', '2025', '2026', 'Notes', 'Personal', 'Read me', 'Plan']);
      expect(box(el, 'Plan', 'content')[0]).toBe(60);
    });
  });

  describe('single selection', () => {
    it('selects with a click, and Ctrl+click takes it away', async () => {
      const el = await make();
      const events = log(el);
      await click(el, 'Plan');
      expect(names(el.selectedItems)).toEqual(['Plan']);
      expect(focused()).toBe('Plan');
      await click(el, '2025');
      await click(el, '2025', 'Control');
      expect(el.selectedItem).toBe(null);
      expect(events).toEqual([
        'iteminvoked Plan', 'selectionchanged +Plan -',
        'iteminvoked 2025', 'selectionchanged +2025 -Plan',
        'iteminvoked 2025', 'selectionchanged + -2025',
      ]);
    });

    it('keeps one item selected, whoever selects it', async () => {
      const el = await make(docs({ Plan: 'selected' }));
      expect(names(el.selectedItems)).toEqual(['Plan']);
      get(el, 'Old').selected = true;
      await update(el);
      expect(names(el.selectedItems)).toEqual(['Old']);
      expect(get(el, 'Plan').selected).toBe(false);
      el.selectedItem = get(el, '2026');
      await update(el);
      expect(names(el.selectedItems)).toEqual(['2026']);
      el.deselectAll();
      await update(el);
      expect(el.selectedItems).toEqual([]);
    });

    it('keeps an item selected that no longer shows', async () => {
      const el = await make(docs({ 2025: 'selected' }));
      get(el, 'Budget').expanded = false;
      await update(el);
      expect(el.selectedItem).toBe(get(el, '2025'));
      get(el, '2025').remove();
      await update(el);
      expect(el.selectedItem).toBe(null);
    });

    it('selects nothing in the mode none, but still invokes', async () => {
      const el = await make(docs({ Plan: 'selected' }), 'selection-mode="none"');
      expect(el.selectedItem).toBe(null);
      const events = log(el);
      await click(el, 'Plan');
      expect(events).toEqual(['iteminvoked Plan']);
    });
  });

  describe('multiple selection', () => {
    const states = (el: WinTreeView) =>
      Object.fromEntries([...el.querySelectorAll('win-tree-view-item')].map((i) => [i.value, i.isPartlySelected ? '-' : i.selected ? 'x' : '']));
    const check = async (el: WinTreeView, name: string) => {
      const target = shadow(part(get(el, name), 'check-box'), '.box');
      await userEvent.click(target);
      await update(el);
    };

    it('takes the descendants along, and gives a parent the state of its children', async () => {
      const el = await make(docs(), 'selection-mode="multiple"');
      const events = log(el);
      await check(el, 'Budget');
      expect(states(el)).toMatchObject({ Work: '-', Budget: 'x', 2025: 'x', 2026: 'x', Plan: '', Old: '' });
      await check(el, '2026');
      expect(states(el)).toMatchObject({ Work: '-', Budget: '-', 2025: 'x', 2026: '' });
      expect(names(el.selectedItems)).toEqual(['2025']);
      expect(events).toEqual(['selectionchanged +Budget,2025,2026 -', 'selectionchanged + -Budget,2026']);
    });

    it('selects a parent when the last of its children is', async () => {
      const el = await make(docs({ 2025: 'selected' }), 'selection-mode="multiple"');
      expect(states(el)).toMatchObject({ Work: '-', Budget: '-', 2025: 'x' });
      get(el, '2026').selected = true;
      await update(el);
      expect(states(el)).toMatchObject({ Budget: 'x' });
    });

    it('unselects all of a partly selected item with a click, and selects it with Space', async () => {
      const el = await make(docs({ 2025: 'selected' }), 'selection-mode="multiple"');
      await check(el, 'Work');
      expect(el.selectedItems).toEqual([]);
      get(el, '2025').selected = true;
      await update(el);
      get(el, 'Work').focus();
      await press(el, ' ');
      expect(names(el.selectedItems)).toEqual(['Work', 'Budget', '2025', '2026', 'Plan', 'Notes', 'Old']);
      await press(el, ' ');
      expect(el.selectedItems).toEqual([]);
    });

    it('selects nothing with a click on the row, and does not invoke with the check box', async () => {
      const el = await make(docs(), 'selection-mode="multiple"');
      const events = log(el);
      await click(el, 'Plan');
      expect(events).toEqual(['iteminvoked Plan']);
      events.length = 0;
      await check(el, '2025');
      expect(events).toEqual(['selectionchanged +2025 -']);
      expect(focused()).toBe('Plan');
    });

    it('selects new children of a selected item, and looks again when one is removed', async () => {
      const el = await make(docs({ Budget: 'selected' }), 'selection-mode="multiple"');
      get(el, 'Budget').insertAdjacentHTML('beforeend', node('2027'));
      await update(el);
      expect(states(el)).toMatchObject({ Budget: 'x', 2027: 'x' });
      get(el, '2026').selected = false;
      await update(el);
      expect(states(el)).toMatchObject({ Budget: '-' });
      get(el, '2026').remove();
      await update(el);
      expect(states(el)).toMatchObject({ Budget: 'x' });
    });

    it('selects everything and nothing', async () => {
      const el = await make(docs(), 'selection-mode="multiple"');
      el.selectAll();
      await update(el);
      expect(el.selectedItems.length).toBe(11);
      el.deselectAll();
      await update(el);
      expect(el.selectedItems.length).toBe(0);
    });

    it('keeps one when it changes to the single mode', async () => {
      const el = await make(docs({ Budget: 'selected' }), 'selection-mode="multiple"');
      el.selectionMode = 'single';
      await update(el);
      expect(names(el.selectedItems)).toEqual(['Budget']);
      expect(get(el, 'Budget').shadowRoot!.querySelector('win-checkbox')).toBe(null);
    });

    it('shows the state in the check box', async () => {
      const el = await make(docs({ 2025: 'selected' }), 'selection-mode="multiple"');
      const state = (name: string) => {
        const c = part(get(el, name), 'check-box') as WinCheckbox;
        return [c.checked, c.indeterminate];
      };
      expect([state('Budget'), state('2025'), state('Plan')]).toEqual([[false, true], [true, false], [false, false]]);
    });
  });

  describe('keyboard', () => {
    it('is one stop for Tab: the selected item, or the first', async () => {
      const el = await make(docs({ Plan: 'selected' }));
      const stops = () => names([...el.querySelectorAll('win-tree-view-item')].filter((i) => i.tabIndex === 0));
      expect(stops()).toEqual(['Plan']);
      el.selectedItem = null;
      await update(el);
      expect(stops()).toEqual(['Work']);
      el.focus();
      expect(focused()).toBe('Work');
    });

    it('goes up and down through what shows, and selects', async () => {
      const el = await make();
      el.focus();
      expect(await press(el, '{ArrowDown}', '{ArrowDown}')).toBe('2025');
      expect(names(el.selectedItems)).toEqual(['2025']);
      expect(await press(el, '{End}')).toBe('Read me');
      expect(await press(el, '{ArrowUp}', '{ArrowUp}')).toBe('Notes');
      expect(await press(el, '{Home}', '{ArrowUp}')).toBe('Work');
      expect(await press(el, '{Control>}{ArrowDown}{/Control}')).toBe('Budget');
      expect(names(el.selectedItems)).toEqual(['Work']);
    });

    it('opens with Right and closes with Left, or goes to the first child or the parent', async () => {
      const el = await make();
      get(el, 'Personal').focus();
      expect(await press(el, '{ArrowRight}')).toBe('Personal');
      expect(get(el, 'Personal').expanded).toBe(true);
      expect(await press(el, '{ArrowRight}')).toBe('Photos');
      expect(await press(el, '{ArrowRight}')).toBe('Photos');
      expect(await press(el, '{ArrowLeft}')).toBe('Personal');
      expect(await press(el, '{ArrowLeft}')).toBe('Personal');
      expect(get(el, 'Personal').expanded).toBe(false);
      expect(el.selectedItem).toBe(null);
    });

    it('does so the other way around from right to left', async () => {
      const el = await make(docs(), 'dir="rtl"');
      get(el, 'Personal').focus();
      expect(await press(el, '{ArrowLeft}', '{ArrowLeft}')).toBe('Photos');
      expect(await press(el, '{ArrowRight}')).toBe('Personal');
    });

    it('invokes and selects with Enter and Space', async () => {
      const el = await make();
      const events = log(el);
      get(el, 'Plan').focus();
      await press(el, '{Enter}');
      get(el, 'Notes').focus();
      await press(el, ' ');
      expect(events).toEqual(['iteminvoked Plan', 'selectionchanged +Plan -', 'iteminvoked Notes', 'selectionchanged +Notes -Plan']);
    });

    it('goes by pages', async () => {
      const el = await make(Array.from({ length: 30 }, (_, i) => node(`${i}`)).join(''), '', undefined, '160px');
      el.focus();
      expect(await press(el, '{PageDown}')).toBe('4');
      expect(Number(await press(el, '{PageDown}'))).toBeGreaterThan(7);
      expect(await press(el, '{Home}')).toBe('0');
      expect(part(el, 'scroller').scrollTop).toBe(0);
    });

    it('skips disabled items, but not their children', async () => {
      const el = await make(docs({ Budget: 'disabled' }));
      el.focus();
      expect(await press(el, '{ArrowDown}')).toBe('2025');
      await click(el, 'Budget');
      expect(names(el.selectedItems)).toEqual(['2025']);
      await chevron(el, 'Budget');
      expect(get(el, 'Budget').expanded).toBe(true);
    });

    it('gives focus to the parent when the focused item is closed in, or to what is in its place', async () => {
      const el = await make();
      get(el, '2025').focus();
      await update(el);
      await chevron(el, 'Work');
      expect(focused()).toBe('Work');
      get(el, 'Personal').focus();
      await update(el);
      get(el, 'Personal').remove();
      await update(el);
      expect(focused()).toBe('Read me');
    });

    it('leaves keys and clicks in a control in the label alone', async () => {
      const el = await make(`<win-tree-view-item value="a"><button>More</button></win-tree-view-item>${node('b')}`);
      const events = log(el);
      const button = el.querySelector('button')!;
      await userEvent.click(button);
      button.focus();
      await press(el, '{ArrowDown}');
      expect(events).toEqual([]);
      expect(document.activeElement).toBe(button);
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const) {
      it(`has WinUI's fills (${theme})`, async () => {
        const el = await make(docs({ Plan: 'selected' }), '', theme);
        const bg = (name: string) => rgba(getComputedStyle(row(el, name)).backgroundColor);
        expect(bg('Work')).toEqual(color(el, '--win-subtle-fill-color-transparent'));
        expect(bg('Plan')).toEqual(color(el, '--win-subtle-fill-color-secondary'));
        await userEvent.hover(part(get(el, '2025'), 'content'));
        expect(bg('2025')).toEqual(color(el, '--win-subtle-fill-color-secondary'));
        // The items it is in are not hovered.
        expect([bg('Work'), bg('Budget')]).toEqual([color(el, '--win-subtle-fill-color-transparent'), color(el, '--win-subtle-fill-color-transparent')]);
        await userEvent.hover(part(get(el, 'Plan'), 'content'));
        expect(bg('Plan')).toEqual(color(el, '--win-subtle-fill-color-tertiary'));
        expect(css(get(el, 'Plan'), 'indicator').opacity).toBe('1');
        expect(rgba(css(get(el, 'Plan'), 'indicator').backgroundColor)).toEqual(color(el, '--win-accent-fill-color-default'));
        expect(css(get(el, 'Work'), 'indicator').opacity).toBe('0');
      });
    }

    it('fills a selected item in the multiple mode, and not a partly selected one', async () => {
      const el = await make(docs({ 2025: 'selected' }), 'selection-mode="multiple"');
      const line = (name: string) => rgba(getComputedStyle(shadow(get(el, name), '.line')).backgroundColor);
      expect(line('2025')).toEqual(color(el, '--win-subtle-fill-color-secondary'));
      expect(line('Budget')[3]).toBe(0);
      expect(css(get(el, '2025'), 'indicator').opacity).toBe('0');
    });

    it('takes a color by its WinUI name', async () => {
      const el = await make(docs({ Plan: 'selected' }));
      el.style.setProperty('--win-tree-view-item-background-selected', 'rgb(1, 2, 3)');
      el.style.setProperty('--win-tree-view-item-foreground-disabled', 'rgb(4, 5, 6)');
      get(el, 'Read me').disabled = true;
      await update(el);
      expect(getComputedStyle(row(el, 'Plan')).backgroundColor).toBe('rgb(1, 2, 3)');
      expect(getComputedStyle(row(el, 'Read me')).color).toBe('rgb(4, 5, 6)');
    });

    it('takes no input when all of it is disabled', async () => {
      const el = await make(docs(), 'disabled');
      await click(el, 'Plan');
      await chevron(el, 'Personal');
      expect(el.selectedItem).toBe(null);
      expect(get(el, 'Personal').expanded).toBe(false);
      expect(el.querySelector('[tabindex]')).toBe(null);
      expect(rgba(getComputedStyle(row(el, 'Plan')).color)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-disabled', 'color')));
    });
  });

  describe('accessibility', () => {
    it('is a tree with levels, places and states', async () => {
      const el = await make(docs({ Plan: 'selected' }));
      expect(internals(el).role).toBe('tree');
      const work = internals(get(el, 'Work'));
      expect([work.role, work.ariaExpanded, work.ariaLevel, work.ariaPosInSet, work.ariaSetSize]).toEqual(['treeitem', 'true', '1', '1', '3']);
      const plan = internals(get(el, 'Plan'));
      expect([plan.ariaExpanded, plan.ariaSelected, plan.ariaLevel, plan.ariaPosInSet, plan.ariaSetSize]).toEqual([null, 'true', '2', '2', '3']);
      expect(internals(get(el, 'Personal')).ariaExpanded).toBe('false');
    });

    it('is named by its own label, also after a change', async () => {
      const el = await make();
      expect(internals(get(el, 'Work')).ariaLabel).toBe('Work');
      get(el, 'Work').firstChild!.textContent = 'Job';
      get(el, '2025').firstChild!.textContent = 'Last year';
      await update(el);
      expect(internals(get(el, 'Work')).ariaLabel).toBe('Job');
      expect(internals(get(el, 'Budget')).ariaLabel).toBe('Budget');
      expect(internals(get(el, '2025')).ariaLabel).toBe('Last year');
    });

    it('says checked, mixed or not checked in the multiple mode', async () => {
      const el = await make(docs({ 2025: 'selected' }), 'selection-mode="multiple"');
      expect(internals(el).ariaMultiSelectable).toBe('true');
      expect(['Budget', '2025', 'Plan'].map((n) => internals(get(el, n)).ariaChecked)).toEqual(['mixed', 'true', 'false']);
      expect(internals(get(el, '2025')).ariaSelected).toBe(null);
    });

    it.runIf(isChromium)('arrives in the accessibility tree', async () => {
      const el = await make();
      const ax = await axNode(get(el, 'Budget'));
      expect(ax.role).toBe('treeitem');
      expect(ax.name).toBe('Budget');
    });
  });
});
