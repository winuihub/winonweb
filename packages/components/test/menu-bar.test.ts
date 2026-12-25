import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinMenuBar, WinMenuBarItem, WinMenuFlyout, WinMenuFlyoutItem, WinMenuFlyoutSubItem } from '../src/index.js';
import { ceilToDevicePixel } from '../src/base/layout-round.js';
import { axNode, cleanup, fixture, internals, isChromium, outerRect, part, rgba, settle, shadow, tokenValue, transitioned, wait } from './helpers.js';

afterEach(async () => {
  for (const item of document.querySelectorAll('win-menu-bar-item')) item.hideMenu();
  cleanup();
  await userEvent.click(document.body, { position: { x: 1, y: 1 } }).catch(() => {});
});

const rect = (el: Element) => el.getBoundingClientRect();

const NOTES = (attributes = '') => `<div style="padding: 60px 40px 400px"><win-menu-bar aria-label="Notes" ${attributes}>
  <win-menu-bar-item id="file" text="File">
    <win-menu-flyout-item value="new">New</win-menu-flyout-item>
    <win-menu-flyout-item value="open">Open...</win-menu-flyout-item>
    <win-menu-flyout-item value="save">Save</win-menu-flyout-item>
    <win-menu-flyout-separator></win-menu-flyout-separator>
    <win-menu-flyout-item value="exit">Exit</win-menu-flyout-item>
  </win-menu-bar-item>
  <win-menu-bar-item id="edit" text="Edit">
    <win-menu-flyout-item value="undo">Undo</win-menu-flyout-item>
    <win-menu-flyout-sub-item text="Paste">
      <win-menu-flyout-item value="plain">As text</win-menu-flyout-item>
    </win-menu-flyout-sub-item>
  </win-menu-bar-item>
  <win-menu-bar-item id="tools" text="Tools" disabled><win-menu-flyout-item>Options</win-menu-flyout-item></win-menu-bar-item>
  <win-menu-bar-item id="help" text="Help"><win-menu-flyout-item value="about">About</win-menu-flyout-item></win-menu-bar-item>
</win-menu-bar><button id="after">After</button></div>`;

const get = (id: string) => document.getElementById(id) as WinMenuBarItem;
const barOf = (root: Element) => root.querySelector('win-menu-bar') as WinMenuBar;
const flyout = (item: Element) => shadow(item, 'win-menu-flyout') as unknown as WinMenuFlyout;
const surface = (item: Element) => part(flyout(item), 'menu');
const button = (item: Element) => part(item, 'base');
const openOnes = (root: Element) => [...root.querySelectorAll('win-menu-bar-item')].filter((i) => getComputedStyle(surface(i)).display !== 'none').map((i) => i.id);
const shows = (root: Element, ...ids: string[]) => vi.waitFor(() => expect(openOnes(root)).toEqual(ids));
/** WebKit's userEvent.click releases at once: what a press alone does needs events. */
const press = (el: Element, pointerType = 'mouse') => {
  const at = { bubbles: true, composed: true, cancelable: true, pointerType, button: 0 };
  el.dispatchEvent(new PointerEvent('pointerdown', at));
  const down = new MouseEvent('mousedown', at);
  el.dispatchEvent(down);
  return down;
};
const key = (el: Element, name: string, more: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent('keydown', { key: name, bubbles: true, composed: true, cancelable: true, ...more });
  el.dispatchEvent(e);
  return e;
};

describe('win-menu-bar', () => {
  it('is a menu bar of menu items, each with a menu', async () => {
    const root = await fixture(NOTES());
    const bar = barOf(root);
    expect(internals(bar).role).toBe('menubar');
    expect(internals(bar).ariaOrientation).toBe('horizontal');
    expect(bar.items.map((i) => i.text)).toEqual(['File', 'Edit', 'Tools', 'Help']);
    const file = get('file');
    expect(internals(file).role).toBe('menuitem');
    expect(internals(file).ariaHasPopup).toBe('menu');
    expect(internals(file).ariaExpanded).toBe('false');
    expect(internals(get('tools')).ariaDisabled).toBe('true');
    await userEvent.click(button(file));
    await shows(root, 'file');
    expect(internals(file).ariaExpanded).toBe('true');
    expect(surface(file).getAttribute('aria-label')).toBe('File');
    if (isChromium) {
      // Not with the commands of the open menu in its name.
      expect(await axNode(file)).toMatchObject({ role: 'menuitem', name: 'File' });
      expect(await axNode(surface(file))).toMatchObject({ role: 'menu', name: 'File' });
      expect(await axNode(bar)).toMatchObject({ role: 'menubar', name: 'Notes' });
    }
  });

  it('is 40 tall and as wide as its place; items 32 tall, 4 from each side, with 10 beside the text', async () => {
    const root = await fixture(NOTES());
    await document.fonts.ready;
    await wait(80);
    const bar = barOf(root);
    expect(rect(bar).height).toBe(40);
    expect(rect(bar).width).toBe(rect(root).width - 80);
    let x = rect(bar).left;
    for (const item of bar.items) {
      const box = rect(item);
      expect(box.left).toBeCloseTo(x + 4, 2);
      expect([box.top - rect(bar).top, box.height]).toEqual([4, 32]);
      const label = part(item, 'label');
      const width = rect(label).width;
      expect(width).toBe(ceilToDevicePixel(width));
      expect(rect(label).left - box.left).toBeCloseTo(10, 2);
      expect(box.right - rect(label).right).toBeCloseTo(10, 2);
      x = box.right + 4;
    }
    // Items are as tall as the bar leaves them.
    bar.style.height = '48px';
    expect(rect(get('file')).height).toBe(40);
  });

  it('colors: pointer over, pressed, open and disabled', async () => {
    const root = await fixture(NOTES());
    const file = get('file');
    const color = (item: Element) => rgba(getComputedStyle(button(item)).backgroundColor);
    const token = (name: string) => rgba(tokenValue(file, `--win-${name}`));
    expect(color(file)).toEqual(token('subtle-fill-color-transparent'));
    await userEvent.hover(button(file));
    expect(color(file)).toEqual(token('subtle-fill-color-secondary'));
    await userEvent.hover(get('after'));
    file.showMenu();
    await shows(root, 'file');
    expect(color(file)).toEqual(token('subtle-fill-color-tertiary'));
    // The menu is in the item: the pointer over it is not over the button.
    await userEvent.hover(file.querySelector('win-menu-flyout-item')!);
    await transitioned();
    expect(color(file)).toEqual(token('subtle-fill-color-tertiary'));
    expect(rgba(getComputedStyle(button(get('tools'))).color)).toEqual(rgba(tokenValue(file, '--win-text-fill-color-disabled', 'color')));
    expect(rgba(getComputedStyle(button(file)).color)).toEqual(rgba(tokenValue(file, '--win-text-fill-color-primary', 'color')));
  });

  it("can be restyled by WinUI's names", async () => {
    const root = await fixture(NOTES('style="--win-menu-bar-background: rgb(1, 2, 3); --win-menu-bar-item-foreground: rgb(4, 5, 6)"'));
    expect(rgba(getComputedStyle(barOf(root)).backgroundColor)).toEqual([1, 2, 3, 1]);
    expect(rgba(getComputedStyle(button(get('file'))).color)).toEqual([4, 5, 6, 1]);
  });

  it('a press opens the menu, flush under the item and with their left edges aligned', async () => {
    const root = await fixture(NOTES());
    const file = get('file');
    const down = press(button(file));
    await shows(root, 'file');
    // The press does not take the focus from the menu.
    expect(down.defaultPrevented).toBe(true);
    const item = rect(file);
    const menu = outerRect(surface(file));
    expect(menu.top).toBeCloseTo(item.bottom, 0);
    expect(Math.abs(menu.left - item.left)).toBeLessThanOrEqual(0.5);
    expect(menu.width).toBe(98);
    expect(flyout(file).items.length).toBe(4);
  });

  it('a touch opens the menu with the wide padding, and another item closes it and opens its own', async () => {
    const root = await fixture(NOTES());
    press(button(get('file')), 'touch');
    await shows(root, 'file');
    expect(outerRect(surface(get('file'))).height).toBe(169);
    press(button(get('edit')), 'touch');
    await shows(root, 'edit');
  });

  it('a click on the open item closes its menu, and one outside too', async () => {
    const root = await fixture(NOTES());
    const file = get('file');
    await userEvent.click(button(file));
    await shows(root, 'file');
    await userEvent.click(button(file));
    await wait(50);
    expect(openOnes(root)).toEqual([]);
    await userEvent.click(button(file));
    await shows(root, 'file');
    await userEvent.click(root, { position: { x: 5, y: 5 } });
    await shows(root);
    expect(internals(file).ariaExpanded).toBe('false');
  });

  it('the pointer opens the menus it comes to, but only while one is open', async () => {
    const root = await fixture(NOTES());
    await userEvent.hover(button(get('edit')));
    await wait(50);
    expect(openOnes(root)).toEqual([]);
    await userEvent.click(button(get('file')));
    await shows(root, 'file');
    await userEvent.hover(button(get('edit')));
    await shows(root, 'edit');
    // Disabled: the open menu stays.
    await userEvent.hover(button(get('tools')), { force: true });
    await wait(50);
    expect(openOnes(root)).toEqual(['edit']);
    await userEvent.hover(button(get('help')));
    await shows(root, 'help');
    // Focus goes back to the item whose menu closes.
    await userEvent.keyboard('{Escape}');
    await shows(root);
    expect(document.activeElement).toBe(get('help'));
  });

  it('choosing a command closes the menu, and its click comes through the bar', async () => {
    const root = await fixture(NOTES());
    const chosen: unknown[] = [];
    barOf(root).addEventListener('click', (e) => chosen.push((e.target as WinMenuFlyoutItem).value));
    await userEvent.click(button(get('file')));
    await shows(root, 'file');
    await userEvent.click(root.querySelector('[value="save"]')!);
    await shows(root);
    expect(chosen.at(-1)).toBe('save');
    expect(document.activeElement).toBe(get('file'));
  });

  it('is one stop for Tab, at the item that had the focus last', async () => {
    const root = await fixture(NOTES());
    const bar = barOf(root);
    expect(bar.items.map((i) => i.getAttribute('tabindex'))).toEqual(['0', '-1', null, '-1']);
    bar.focus();
    expect(document.activeElement).toBe(get('file'));
    await userEvent.keyboard('{ArrowRight}');
    await settle(root);
    expect(document.activeElement).toBe(get('edit'));
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(get('after'));
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(get('edit'));
  });

  it('Left and Right go around and skip what is disabled; Home and End go to the ends', async () => {
    const root = await fixture(NOTES());
    barOf(root).focus();
    const go = (name: string) => {
      key(document.activeElement!, name);
      return document.activeElement!.id;
    };
    expect(['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].map(go)).toEqual(['edit', 'help', 'file', 'help', 'file', 'help']);
    expect(openOnes(root)).toEqual([]);
    root.dir = 'rtl';
    expect(['ArrowLeft', 'ArrowLeft', 'ArrowRight'].map(go)).toEqual(['file', 'edit', 'file']);
  });

  it.each(['ArrowDown', 'Enter', ' '])('%j opens the menu at its first command', async (name) => {
    const root = await fixture(NOTES());
    const file = get('file');
    file.focus();
    expect(key(file, name).defaultPrevented).toBe(true);
    await shows(root, 'file');
    expect(document.activeElement).toBe(root.querySelector('[value="new"]'));
    // The key is still down: that does not choose the command.
    if (name !== 'ArrowDown') {
      expect(key(document.activeElement!, name, { repeat: true }).defaultPrevented).toBe(true);
      await wait(50);
      expect(openOnes(root)).toEqual(['file']);
    }
    await userEvent.keyboard('{Escape}');
    await shows(root);
    expect(document.activeElement).toBe(file);
  });

  it('Left and Right in a menu open the one beside it, except where they are for a sub-menu', async () => {
    const root = await fixture(NOTES());
    get('file').focus();
    await userEvent.keyboard('{ArrowDown}');
    await shows(root, 'file');
    await userEvent.keyboard('{ArrowRight}');
    await shows(root, 'edit');
    expect(document.activeElement).toBe(root.querySelector('[value="undo"]'));
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    const paste = root.querySelector('win-menu-flyout-sub-item') as WinMenuFlyoutSubItem;
    await vi.waitFor(() => expect(paste.subMenuOpen).toBe(true));
    expect(document.activeElement).toBe(root.querySelector('[value="plain"]'));
    await userEvent.keyboard('{ArrowLeft}');
    expect(paste.subMenuOpen).toBe(false);
    expect(openOnes(root)).toEqual(['edit']);
    // From the sub-menu's last command on to the next menu.
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await shows(root, 'help');
    await userEvent.keyboard('{ArrowRight}');
    await shows(root, 'file');
    await userEvent.keyboard('{ArrowLeft}');
    await shows(root, 'help');
  });

  it('Tab in a menu closes it and moves on', async () => {
    const root = await fixture(NOTES());
    get('file').focus();
    await userEvent.keyboard('{Enter}');
    await shows(root, 'file');
    await userEvent.keyboard('{Tab}');
    await shows(root);
  });

  it('opens nothing without commands, or while the item or the bar is disabled', async () => {
    const root = await fixture(NOTES());
    get('help').replaceChildren();
    for (const id of ['help', 'tools']) {
      get(id).showMenu();
      await wait(20);
    }
    expect(openOnes(root)).toEqual([]);
    get('file').showMenu();
    await shows(root, 'file');
    barOf(root).disabled = true;
    await shows(root);
    expect(barOf(root).items.every((i) => !i.hasAttribute('tabindex') && i.isDisabled)).toBe(true);
    press(button(get('file')));
    await wait(50);
    expect(openOnes(root)).toEqual([]);
  });

  it('right to left: items from the right, and the menu at the right edge of its item', async () => {
    const root = await fixture(NOTES('dir="rtl"'));
    const [file, edit] = [get('file'), get('edit')];
    expect(rect(barOf(root)).right - rect(file).right).toBeCloseTo(4, 2);
    expect(rect(edit).right).toBeLessThan(rect(file).left);
    edit.showMenu();
    await shows(root, 'edit');
    expect(Math.abs(outerRect(surface(edit)).right - rect(edit).right)).toBeLessThanOrEqual(0.5);
  });
});
