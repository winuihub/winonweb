import { html } from 'lit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { TableViewSelectionChangedDetail, WinTableView, WinTableViewColumn } from '../src/index.js';
import { parseWidth, resolveWidths, type ColumnRoom } from '../src/table-view/column-widths.js';
import { axNode, cleanup, fill, fixture, internals, isChromium, isWebKit, nextFrame, part, settle, tokenValue, transitioned } from './helpers.js';

// The pointer stays where the last test left it.
beforeEach(async () => {
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } }).catch(() => {});
});
afterEach(cleanup);

interface Person {
  name: string;
  home: { city: string };
  age: number;
}
const people = (): Person[] => [
  { name: 'Emma', home: { city: 'Oslo' }, age: 34 },
  { name: 'Liam', home: { city: 'Lisbon' }, age: 28 },
  { name: 'Olivia', home: { city: 'Berlin' }, age: 41 },
  { name: 'Noah', home: { city: 'Madrid' }, age: 9 },
];

const NAME = '<win-table-view-column header="Name" binding="name" width="160"></win-table-view-column>';
const CITY = '<win-table-view-column header="City" binding="home.city"></win-table-view-column>';
const AGE = '<win-table-view-column header="Age" binding="age" width="80"></win-table-view-column>';

async function update(el: Element): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await settle(el.parentElement ?? document);
    await nextFrame();
  }
}
/** A table 602 wide, so that 600 is for the columns. */
async function make(columns = NAME + CITY + AGE, attrs = '', items: unknown[] = people(), style = '', theme?: 'light' | 'dark'): Promise<WinTableView> {
  const el = await fixture<WinTableView>(`<win-table-view aria-label="People" style="width: 602px; ${style}" ${attrs}>${columns}</win-table-view>`, theme);
  el.itemsSource = items;
  await update(el);
  return el;
}

const all = (el: WinTableView, selector: string) => [...el.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
const heads = (el: WinTableView) => all(el, '.head');
const rows = (el: WinTableView) => all(el, '.row');
const first = (el: WinTableView) => rows(el).map((row) => row.querySelector('.cell')!.textContent!.trim());
const widths = (el: WinTableView) => heads(el).map((head) => Math.round(head.getBoundingClientRect().width * 10) / 10);
const gripper = (el: WinTableView, i: number) => heads(el)[i]!.querySelector<HTMLElement>('.gripper');
const active = (el: WinTableView) => el.shadowRoot!.activeElement as HTMLElement;
/** What has focus: a header by its text, or a row by the text of its first cell. */
const focused = (el: WinTableView) => active(el)?.querySelector('.text')?.textContent;
const sorts = (el: WinTableView) => heads(el).map((head) => head.getAttribute('aria-sort'));
const live = (el: WinTableView) => el.shadowRoot!.querySelector('.live')!.textContent;
const column = (el: WinTableView, i: number): WinTableViewColumn => el.columns[i]!;
const name = (el: WinTableView) => (el.selectedItem as Person | null)?.name ?? null;

async function keys(el: WinTableView, ...list: string[]): Promise<void> {
  for (const key of list) await userEvent.keyboard(key);
  await update(el);
}
/** A pointer that is pressed on an element, moved in steps and let go. */
async function drag(el: WinTableView, on: HTMLElement, steps: number[], end = true): Promise<void> {
  const at = (type: string, x: number, buttons = 1) =>
    on.dispatchEvent(new PointerEvent(type, { pointerId: 1, bubbles: true, cancelable: true, button: type === 'pointermove' ? -1 : 0, buttons, clientX: 300 + x, clientY: 20 }));
  at('pointerdown', 0);
  for (const x of steps) at('pointermove', x);
  if (end) at('pointerup', steps.at(-1) ?? 0, 0);
  await update(el);
}
function log(el: WinTableView): string[] {
  const events: string[] = [];
  const on = (type: string, text: (detail: any) => string) => el.addEventListener(type, (e) => events.push(`${type} ${text((e as CustomEvent).detail)}`));
  on('sorting', (d) => `${d.column.header} ${d.direction}`);
  on('sorted', (d) => `${d.column.header} ${d.direction}`);
  on('columnresized', (d) => `${d.column.header} ${d.width}`);
  on('selectionchanged', (d: TableViewSelectionChangedDetail) => `${d.previous?.name ?? '-'} ${d.item?.name ?? '-'} ${d.index}`);
  return events;
}

describe('column widths', () => {
  const room = (width: string, more: Partial<ColumnRoom> = {}): ColumnRoom => ({ width: parseWidth(width), min: 20, max: Infinity, content: 0, ...more });
  const share = (columns: ColumnRoom[], viewport = 600) => resolveWidths(columns, viewport, Math.round);

  it('reads what XAML writes', () => {
    expect(['', '90', '90px', 'auto', 'Auto', '*', '2.5*', 'wide'].map((w) => Object.values(parseWidth(w)).join(' '))).toEqual([
      'pixel 120',
      'pixel 90',
      'pixel 90',
      'auto 1',
      'auto 1',
      'star 1',
      'star 2.5',
      'pixel 120',
    ]);
    expect(parseWidth(75)).toEqual({ unit: 'pixel', value: 75 });
  });

  it('gives the stars what the others leave', () => {
    expect(share([room('100'), room('auto', { content: 80 }), room('*'), room('2*')])).toEqual([100, 80, 140, 280]);
  });

  it('keeps the sum when it rounds', () => {
    expect(share([room('*'), room('*'), room('*')], 500)).toEqual([167, 166, 167]);
  });

  it('shares again when a star is at its limit', () => {
    expect(share([room('*', { min: 300 }), room('*'), room('*')])).toEqual([300, 150, 150]);
    expect(share([room('*', { max: 100 }), room('*'), room('*')])).toEqual([100, 250, 250]);
  });

  it('gives the least when there is no room', () => {
    expect(share([room('590'), room('*'), room('*', { min: 50 })])).toEqual([590, 20, 50]);
  });
});

describe('win-table-view', () => {
  describe('look', () => {
    it('has a header and rows of 40 with lines of 1', async () => {
      const el = await make();
      expect(el.offsetHeight).toBe(2 + 41 + 4 * 41);
      expect(heads(el).map((h) => h.offsetHeight)).toEqual([40, 40, 40]);
      expect(rows(el).map((r) => r.offsetHeight)).toEqual([41, 41, 41, 41]);
      expect(widths(el)).toEqual([160, 120, 80]);
      expect(rows(el)[0]!.offsetWidth).toBe(600);
    });

    it.each([
      ['compact', 30],
      ['comfortable', 48],
    ])('is %s', async (density, height) => {
      const el = await make(undefined, `density="${density}"`);
      expect(heads(el)[0]!.offsetHeight).toBe(height);
      expect(rows(el)[0]!.offsetHeight).toBe(height + 1);
    });

    it('has the lines that are asked for', async () => {
      const el = await make();
      const lines = () => {
        const [row, cell] = [rows(el)[0]!, el.shadowRoot!.querySelector('.cell')!];
        return [getComputedStyle(row).borderBottomWidth !== '0px', getComputedStyle(cell, '::after').display !== 'none', row.offsetHeight];
      };
      expect(lines()).toEqual([true, true, 41]);
      el.gridLinesVisibility = 'horizontal';
      await update(el);
      expect(lines()).toEqual([true, false, 41]);
      el.gridLinesVisibility = 'vertical';
      await update(el);
      expect(lines()).toEqual([false, true, 40]);
      el.gridLinesVisibility = 'none';
      await update(el);
      expect(lines()).toEqual([false, false, 40]);
    });

    it('leaves out the last lines where they meet the border', async () => {
      const el = await make(NAME + '<win-table-view-column header="City" binding="home.city" width="*"></win-table-view-column>');
      const last = () => [
        getComputedStyle(rows(el).at(-1)!).borderBottomColor === 'rgba(0, 0, 0, 0)',
        getComputedStyle(rows(el)[0]!.querySelectorAll('.cell')[1]!, '::after').display === 'none',
      ];
      expect(last()).toEqual([true, true]);
      el.style.height = '400px';
      column(el, 1).width = 100;
      await update(el);
      await nextFrame();
      expect(last()).toEqual([false, false]);
    });

    it.each(['light', 'dark'] as const)('fills rows in %s', async (theme) => {
      const el = await make(undefined, '', undefined, '', theme);
      const token = (name: string) => tokenValue(el, `--win-${name}`);
      const [one, two] = rows(el);
      expect(getComputedStyle(one!).backgroundColor).toBe(token('subtle-fill-color-transparent'));
      await userEvent.hover(one!);
      expect(getComputedStyle(one!).backgroundColor).toBe(token('subtle-fill-color-secondary'));
      el.select(1);
      await update(el);
      expect(getComputedStyle(two!).backgroundColor).toBe(token('subtle-fill-color-secondary'));
      await userEvent.hover(two!);
      expect(getComputedStyle(two!).backgroundColor).toBe(token('subtle-fill-color-tertiary'));
      await transitioned();
      const indicator = two!.querySelector('.indicator')!;
      expect([getComputedStyle(indicator).opacity, getComputedStyle(indicator).backgroundColor]).toEqual(['1', token('accent-fill-color-default')]);
    });

    it('has a background for every second row', async () => {
      const el = await make(undefined, '', undefined, '--win-table-view-row-background: rgb(1 2 3); --win-table-view-alternating-row-background: rgb(4 5 6)');
      expect(rows(el).map((row) => fill(row).slice(0, 3).join())).toEqual(['1,2,3', '4,5,6', '1,2,3', '4,5,6']);
      // The selected row has its own fill.
      el.select(1);
      await update(el);
      expect(fill(rows(el)[1]!).slice(0, 3).join()).not.toBe('4,5,6');
    });

    it('takes another color by the name in WinUI', async () => {
      const el = await make(undefined, '', undefined, '--win-tabular-surface-header-background: rgb(9 8 7)');
      expect(fill(part(el, 'header')).slice(0, 3).join()).toBe('9,8,7');
    });

    it('goes without headers', async () => {
      const el = await make(undefined, 'headers-visibility="none"');
      expect([heads(el).length, el.offsetHeight]).toEqual([0, 2 + 4 * 41]);
      expect(rows(el)[0]!.getAttribute('aria-rowindex')).toBe('1');
    });

    it('shows something else when there are no items', async () => {
      const el = await make(`${NAME}<p slot="empty">Nobody here</p>`, '', []);
      const note = el.querySelector('p')!;
      expect(note.offsetHeight).toBeGreaterThan(0);
      el.itemsSource = people();
      await update(el);
      expect(note.offsetHeight).toBe(0);
    });

    it('scrolls the rows below the header, which goes along sideways', async () => {
      const el = await make(undefined, '', undefined, 'width: 252px; height: 120px');
      const body = part(el, 'body');
      expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
      body.scrollLeft = 60;
      await nextFrame();
      await nextFrame();
      expect(heads(el)[1]!.getBoundingClientRect().x).toBeCloseTo(rows(el)[0]!.querySelectorAll('.cell')[1]!.getBoundingClientRect().x, 0);
    });
  });

  describe('columns', () => {
    it('shows values, also of paths, and nothing for what is not there', async () => {
      const el = await make(undefined, '', [{ name: 'Mia', age: 0 }]);
      expect(all(el, '.cell').map((c) => c.textContent!.trim())).toEqual(['Mia', '', '0']);
    });

    it('is as wide as its content with auto', async () => {
      const el = await make('<win-table-view-column header="Name" binding="name" width="auto"></win-table-view-column>' + AGE, '', [{ name: 'A name that is quite long' }]);
      const text = rows(el)[0]!.querySelector<HTMLElement>('.text')!;
      const [width] = widths(el);
      expect(width! - text.getBoundingClientRect().width - 16).toBeLessThan(1.1);
      expect(text.scrollWidth).toBeLessThanOrEqual(text.offsetWidth);
      // Another set of items starts anew.
      el.itemsSource = [{ name: 'Al' }];
      await update(el);
      expect(widths(el)[0]).toBeLessThan(width!);
    });

    it('shares the room with stars, also when the table gets another width', async () => {
      const el = await make('<win-table-view-column header="A" width="*"></win-table-view-column><win-table-view-column header="B" width="2*"></win-table-view-column>');
      expect(widths(el)).toEqual([200, 400]);
      el.style.width = '302px';
      await nextFrame();
      await nextFrame();
      expect(widths(el)).toEqual([100, 200]);
      expect(column(el, 1).actualWidth).toBe(200);
    });

    it('comes and goes', async () => {
      const el = await make();
      column(el, 0).hidden = true;
      await update(el);
      expect(heads(el).map((h) => h.textContent!.trim())).toEqual(['City', 'Age']);
      column(el, 0).hidden = false;
      column(el, 2).remove();
      await update(el);
      expect(heads(el).map((h) => h.textContent!.trim())).toEqual(['Name', 'City']);
      expect(rows(el)[0]!.querySelectorAll('.cell').length).toBe(2);
    });

    it('has a template for texts, elements and templates of Lit', async () => {
      const el = await make();
      let made = 0;
      column(el, 0).cellTemplate = (p: Person) => p.name.toUpperCase();
      column(el, 1).cellTemplate = (p: Person) => {
        made++;
        const link = document.createElement('a');
        link.href = '#there';
        link.textContent = p.home.city;
        return link;
      };
      column(el, 2).cellTemplate = (p: Person) => html`<b>${p.age}</b>`;
      await update(el);
      const cells = rows(el)[0]!.querySelectorAll('.cell');
      expect(cells[0]!.textContent!.trim()).toBe('EMMA');
      const link = cells[1]!.querySelector('a');
      expect(link?.textContent).toBe('Oslo');
      expect(cells[2]!.querySelector('b')?.textContent).toBe('34');
      // The same element stays when something else changes, or its state would be lost.
      const before = made;
      el.select(2);
      await update(el);
      expect(cells[1]!.querySelector('a')).toBe(link);
      expect(made).toBe(before);
    });

    it('takes values that are equal', async () => {
      const el = await make('<win-table-view-column header="Value" width="*"></win-table-view-column>', '', ['b', 'a', 'b']);
      expect(first(el)).toEqual(['b', 'a', 'b']);
    });
  });

  describe('sorting', () => {
    it('sorts by a click, and the other way by the next one', async () => {
      const el = await make();
      const items = el.itemsSource as Person[];
      const events = log(el);
      expect(sorts(el)).toEqual(['none', 'none', 'none']);
      await userEvent.click(heads(el)[0]!);
      await update(el);
      expect(first(el)).toEqual(['Emma', 'Liam', 'Noah', 'Olivia']);
      expect(sorts(el)).toEqual(['ascending', 'none', 'none']);
      expect(live(el)).toBe('Sorted by Name ascending.');
      await userEvent.click(heads(el)[0]!);
      await update(el);
      expect(first(el)).toEqual(['Olivia', 'Noah', 'Liam', 'Emma']);
      await userEvent.click(heads(el)[2]!);
      await update(el);
      expect(first(el)).toEqual(['Noah', 'Liam', 'Emma', 'Olivia']);
      expect(sorts(el)).toEqual(['none', 'none', 'ascending']);
      expect(events).toEqual([
        'sorting Name ascending',
        'sorted Name ascending',
        'sorting Name descending',
        'sorted Name descending',
        'sorting Age ascending',
        'sorted Age ascending',
      ]);
      // The page's own array stays as it is.
      expect(items.map((p) => p.name)).toEqual(['Emma', 'Liam', 'Olivia', 'Noah']);
      expect((el.sortedItems as Person[]).map((p) => p.age)).toEqual([9, 28, 34, 41]);
    });

    it('goes through the cycle of the column', async () => {
      const el = await make();
      column(el, 0).sortCycle = 'descending-ascending-none';
      const seen: unknown[] = [];
      for (let i = 0; i < 4; i++) {
        el.toggleSortDirection(column(el, 0));
        await update(el);
        seen.push(sorts(el)[0]);
      }
      expect(seen).toEqual(['descending', 'ascending', 'none', 'descending']);
      expect(live(el)).toBe('Sorted by Name descending.');
    });

    it('can be cancelled', async () => {
      const el = await make();
      el.addEventListener('sorting', (e) => e.preventDefault());
      const events = log(el);
      expect(el.sortByColumn(column(el, 0), 'descending')).toBe(false);
      await update(el);
      expect(first(el)[0]).toBe('Emma');
      expect(events).toEqual(['sorting Name descending']);
    });

    it('starts sorted, and new items are sorted too', async () => {
      const el = await make(NAME.replace('width', 'sort-direction="descending" width') + AGE);
      expect(first(el)[0]).toBe('Olivia');
      el.itemsSource = [...people(), { name: 'Zoe', home: { city: 'Rome' }, age: 1 }];
      await update(el);
      expect(first(el)[0]).toBe('Zoe');
      // The page can set another column.
      column(el, 1).sortDirection = 'ascending';
      await update(el);
      expect([first(el)[0], column(el, 0).sortDirection]).toEqual(['Zoe', undefined]);
      expect(sorts(el)).toEqual(['none', 'ascending']);
      el.clearSort();
      await update(el);
      expect(first(el)[0]).toBe('Emma');
      expect(live(el)).toBe('Sorting cleared for Age.');
    });

    it('sorts by another path, with a comparer, and numbers as numbers', async () => {
      const el = await make();
      column(el, 0).sortMemberPath = 'home.city';
      el.sortByColumn(column(el, 0), 'ascending');
      await update(el);
      expect(first(el)).toEqual(['Olivia', 'Liam', 'Noah', 'Emma']);
      column(el, 0).customSortComparer = (a: Person, b: Person) => a.name.length - b.name.length;
      await update(el);
      // Equal ones keep their order.
      expect(first(el)).toEqual(['Emma', 'Liam', 'Noah', 'Olivia']);
      el.sortByColumn(column(el, 0), 'descending');
      await update(el);
      expect(first(el)).toEqual(['Olivia', 'Emma', 'Liam', 'Noah']);
    });

    it('puts what is empty first, and sorts dates and mixed values', async () => {
      const dates = [new Date(2026, 5, 1), null, new Date(2025, 1, 1)].map((when, i) => ({ when, name: String(i) }));
      const el = await make('<win-table-view-column header="N" binding="name" sort-member-path="when" sort-direction="ascending"></win-table-view-column>', '', dates);
      expect(first(el)).toEqual(['1', '2', '0']);
    });

    it('does not sort where that is turned off', async () => {
      const el = await make(NAME.replace('width', 'no-sort width') + CITY);
      await userEvent.click(heads(el)[0]!);
      await update(el);
      expect(sorts(el)).toEqual([null, 'none']);
      el.canUserSortColumns = false;
      await update(el);
      await userEvent.click(heads(el)[1]!);
      await update(el);
      expect(first(el)[0]).toBe('Emma');
      expect(sorts(el)).toEqual([null, null]);
      // The page still can.
      expect(el.sortByColumn(column(el, 1), 'ascending')).toBe(true);
      await update(el);
      expect(first(el)[0]).toBe('Olivia');
    });
  });

  describe('selection', () => {
    it('selects by a click, and takes it back with Ctrl', async () => {
      const el = await make();
      const events = log(el);
      await userEvent.click(rows(el)[1]!);
      await update(el);
      expect([name(el), el.selectedIndex]).toEqual(['Liam', 1]);
      expect(rows(el).map((r) => r.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'false']);
      await userEvent.click(rows(el)[2]!);
      await userEvent.keyboard('{Control>}');
      await userEvent.click(rows(el)[2]!);
      await userEvent.keyboard('{/Control}');
      await update(el);
      expect([name(el), el.selectedIndex]).toEqual([null, -1]);
      expect(events).toEqual(['selectionchanged - Liam 1', 'selectionchanged Liam Olivia 2', 'selectionchanged Olivia - -1']);
    });

    it('keeps the item when the rows are sorted, without an event', async () => {
      const el = await make();
      el.select(0);
      await update(el);
      const events = log(el);
      el.sortByColumn(column(el, 0), 'descending');
      await update(el);
      expect([name(el), el.selectedIndex]).toEqual(['Emma', 3]);
      expect(events.filter((e) => e.startsWith('selection'))).toEqual([]);
    });

    it('keeps the item as long as it is there', async () => {
      const el = await make();
      const items = el.itemsSource as Person[];
      el.selectedItem = items[2];
      await update(el);
      el.itemsSource = items.slice(1);
      await update(el);
      expect([name(el), el.selectedIndex]).toEqual(['Olivia', 1]);
      const events = log(el);
      el.itemsSource = items.slice(0, 1);
      await update(el);
      expect([name(el), events]).toEqual([null, ['selectionchanged Olivia - -1']]);
    });

    it('can be set before the items, and does not report the first one', async () => {
      const items = people();
      const el = await fixture<WinTableView>(`<win-table-view>${NAME}</win-table-view>`);
      const events = log(el);
      el.selectedItem = items[1];
      await update(el);
      el.itemsSource = items;
      await update(el);
      expect(el.selectedIndex).toBe(1);
      expect(events).toEqual(['selectionchanged - Liam 1']);
    });

    it('selects nothing with none', async () => {
      const el = await make(undefined, 'selection-mode="none"');
      await userEvent.click(rows(el)[1]!);
      el.select(1);
      await update(el);
      expect(name(el)).toBe(null);
      expect(rows(el)[1]!.hasAttribute('aria-selected')).toBe(false);
    });

    it('leaves clicks on controls in a cell to them', async () => {
      const el = await make();
      let clicks = 0;
      column(el, 1).cellTemplate = () => html`<button @click=${() => clicks++}>Mail</button>`;
      await update(el);
      await userEvent.click(rows(el)[1]!.querySelector('button')!);
      await update(el);
      expect([clicks, name(el)]).toEqual([1, null]);
    });
  });

  describe('resizing', () => {
    it('follows the pointer and reports it at the end', async () => {
      const el = await make();
      const events = log(el);
      await drag(el, gripper(el, 0)!, [10, 40], false);
      expect(widths(el)).toEqual([200, 120, 80]);
      expect(events).toEqual([]);
      gripper(el, 0)!.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
      await update(el);
      expect(events).toEqual(['columnresized Name 200']);
      expect(live(el)).toBe('Column Name width: 200 pixels.');
      expect([column(el, 0).width, column(el, 0).actualWidth]).toEqual(['200', 200]);
      // Dragging is not a click on the header.
      expect(sorts(el)[0]).toBe('none');
    });

    it('stays within the limits', async () => {
      const el = await make(NAME.replace('width', 'min-width="100" max-width="180" width') + CITY);
      await drag(el, gripper(el, 0)!, [-100]);
      expect(widths(el)[0]).toBe(100);
      await drag(el, gripper(el, 0)!, [200]);
      expect(widths(el)[0]).toBe(180);
      await drag(el, gripper(el, 1)!, [-500]);
      expect(widths(el)[1]).toBe(20);
    });

    it('is mirrored from right to left', async () => {
      const el = await make(undefined, 'dir="rtl"');
      await drag(el, gripper(el, 0)!, [-40]);
      expect(widths(el)[0]).toBe(200);
    });

    it('goes back with Escape', async () => {
      const el = await make('<win-table-view-column header="A" width="*"></win-table-view-column>' + NAME + '<win-table-view-column header="B" width="*"></win-table-view-column>');
      const before = widths(el);
      const events = log(el);
      await drag(el, gripper(el, 1)!, [50], false);
      expect(widths(el)).not.toEqual(before);
      await keys(el, '{Escape}');
      expect(widths(el)).toEqual(before);
      expect(el.columns.map((c) => c.width)).toEqual(['*', '160', '*']);
      expect(events).toEqual([]);
    });

    it('takes the room from the stars after it, and no more than they have', async () => {
      const star = (header: string) => `<win-table-view-column header="${header}" width="*"></win-table-view-column>`;
      const el = await make(star('A') + star('B') + star('C'));
      await drag(el, gripper(el, 1)!, [50]);
      expect(widths(el)).toEqual([200, 250, 150]);
      await drag(el, gripper(el, 1)!, [900]);
      expect(widths(el)).toEqual([200, 380, 20]);
      // The last one has nothing to trade with.
      expect(gripper(el, 2)).toBe(null);
      expect(part(el, 'body').scrollWidth).toBe(600);
    });

    it('is as wide as the content after a double click', async () => {
      const el = await make();
      const events = log(el);
      await userEvent.dblClick(gripper(el, 0)!);
      await update(el);
      const width = widths(el)[0]!;
      expect(width).toBeLessThan(100);
      expect(column(el, 0).width).toBe('auto');
      expect(events).toEqual([`columnresized Name ${column(el, 0).actualWidth}`]);
      expect(sorts(el)[0]).toBe('none');
    });

    it('goes by the keyboard with Alt', async () => {
      const el = await make();
      const events = log(el);
      heads(el)[0]!.focus();
      await keys(el, '{Alt>}{ArrowRight}{/Alt}');
      expect(widths(el)[0]).toBe(168);
      await keys(el, '{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}');
      expect(widths(el)[0]).toBe(136);
      expect(events).toEqual(['columnresized Name 168', 'columnresized Name 136']);
      expect(focused(el)).toBe('Name');
    });

    it('is turned off for a column or the table', async () => {
      const el = await make(NAME.replace('width', 'no-resize width') + CITY);
      expect([gripper(el, 0), !!gripper(el, 1)]).toEqual([null, true]);
      el.canUserResizeColumns = false;
      await update(el);
      expect(gripper(el, 1)).toBe(null);
    });

    it('says it in another language', async () => {
      const el = await make();
      el.strings = { columnWidth: 'Kolonne {0}: {1} piksler' };
      await drag(el, gripper(el, 1)!, [5]);
      expect(live(el)).toBe('Kolonne City: 125 piksler');
    });
  });

  describe('keyboard', () => {
    const outside = async (attrs = '', items?: unknown[], columns?: string) => {
      const el = await make(columns, attrs, items);
      const before = Object.assign(document.createElement('button'), { textContent: 'before' });
      const after = Object.assign(document.createElement('button'), { textContent: 'after' });
      el.before(before);
      el.after(after);
      return { el, before, after };
    };

    it.skipIf(isWebKit)('is one stop for Tab, at the header', async () => {
      const { el, before, after } = await outside();
      before.focus();
      await keys(el, '{Tab}');
      expect(focused(el)).toBe('Name');
      await keys(el, '{ArrowRight}', '{Tab}');
      expect(document.activeElement).toBe(after);
      await keys(el, '{Shift>}{Tab}{/Shift}');
      expect(focused(el)).toBe('City');
      await keys(el, '{ArrowDown}', '{ArrowDown}', '{Tab}');
      expect(document.activeElement).toBe(after);
      await keys(el, '{Shift>}{Tab}{/Shift}');
      expect(focused(el)).toBe('City');
    });

    it('starts at the rows when the headers do nothing', async () => {
      const { el } = await outside('no-sort no-resize');
      el.focus();
      expect(focused(el)).toBe('Emma');
      expect(all(el, '[tabindex="0"]').length).toBe(1);
    });

    it('goes along the headers that do something', async () => {
      const el = await make(NAME + CITY.replace('binding', 'no-sort no-resize binding') + AGE);
      el.focus();
      await keys(el, '{ArrowRight}');
      expect(focused(el)).toBe('Age');
      await keys(el, '{ArrowRight}');
      expect(focused(el)).toBe('Age');
      await keys(el, '{Home}');
      expect(focused(el)).toBe('Name');
      await keys(el, '{End}');
      expect(focused(el)).toBe('Age');
    });

    it('goes along the headers from right to left', async () => {
      const el = await make(undefined, 'dir="rtl"');
      el.focus();
      await keys(el, '{ArrowLeft}');
      expect(focused(el)).toBe('City');
    });

    it('sorts with Enter and Space', async () => {
      const el = await make();
      el.focus();
      await keys(el, '{Enter}');
      expect(sorts(el)[0]).toBe('ascending');
      await keys(el, ' ');
      expect(sorts(el)[0]).toBe('descending');
      expect(focused(el)).toBe('Name');
    });

    it('goes down to the rows and selects as it goes', async () => {
      const el = await make();
      el.focus();
      await keys(el, '{ArrowDown}');
      expect([focused(el), name(el)]).toEqual(['Emma', 'Emma']);
      await keys(el, '{ArrowDown}');
      expect([focused(el), name(el)]).toEqual(['Liam', 'Liam']);
      await keys(el, '{End}');
      expect(name(el)).toBe('Noah');
      await keys(el, '{Home}');
      expect(name(el)).toBe('Emma');
      await keys(el, '{ArrowUp}');
      expect([focused(el), name(el)]).toEqual(['Name', 'Emma']);
    });

    it('moves without selecting with Ctrl, and Space selects', async () => {
      const el = await make();
      el.focus();
      await keys(el, '{ArrowDown}', '{Control>}{ArrowDown}{/Control}');
      expect([focused(el), name(el)]).toEqual(['Liam', 'Emma']);
      await keys(el, ' ');
      expect(name(el)).toBe('Liam');
      await keys(el, '{Control>} {/Control}');
      expect(name(el)).toBe(null);
    });

    it('goes by pages', async () => {
      const many = Array.from({ length: 60 }, (_, i) => ({ name: `Row ${i}`, age: i }));
      const el = await make(undefined, '', many, 'height: 249px'); // The header and five rows of 41, and a border.
      el.focus();
      await keys(el, '{ArrowDown}', '{PageDown}');
      expect(focused(el)).toBe('Row 4');
      await keys(el, '{PageDown}');
      expect(focused(el)).toBe('Row 8');
      const box = active(el).getBoundingClientRect();
      const body = part(el, 'body').getBoundingClientRect();
      expect(box.bottom).toBeCloseTo(body.bottom, 0);
      await keys(el, '{PageUp}');
      expect(focused(el)).toBe('Row 4');
      await keys(el, '{End}');
      expect(focused(el)).toBe('Row 59');
      expect(active(el).getBoundingClientRect().bottom).toBeCloseTo(body.bottom, 0);
    });

    it('gets to the end of rows that are out of view, whatever their height', async () => {
      const many = Array.from({ length: 200 }, (_, i) => ({ name: `Row ${i}`, age: i }));
      const el = await make(undefined, '', many, 'height: 249px');
      column(el, 2).cellTemplate = (item: { age: number }) => html`<div style="height: ${item.age % 3 ? 20 : 60}px">${item.age}</div>`;
      await update(el);
      const body = part(el, 'body');
      expect(body.scrollWidth).toBe(body.clientWidth);
      el.focus();
      await keys(el, '{ArrowDown}', '{End}');
      const [box, view] = [active(el).getBoundingClientRect(), body.getBoundingClientRect()];
      expect(focused(el)).toBe('Row 199');
      expect(box.bottom).toBeCloseTo(view.bottom, 0);
      await keys(el, '{Home}');
      expect(body.scrollTop).toBe(0);
    });

    it('goes to the controls in a row and back', async () => {
      const el = await make();
      column(el, 1).cellTemplate = () => html`<button>Mail</button><button>Call</button>`;
      await update(el);
      el.focus();
      await keys(el, '{ArrowDown}', '{ArrowRight}');
      expect(active(el).textContent).toBe('Mail');
      await keys(el, '{ArrowRight}');
      expect(active(el).textContent).toBe('Call');
      await keys(el, '{ArrowLeft}', '{ArrowLeft}');
      expect(focused(el)).toBe('Emma');
      await keys(el, '{ArrowRight}', '{Escape}');
      expect(focused(el)).toBe('Emma');
    });

    it('keeps focus on a row that is sorted elsewhere, and on the place of one that is gone', async () => {
      const el = await make();
      el.focus();
      await keys(el, '{ArrowDown}');
      el.sortByColumn(column(el, 0), 'descending');
      await update(el);
      expect(focused(el)).toBe('Emma');
      el.itemsSource = (el.itemsSource as Person[]).slice(1);
      await update(el);
      expect(focused(el)).toBe('Liam');
    });
  });

  describe('accessibility', () => {
    it('is a grid', async () => {
      const el = await make();
      const i = internals(el);
      expect([i.role, i.ariaRowCount, i.ariaColCount]).toEqual(['grid', '5', '3']);
      expect(rows(el)[0]!.getAttribute('aria-rowindex')).toBe('2');
    });

    it.runIf(isChromium)('has the name and the roles for a screen reader', async () => {
      const el = await make();
      const table = await axNode(el);
      expect([table.role, table.name]).toEqual(['grid', 'People']);
      expect(await axNode(heads(el)[0]!)).toMatchObject({ role: 'columnheader', name: 'Name' });
      expect((await axNode(rows(el)[0]!)).role).toBe('row');
      expect((await axNode(rows(el)[0]!.querySelector('.cell')!)).role).toBe('gridcell');
    });

    it('takes no input when it is disabled', async () => {
      const el = await make(undefined, 'disabled');
      expect(internals(el).ariaDisabled).toBe('true');
      expect(all(el, '[tabindex="0"]').length).toBe(0);
      await userEvent.click(rows(el)[0]!, { force: true });
      await userEvent.click(heads(el)[0]!, { force: true });
      await update(el);
      expect([name(el), sorts(el)[0], gripper(el, 0)]).toEqual([null, 'none', null]);
      expect(getComputedStyle(rows(el)[0]!).color).toBe(tokenValue(el, '--win-text-fill-color-disabled', 'color'));
    });
  });
});
