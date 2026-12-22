import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinMenuFlyout, WinMenuFlyoutItem, WinMenuFlyoutSubItem } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, outerRect, part, rgba, ringColor, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(async () => {
  for (const m of document.querySelectorAll('win-menu-flyout')) m.hide();
  cleanup();
  // Park the pointer so the next test's hover state starts clean.
  await userEvent.click(document.body, { position: { x: 1, y: 1 } }).catch(() => {});
});

const rect = (el: Element) => el.getBoundingClientRect();
const menuOf = (root: HTMLElement) => root.querySelector('win-menu-flyout') as WinMenuFlyout;
const surface = (m: Element) => part(m, 'menu');
const isShown = (m: Element) => getComputedStyle(surface(m)).display !== 'none';
const itemsOf = (m: WinMenuFlyout) => m.items as WinMenuFlyoutItem[];
const deepActive = (): Element | null => {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
};
/** The menu element that has focus (an item, or the menu's own surface). */
const focusedItem = () => document.activeElement;

/** The Gallery's Options menu: Reset, a separator, two checked toggles. */
const OPTIONS = `<div style="padding: 200px 300px">
  <win-button id="opts">Options</win-button>
  <win-menu-flyout anchor="opts" label="Options">
    <win-menu-flyout-item>Reset</win-menu-flyout-item>
    <win-menu-flyout-separator></win-menu-flyout-separator>
    <win-menu-flyout-item type="toggle" checked>Repeat</win-menu-flyout-item>
    <win-menu-flyout-item type="toggle" checked>Shuffle</win-menu-flyout-item>
  </win-menu-flyout>
</div>`;

/** The Gallery's cascading menu. */
const CASCADE = `<div style="padding: 200px 300px">
  <win-button id="file">File Options</win-button>
  <win-menu-flyout anchor="file">
    <win-menu-flyout-item>Open</win-menu-flyout-item>
    <win-menu-flyout-sub-item text="Send to">
      <win-menu-flyout-item>Bluetooth</win-menu-flyout-item>
      <win-menu-flyout-item>Desktop (shortcut)</win-menu-flyout-item>
      <win-menu-flyout-sub-item text="Compressed file">
        <win-menu-flyout-item>Compress and email</win-menu-flyout-item>
        <win-menu-flyout-item>Compress to .7z</win-menu-flyout-item>
      </win-menu-flyout-sub-item>
    </win-menu-flyout-sub-item>
  </win-menu-flyout>
</div>`;

async function openByClick(root: HTMLElement): Promise<WinMenuFlyout> {
  const menu = menuOf(root);
  await userEvent.click(root.querySelector('win-button')!);
  await settle(root);
  await vi.waitFor(() => expect(isShown(menu)).toBe(true));
  return menu;
}

/** Open as a touch opening would: WinUI's wide padding. */
async function openByTouch(root: HTMLElement): Promise<WinMenuFlyout> {
  const menu = menuOf(root);
  window.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' }));
  menu.showAt(root.querySelector('win-button'));
  await settle(root);
  await vi.waitFor(() => expect(isShown(menu)).toBe(true));
  return menu;
}

describe('win-menu-flyout', () => {
  it('is a menu of menuitems, checkbox items and separators; the anchor says it has a menu', async () => {
    const root = await fixture(OPTIONS);
    const menu = menuOf(root);
    const anchor = root.querySelector('win-button')!;
    expect(surface(menu).getAttribute('role')).toBe('menu');
    expect(surface(menu).getAttribute('aria-label')).toBe('Options');
    expect(anchor.getAttribute('aria-haspopup')).toBe('menu');
    expect(anchor.getAttribute('aria-expanded')).toBe('false');
    const [reset, repeat] = itemsOf(menu);
    expect(internals(reset).role).toBe('menuitem');
    expect(internals(repeat).role).toBe('menuitemcheckbox');
    expect(internals(repeat).ariaChecked).toBe('true');
    expect(internals(root.querySelector('win-menu-flyout-separator')!).role).toBe('separator');
    expect(isShown(menu)).toBe(false);
    await openByClick(root);
    expect(anchor.getAttribute('aria-expanded')).toBe('true');
    if (isChromium) {
      const ax = await axNode(repeat);
      expect(ax.role).toBe('menuitemcheckbox');
      expect(ax.name).toBe('Repeat');
      expect(ax.props.checked).toBe('true');
    }
  });

  it('touch opening: 40px rows, 3px separator, 129px tall as in the Gallery; centred 4px above the button', async () => {
    const root = await fixture(OPTIONS);
    const menu = await openByTouch(root);
    const box = outerRect(surface(menu));
    const rows = itemsOf(menu).map((i) => rect(i).height);
    expect(rows).toEqual([40, 40, 40]);
    expect(rect(root.querySelector('win-menu-flyout-separator')!).height).toBe(3);
    // 1 border + 2 padding, three rows, the separator, 2 padding + 1 border.
    expect(box.height).toBe(129);
    const button = rect(root.querySelector('win-button')!);
    expect(button.top - box.bottom).toBe(4);
    expect(Math.abs(box.left + box.width / 2 - (button.left + button.width / 2))).toBeLessThan(0.51);
    // CornerRadius 8 on the centre of the border: 7.5 inside. The border is a ring of the shadow,
    // so that the shadow shows through it.
    expect(getComputedStyle(surface(menu)).borderTopLeftRadius).toBe('7.5px');
    expect(getComputedStyle(surface(menu)).borderTopWidth).toBe('0px');
    expect(ringColor(surface(menu))).toEqual(rgba(tokenValue(menu, '--win-surface-stroke-color-flyout')));
  });

  it('mouse opening: narrow 32px rows; the menu surface takes focus', async () => {
    const root = await fixture(OPTIONS);
    const menu = await openByClick(root);
    expect(itemsOf(menu).map((i) => rect(i).height)).toEqual([32, 32, 32]);
    expect(outerRect(surface(menu)).height).toBe(105);
    expect(menu.matches(':state(narrow)')).toBe(true);
    expect(deepActive()).toBe(surface(menu));
  });

  it('is as wide as its widest item plus margins; 96 at least', async () => {
    const root = await fixture(OPTIONS);
    const menu = await openByClick(root);
    const box = outerRect(surface(menu));
    const widest = Math.max(...itemsOf(menu).map((i) => rect(part(i, 'base')).width));
    expect(box.width).toBeCloseTo(widest + 8 + 2, 1);
    expect(box.width).toBeGreaterThanOrEqual(96);
    // Gallery: 103 DIP for this menu.
    expect(Math.abs(box.width - 103)).toBeLessThan(1.5);
  });

  it('columns: text 11px in, after a 28px check column, then a 28px icon column', async () => {
    const root = await fixture(`<div>
      <win-button id="a">A</win-button>
      <win-menu-flyout anchor="a"><win-menu-flyout-item>Plain</win-menu-flyout-item></win-menu-flyout>
      <win-button id="b">B</win-button>
      <win-menu-flyout anchor="b">
        <win-menu-flyout-item>Plain</win-menu-flyout-item>
        <win-menu-flyout-item type="toggle" checked>Toggle</win-menu-flyout-item>
      </win-menu-flyout>
      <win-button id="c">C</win-button>
      <win-menu-flyout anchor="c">
        <win-menu-flyout-item icon="&#xE8C6;">Cut</win-menu-flyout-item>
        <win-menu-flyout-item type="toggle">Toggle</win-menu-flyout-item>
      </win-menu-flyout>
    </div>`);
    const textOffset = (item: Element) => rect(part(item, 'label')).left - rect(part(item, 'base')).left;
    const [a, b, c] = [...root.querySelectorAll('win-menu-flyout')] as WinMenuFlyout[];
    // One menu at a time: opening another takes focus, which closes the first.
    const show = async (m: WinMenuFlyout) => {
      m.showAt(m.previousElementSibling);
      await settle(root);
    };
    await show(a);
    expect(textOffset(a.items[0])).toBe(11);
    await show(b);
    expect(a.open).toBe(false);
    expect(textOffset(b.items[0])).toBe(39);
    expect(textOffset(b.items[1])).toBe(39);
    const check = rect(part(b.items[1], 'check'));
    expect([check.width, check.left - rect(part(b.items[1], 'base')).left]).toEqual([12, 11]);
    await show(c);
    expect(textOffset(c.items[0])).toBe(67);
    const icon = rect(part(c.items[0], 'icon'));
    expect([icon.width, icon.height]).toEqual([16, 16]);
    expect(icon.left - rect(part(c.items[0], 'base')).left).toBe(39);
    // An unchecked toggle keeps its column but draws no check.
    expect(getComputedStyle(part(c.items[1], 'check')).opacity).toBe('0');
  });

  it('accelerators: caption text, one column as wide as the widest, 24px from the label', async () => {
    const root = await fixture(`<div>
      <win-button id="e">Edit</win-button>
      <win-menu-flyout anchor="e">
        <win-menu-flyout-item accelerator="Ctrl+X">Cut</win-menu-flyout-item>
        <win-menu-flyout-item accelerator="Delete">Delete everything</win-menu-flyout-item>
        <win-menu-flyout-item>Select</win-menu-flyout-item>
      </win-menu-flyout>
    </div>`);
    const menu = await openByClick(root);
    const [cut, del, select] = itemsOf(menu);
    const accCut = rect(part(cut, 'accelerator'));
    const accDel = rect(part(del, 'accelerator'));
    expect(accCut.width).toBe(accDel.width);
    expect(accCut.right).toBe(accDel.right);
    expect(accDel.left - rect(part(del, 'label')).right).toBeGreaterThanOrEqual(24);
    expect(getComputedStyle(part(cut, 'accelerator')).fontSize).toBe('12px');
    expect(rgba(getComputedStyle(part(cut, 'accelerator')).color)).toEqual(
      rgba(tokenValue(menu, '--win-text-fill-color-secondary', 'color')),
    );
    expect(getComputedStyle(part(select, 'accelerator')).display).toBe('none');
    expect(internals(cut).ariaKeyShortcuts).toBe('Control+X');
  });

  it('hover fills an item with SubtleFillColorSecondary; disabled text is TextFillColorDisabled', async () => {
    const root = await fixture(`<div style="padding: 200px">
      <win-button id="h">Menu</win-button>
      <win-menu-flyout anchor="h">
        <win-menu-flyout-item>One</win-menu-flyout-item>
        <win-menu-flyout-item disabled>Two</win-menu-flyout-item>
      </win-menu-flyout>
    </div>`);
    const menu = await openByClick(root);
    const [one, two] = itemsOf(menu);
    await userEvent.hover(one);
    await vi.waitFor(() =>
      expect(rgba(getComputedStyle(part(one, 'base')).backgroundColor)).toEqual(
        rgba(tokenValue(menu, '--win-subtle-fill-color-secondary')),
      ),
    );
    expect(rgba(getComputedStyle(part(two, 'label')).color)).toEqual(
      rgba(tokenValue(menu, '--win-text-fill-color-disabled', 'color')),
    );
    expect(internals(two).ariaDisabled).toBe('true');
  });

  it('choosing an item closes the menu, fires click, and returns focus to the anchor', async () => {
    const root = await fixture(OPTIONS);
    const menu = await openByClick(root);
    const reset = itemsOf(menu)[0];
    const clicked = vi.fn();
    reset.addEventListener('click', clicked);
    const closed = vi.fn();
    menu.addEventListener('close', closed);
    await userEvent.click(reset);
    await settle(root);
    expect(clicked).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledOnce();
    expect(menu.open).toBe(false);
    expect(isShown(menu)).toBe(false);
    expect(document.activeElement).toBe(root.querySelector('win-button'));
  });

  it('a toggle item flips and fires change; a disabled item does nothing', async () => {
    const root = await fixture(OPTIONS);
    let menu = await openByClick(root);
    const repeat = itemsOf(menu)[1];
    const changed = vi.fn();
    repeat.addEventListener('change', changed);
    await userEvent.click(repeat);
    expect(repeat.checked).toBe(false);
    expect(changed).toHaveBeenCalledOnce();
    expect(internals(repeat).ariaChecked).toBe('false');

    menu = await openByClick(root);
    repeat.disabled = true;
    await settle(root);
    const clicked = vi.fn();
    repeat.addEventListener('click', clicked);
    repeat.click();
    expect(clicked).not.toHaveBeenCalled();
    expect(repeat.checked).toBe(false);
    expect(menu.open).toBe(true);
  });

  it('radio items: one checked per group, scoped to the menu', async () => {
    const root = await fixture(`<div>
      <win-button id="s">Sort</win-button>
      <win-menu-flyout anchor="s">
        <win-menu-flyout-item type="radio" group="by" checked>Rating</win-menu-flyout-item>
        <win-menu-flyout-item type="radio" group="by">Match</win-menu-flyout-item>
        <win-menu-flyout-separator></win-menu-flyout-separator>
        <win-menu-flyout-item type="radio" group="order" checked>Ascending</win-menu-flyout-item>
        <win-menu-flyout-item type="radio" group="order">Descending</win-menu-flyout-item>
      </win-menu-flyout>
    </div>`);
    const menu = await openByClick(root);
    const [rating, match, asc] = itemsOf(menu);
    expect(internals(match).role).toBe('menuitemradio');
    await userEvent.click(match);
    expect([rating.checked, match.checked, asc.checked]).toEqual([false, true, true]);
    await openByClick(root);
    await userEvent.click(match); // re-choosing a checked radio keeps it checked
    expect(match.checked).toBe(true);
    expect(shadow(match, '.check').textContent).toBe('');
  });

  it('keyboard: Enter on the anchor opens with the first item focused; arrows wrap and skip disabled', async () => {
    const root = await fixture(`<div style="padding: 200px">
      <win-button id="k">Menu</win-button>
      <win-menu-flyout anchor="k">
        <win-menu-flyout-item>One</win-menu-flyout-item>
        <win-menu-flyout-item disabled>Two</win-menu-flyout-item>
        <win-menu-flyout-item>Three</win-menu-flyout-item>
        <win-menu-flyout-item>Four</win-menu-flyout-item>
      </win-menu-flyout>
    </div>`);
    const menu = menuOf(root);
    const anchor = root.querySelector('win-button')!;
    const [one, , three, four] = itemsOf(menu);
    anchor.focus();
    await userEvent.keyboard('{Enter}');
    await settle(root);
    await vi.waitFor(() => expect(focusedItem()).toBe(one));
    expect(menu.matches(':state(narrow)')).toBe(true);
    await userEvent.keyboard('{ArrowDown}');
    expect(focusedItem()).toBe(three);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(focusedItem()).toBe(one);
    await userEvent.keyboard('{ArrowUp}');
    expect(focusedItem()).toBe(four);
    await userEvent.keyboard('{Home}');
    expect(focusedItem()).toBe(one);
    await userEvent.keyboard('{End}');
    expect(focusedItem()).toBe(four);
    await userEvent.keyboard('{Escape}');
    await settle(root);
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(anchor);
  });

  it('keyboard: from a pointer opening, Down focuses the first item and Up the last', async () => {
    const root = await fixture(OPTIONS);
    const menu = await openByClick(root);
    await userEvent.keyboard('{ArrowUp}');
    expect(focusedItem()).toBe(itemsOf(menu)[2]);
    await userEvent.click(root.querySelector('win-button')!); // closes
    await settle(root);
    expect(menu.open).toBe(false);
    await openByClick(root);
    await userEvent.keyboard('{ArrowDown}');
    expect(focusedItem()).toBe(itemsOf(menu)[0]);
    await userEvent.keyboard('{Enter}');
    await settle(root);
    expect(menu.open).toBe(false);
  });

  it('keyboard: Tab closes the menu', async () => {
    const root = await fixture(OPTIONS);
    const menu = await openByClick(root);
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Tab}');
    await settle(root);
    expect(menu.open).toBe(false);
  });

  it('sub-menu: flips to the left of its item when there is no room on the right', async () => {
    const root = await fixture(CASCADE.replace('padding: 200px 300px', 'padding: 200px 0 0 calc(100vw - 150px)'));
    const menu = await openByClick(root);
    const sendTo = itemsOf(menu)[1] as unknown as WinMenuFlyoutSubItem;
    sendTo.openSubMenu(false);
    await settle(root);
    const box = outerRect(part(sendTo, 'menu'));
    expect(box.right).toBe(rect(sendTo).left + 4);
    expect(box.top).toBe(rect(sendTo).top);
  });

  it('sub-menu: Right opens it and focuses its first item, Left closes it; placed 4px over the item', async () => {
    const root = await fixture(CASCADE.replace('padding: 200px 300px', 'padding: 200px 8px'));
    const menu = menuOf(root);
    root.querySelector('win-button')!.focus();
    await userEvent.keyboard('{Enter}');
    await settle(root);
    const sendTo = itemsOf(menu)[1] as unknown as WinMenuFlyoutSubItem;
    expect(internals(sendTo).ariaHasPopup).toBe('menu');
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await settle(root);
    const sub = part(sendTo, 'menu');
    await vi.waitFor(() => expect(getComputedStyle(sub).display).not.toBe('none'));
    expect(focusedItem()).toBe(sendTo.querySelector('win-menu-flyout-item'));
    expect(sendTo.matches(':state(submenu-open)') || sendTo.subMenuOpen).toBe(true);
    const item = rect(sendTo);
    const box = outerRect(sub);
    expect(box.left).toBe(item.right - 4);
    expect(box.top).toBe(item.top);
    // Sub-menu rows use the root's narrow padding.
    expect(rect(sendTo.querySelector('win-menu-flyout-item')!).height).toBe(32);
    await userEvent.keyboard('{ArrowLeft}');
    await settle(root);
    expect(getComputedStyle(sub).display).toBe('none');
    expect(focusedItem()).toBe(sendTo);
    expect(menu.open).toBe(true);
    // Escape in a sub-menu closes only that level.
    await userEvent.keyboard('{Enter}');
    await settle(root);
    await userEvent.keyboard('{Escape}');
    await settle(root);
    expect(menu.open).toBe(true);
    expect(focusedItem()).toBe(sendTo);
  });

  it('sub-menu: hovering the sub-item opens it after 400ms; choosing a nested item closes everything', async () => {
    const root = await fixture(CASCADE);
    const menu = await openByClick(root);
    const sendTo = itemsOf(menu)[1] as unknown as WinMenuFlyoutSubItem;
    // Time from the pointer reaching the item, not from the call: a driver's hover can
    // itself take a few hundred milliseconds.
    let overAt = 0;
    sendTo.addEventListener('pointerover', () => (overAt ||= performance.now()));
    const opened = new Promise<number>((resolve) =>
      new MutationObserver((_, obs) => {
        if (part(sendTo, 'menu').classList.contains('open')) {
          obs.disconnect();
          resolve(performance.now());
        }
      }).observe(part(sendTo, 'menu'), { attributes: true, attributeFilter: ['class'] }),
    );
    await userEvent.hover(sendTo);
    const openedAt = await opened;
    expect(overAt).toBeGreaterThan(0);
    expect(openedAt - overAt).toBeGreaterThanOrEqual(390);
    expect(openedAt - overAt).toBeLessThan(700);
    const bluetooth = sendTo.querySelector('win-menu-flyout-item')!;
    const clicked = vi.fn();
    bluetooth.addEventListener('click', clicked);
    await userEvent.click(bluetooth);
    await settle(root);
    expect(clicked).toHaveBeenCalledOnce();
    expect(menu.open).toBe(false);
    const sm = part(sendTo, 'menu');
    // Rendered state, not computed display: inside the now display:none root surface,
    // WebKit reports the sub-menu's last computed display (flex) though nothing is drawn.
    expect(sm.checkVisibility()).toBe(false);
    expect(sm.getBoundingClientRect().width).toBe(0);
    expect(sendTo.subMenuOpen).toBe(false);
  });

  it('light dismiss: a click outside closes; a click on the anchor while open closes without reopening', async () => {
    const root = await fixture(OPTIONS);
    const menu = await openByClick(root);
    await userEvent.click(document.body, { position: { x: 5, y: 5 } });
    await settle(root);
    expect(menu.open).toBe(false);
    await openByClick(root);
    await userEvent.click(root.querySelector('win-button')!);
    await settle(root);
    await wait(50);
    expect(menu.open).toBe(false);
    expect(isShown(menu)).toBe(false);
  });

  it('flips below the anchor when there is no room above', async () => {
    const root = await fixture(OPTIONS.replace('padding: 200px 300px', 'padding: 0 300px'));
    const menu = await openByClick(root);
    const button = rect(root.querySelector('win-button')!);
    const box = outerRect(surface(menu));
    expect(box.top - button.bottom).toBe(4);
    expect(surface(menu).classList.contains('up')).toBe(false);
  });

  it('placement="bottom-start" aligns the left edges 4px below the anchor', async () => {
    const root = await fixture(OPTIONS.replace('label="Options"', 'label="Options" placement="bottom-start"'));
    const menu = await openByClick(root);
    const button = rect(root.querySelector('win-button')!);
    const box = outerRect(surface(menu));
    expect(box.top - button.bottom).toBe(4);
    expect(box.left).toBe(button.left);
  });

  it('trigger="contextmenu": opens at the pointer on right-click', async () => {
    const root = await fixture(`<div style="padding: 100px">
      <div id="area" style="width: 300px; height: 200px">Area</div>
      <win-menu-flyout anchor="area" trigger="contextmenu">
        <win-menu-flyout-item>Copy</win-menu-flyout-item>
      </win-menu-flyout>
    </div>`);
    const menu = menuOf(root);
    const area = root.querySelector('#area')!;
    expect(area.hasAttribute('aria-haspopup')).toBe(false);
    await userEvent.click(area);
    await settle(root);
    expect(menu.open).toBe(false);
    await userEvent.click(area, { button: 'right', position: { x: 50, y: 40 } });
    await settle(root);
    await vi.waitFor(() => expect(isShown(menu)).toBe(true));
    const box = outerRect(surface(menu));
    const a = rect(area);
    expect(Math.abs(box.left - (a.left + 50))).toBeLessThan(1.5);
    expect(Math.abs(box.top - (a.top + 40))).toBeLessThan(1.5);
  });

  it('showAt() and hide() from script fire open and close', async () => {
    const root = await fixture(OPTIONS);
    const menu = menuOf(root);
    const opened = vi.fn();
    const closed = vi.fn();
    menu.addEventListener('open', opened);
    menu.addEventListener('close', closed);
    menu.showAt(null, { x: 20, y: 30 });
    await settle(root);
    expect(isShown(menu)).toBe(true);
    expect([outerRect(surface(menu)).left, outerRect(surface(menu)).top]).toEqual([20, 30]);
    menu.hide();
    await settle(root);
    expect(isShown(menu)).toBe(false);
    expect([opened.mock.calls.length, closed.mock.calls.length]).toEqual([1, 1]);
  });

  it('dark theme: separator is DividerStrokeColorDefault', async () => {
    const root = await fixture(OPTIONS, 'dark');
    const menu = await openByClick(root);
    const sep = root.querySelector('win-menu-flyout-separator')!;
    expect(rgba(getComputedStyle(part(sep, 'line')).backgroundColor)).toEqual(
      rgba(tokenValue(menu, '--win-divider-stroke-color-default')),
    );
  });
});
