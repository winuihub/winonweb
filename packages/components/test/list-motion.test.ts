import { afterEach, describe, expect, it } from 'vitest';
import type { WinListView } from '../src/index.js';
import { cleanup, fixture, nextFrame, part, settle, wait } from './helpers.js';

afterEach(cleanup);

const item = (text: string, attrs = '') => `<win-list-view-item ${attrs}>${text}</win-list-view-item>`;
const FOUR = ['One', 'Two', 'Three', 'Four'].map((t) => item(t)).join('');

async function make(body = FOUR, attrs = ''): Promise<WinListView> {
  const el = await fixture<WinListView>(`<win-list-view aria-label="Things" ${attrs}>${body}</win-list-view>`);
  el.style.width = '240px';
  // The list looks where its rows are after they are drawn.
  for (let i = 0; i < 3; i++) await nextFrame();
  return el;
}
function create(text: string): HTMLElement {
  const row = document.createElement('win-list-view-item');
  row.textContent = text;
  return row;
}
/** Until the list has seen a change. The animations wait where they are. */
async function changed(el: WinListView): Promise<void> {
  await Promise.resolve();
  await settle(el.parentElement!);
  await settle(el.parentElement!);
  for (const a of el.getAnimations({ subtree: true })) a.pause();
}
/** Show all animations of the list at a time since the change. */
const at = (el: WinListView, ms: number) => {
  for (const a of el.getAnimations({ subtree: true })) a.currentTime = ms;
};
const row = (el: WinListView, text: string) => el.items.find((i) => i.textContent === text)!;
const top = (el: WinListView, text: string) =>
  Math.round((row(el, text).getBoundingClientRect().top - el.getBoundingClientRect().top) * 10) / 10;
const look = (el: Element) => {
  const { opacity, scale } = getComputedStyle(el);
  return [Number(Number(opacity).toFixed(2)), Number(Number(scale === 'none' ? 1 : scale).toFixed(3))];
};
const copies = (el: WinListView) => [...el.children].filter((c) => c.slot === 'win-leaving') as HTMLElement[];
const moving = (el: WinListView) => el.getAnimations({ subtree: true }).filter((a) => a.playState !== 'finished').length > 0;

describe('win-list-view, when its items change', () => {
  it('moves the others for 400 ms when an item is added, then fades it in', async () => {
    const el = await make();
    row(el, 'One').after(create('New'));
    await changed(el);
    at(el, 0);
    expect(['One', 'New', 'Two', 'Four'].map((t) => top(el, t))).toEqual([0, 42, 40, 120]);
    expect(look(row(el, 'New'))).toEqual([0, 0.9]);
    at(el, 60);
    expect(top(el, 'Two')).toBeGreaterThan(50);
    expect(top(el, 'Two')).toBeLessThan(79);
    at(el, 400);
    expect(['Two', 'Three', 'Four'].map((t) => top(el, t))).toEqual([80, 120, 160]);
    at(el, 466);
    expect(look(row(el, 'New'))).toEqual([0, 0.9]);
    at(el, 466 + 166.5);
    expect(look(row(el, 'New'))[0]).toBe(0.5);
    at(el, 799);
    expect(look(row(el, 'New'))).toEqual([1, 1]);
  });

  it('fades an item out for 100 ms when it is removed, and moves the others from 220 ms on', async () => {
    const el = await make();
    row(el, 'Two').remove();
    await changed(el);
    expect(el.items.map((i) => i.textContent)).toEqual(['One', 'Three', 'Four']);
    const [copy] = copies(el);
    expect(copy.textContent).toBe('Two');
    expect([copy.inert, copy.getAttribute('aria-hidden')]).toEqual([true, 'true']);
    at(el, 0);
    expect(copy.getBoundingClientRect().top - el.getBoundingClientRect().top).toBe(40);
    expect([copy.offsetWidth, copy.offsetHeight]).toEqual([240, 40]);
    at(el, 50);
    expect(look(copy)[0]).toBe(0.5);
    expect(look(copy)[1]).toBeLessThan(0.95);
    expect(['Three', 'Four'].map((t) => top(el, t))).toEqual([80, 120]);
    at(el, 220);
    expect(['Three', 'Four'].map((t) => top(el, t))).toEqual([80, 120]);
    at(el, 300);
    expect(top(el, 'Three')).toBeLessThan(60);
    at(el, 553);
    expect(['Three', 'Four'].map((t) => top(el, t))).toEqual([40, 80]);
  });

  it('lets a selected item go as it looked', async () => {
    const el = await make();
    el.selectedIndex = 1;
    await settle(el.parentElement!);
    row(el, 'Two').remove();
    await changed(el);
    expect(getComputedStyle(part(copies(el)[0], 'indicator')).display).not.toBe('none');
    expect(copies(el)[0].matches(':state(indicator)')).toBe(true);
    expect(el.selectedItems).toEqual([]);
  });

  it('shows the last items below the end of a list that got shorter, without a scroll bar', async () => {
    const el = await make();
    row(el, 'Two').remove();
    await changed(el);
    at(el, 100);
    const scroller = part(el, 'scroller');
    expect(el.offsetHeight).toBe(120);
    expect(getComputedStyle(scroller).overflowY).toBe('visible');
    expect(scroller.clientWidth).toBe(240);
    for (const a of el.getAnimations({ subtree: true })) a.finish();
    await wait(50);
    expect(getComputedStyle(scroller).overflowY).toBe('auto');
  });

  it('is done with everything afterwards', async () => {
    const el = await make();
    row(el, 'Two').remove();
    row(el, 'Three').after(create('New'));
    await wait(1300);
    expect(copies(el)).toEqual([]);
    expect(moving(el)).toBe(false);
    expect(['One', 'Three', 'New', 'Four'].map((t) => top(el, t))).toEqual([0, 40, 80, 120]);
  });

  it('takes away, moves and adds one after the other, for changes of one frame', async () => {
    const el = await make();
    row(el, 'One').remove();
    await changed(el);
    row(el, 'Three').after(create('New'));
    await changed(el);
    expect(copies(el).length).toBe(1);
    at(el, 220);
    expect(['Two', 'Three', 'Four'].map((t) => top(el, t))).toEqual([40, 80, 120]);
    at(el, 766);
    expect(look(row(el, 'New'))).toEqual([0, 0.9]);
    expect(['Two', 'Three', 'Four'].map((t) => top(el, t))).toEqual([0, 40, 120]);
    at(el, 1099);
    expect(look(row(el, 'New'))).toEqual([1, 1]);
  });

  it('moves all of them when their order changes', async () => {
    const el = await make();
    el.append(row(el, 'One'));
    await changed(el);
    at(el, 0);
    expect(['One', 'Two', 'Three', 'Four'].map((t) => top(el, t))).toEqual([0, 40, 80, 120]);
    expect(copies(el)).toEqual([]);
    at(el, 400);
    expect(['One', 'Two', 'Three', 'Four'].map((t) => top(el, t))).toEqual([120, 0, 40, 80]);
  });

  it('shows a change at once that comes less than a second after another', async () => {
    const el = await make();
    row(el, 'One').after(create('New'));
    await changed(el);
    await nextFrame();
    await nextFrame();
    row(el, 'One').after(create('Newer'));
    await changed(el);
    expect(moving(el)).toBe(false);
    expect(['One', 'Newer', 'New', 'Two'].map((t) => top(el, t))).toEqual([0, 40, 80, 120]);
    expect(look(row(el, 'New'))).toEqual([1, 1]);
  });

  it('shows a list at once that is filled, or gets other items altogether', async () => {
    const empty = await make('');
    empty.append(create('One'), create('Two'));
    await changed(empty);
    expect(moving(empty)).toBe(false);

    const el = await make();
    el.replaceChildren(create('Five'), create('Six'));
    await changed(el);
    expect(moving(el)).toBe(false);
    expect(copies(el)).toEqual([]);
  });

  it('does not move with no-item-transitions', async () => {
    const el = await make(FOUR, 'no-item-transitions');
    expect(el.itemTransitions).toBe(false);
    row(el, 'Two').remove();
    await changed(el);
    expect(moving(el)).toBe(false);
    expect(copies(el)).toEqual([]);
    expect(top(el, 'Three')).toBe(40);
  });

  it('moves a group with its header and its items', async () => {
    const group = (name: string, ...items: string[]) =>
      `<win-list-view-group header="${name}">${items.map((t) => item(t)).join('')}</win-list-view-group>`;
    const el = await make(group('A', 'One', 'Two') + group('B', 'Three', 'Four'));
    const before = ['One', 'Two', 'Three', 'Four'].map((t) => top(el, t));
    row(el, 'One').remove();
    await changed(el);
    at(el, 0);
    expect(['Two', 'Three', 'Four'].map((t) => top(el, t))).toEqual(before.slice(1));
    expect(copies(el)[0].getBoundingClientRect().top - el.getBoundingClientRect().top).toBeCloseTo(before[0], 1);
    at(el, 553);
    expect(['Two', 'Three', 'Four'].map((t) => top(el, t))).toEqual(before.slice(1).map((y) => y - 40));
  });

  it('moves only what is in view, from where it was on the screen', async () => {
    const el = await make(Array.from({ length: 200 }, (_, i) => item(`Item ${i}`)).join(''));
    el.style.height = '200px';
    const scroller = part(el, 'scroller');
    scroller.scrollTop = 100000;
    await nextFrame();
    await nextFrame();
    const before = top(el, 'Item 198');
    row(el, 'Item 199').remove();
    await changed(el);
    expect(el.getAnimations({ subtree: true }).length).toBeLessThan(12);
    at(el, 0);
    // The list cannot stay scrolled as far as it was, so the rest comes down.
    expect(top(el, 'Item 198')).toBeCloseTo(before, 0);
    at(el, 553);
    expect(top(el, 'Item 198')).toBeCloseTo(before + 40, 0);
  });

  it('starts from what was on the screen when an item comes in above it', async () => {
    const el = await make(Array.from({ length: 200 }, (_, i) => item(`Item ${i}`)).join(''));
    el.style.height = '200px';
    part(el, 'scroller').scrollTop = 4000;
    await nextFrame();
    await nextFrame();
    const before = top(el, 'Item 102');
    row(el, 'Item 0').before(create('New'));
    await changed(el);
    at(el, 0);
    expect(top(el, 'Item 102')).toBeCloseTo(before, 0);
    await nextFrame();
    expect(top(el, 'Item 102')).toBeCloseTo(before, 0);
  });

  it('copies no ids, names or media for what fades out', async () => {
    const el = await make(item('<label id="a"><input type="radio" name="r" checked>One</label>') + item('<video></video>') + item('Two'));
    el.items[0].id = 'first';
    el.items[0].remove();
    el.items[0].remove();
    await changed(el);
    expect(copies(el).length).toBe(1);
    expect(copies(el)[0].outerHTML).not.toMatch(/ (id|name)=/);
  });
});
