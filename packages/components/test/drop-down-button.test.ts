import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinDropDownButton, WinMenuFlyout, WinMenuFlyoutItem } from '../src/index.js';
import { ceilToDevicePixel } from '../src/base/layout-round.js';
import { axNode, cleanup, fixture, internals, isChromium, outerRect, part, rgba, settle, tokenValue, wait } from './helpers.js';

afterEach(async () => {
  for (const m of document.querySelectorAll('win-menu-flyout')) m.hide();
  cleanup();
  await userEvent.click(document.body, { position: { x: 1, y: 1 } }).catch(() => {});
});

const rect = (el: Element) => el.getBoundingClientRect();
const surface = (m: Element) => part(m, 'menu');
const isShown = (m: Element) => getComputedStyle(surface(m)).display !== 'none';
const states = (el: Element) => internals(el).states as unknown as Set<string>;

/** The Gallery's first sample: 'Email' with Send, Reply and Reply All. */
const EMAIL = `<div style="padding: 100px 200px 300px">
  <win-drop-down-button>Email<win-menu-flyout slot="flyout" label="Email">
    <win-menu-flyout-item>Send</win-menu-flyout-item>
    <win-menu-flyout-item>Reply</win-menu-flyout-item>
    <win-menu-flyout-item>Reply All</win-menu-flyout-item>
  </win-menu-flyout></win-drop-down-button>
</div>`;

/** The Gallery's second sample: a 20px FontIcon as the content. */
const ICON = `<div style="padding: 100px 200px 300px">
  <win-drop-down-button aria-label="Email"
    ><span style="display: block; width: 20px; height: 20px; font: 20px/20px var(--win-font-family-icons)">&#xE715;</span
    ><win-menu-flyout slot="flyout"><win-menu-flyout-item>Send</win-menu-flyout-item></win-menu-flyout
  ></win-drop-down-button>
</div>`;

const buttonOf = (root: HTMLElement) => root.querySelector('win-drop-down-button') as WinDropDownButton;

async function openByClick(root: HTMLElement): Promise<WinMenuFlyout> {
  const button = buttonOf(root);
  await userEvent.click(button);
  await settle(root);
  const menu = button.flyout as WinMenuFlyout;
  await vi.waitFor(() => expect(isShown(menu)).toBe(true));
  return menu;
}

/** Wait for a fresh label measurement (text rounding runs in a frame). */
async function laidOut(root: HTMLElement): Promise<void> {
  await settle(root);
  await document.fonts.ready;
  await wait(50);
}

describe('win-drop-down-button', () => {
  it('is a button that says it opens a menu, and whether it is open', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    expect(part(button, 'base').getAttribute('role')).toBe('button');
    expect(part(button, 'base').getAttribute('aria-haspopup')).toBe('menu');
    expect(part(button, 'base').getAttribute('aria-expanded')).toBe('false');
    expect(part(button, 'chevron').getAttribute('aria-hidden')).toBe('true');
    await openByClick(root);
    expect(part(button, 'base').getAttribute('aria-expanded')).toBe('true');
    expect(states(button).has('open')).toBe(true);
  });

  it('keeps the menu out of the button, where assistive technology would not look', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    const menu = await openByClick(root);
    for (let n: Node | null = surface(menu); n; n = (n as Element).assignedSlot ?? n.parentNode ?? (n as ShadowRoot).host) {
      if (n instanceof Element) expect(n.getAttribute('role')).not.toBe('button');
    }
    expect(internals(button).role).toBeNull();
  });

  it('takes the name and the description that the page gives the element', async () => {
    const root = await fixture(`<div>
      <label for="b">Mail <b>now</b></label>
      <win-drop-down-button id="b">Email<win-menu-flyout slot="flyout"></win-menu-flyout></win-drop-down-button>
      <win-tooltip for="b">Send it</win-tooltip>
      <i id="other">Post</i>
    </div>`);
    const button = buttonOf(root);
    const base = part(button, 'base');
    const name = async (change: () => void) => {
      change();
      await settle(root);
      return base.getAttribute('aria-label');
    };
    expect(await name(() => {})).toBe('Mail now');
    expect(await name(() => button.setAttribute('aria-label', 'Letters'))).toBe('Letters');
    expect(await name(() => button.setAttribute('aria-labelledby', 'other'))).toBe('Post');
    expect(await name(() => {
      button.removeAttribute('aria-labelledby');
      button.removeAttribute('aria-label');
      root.querySelector('label')!.remove();
    })).toBeNull();
    if (isChromium) expect(await axNode(base)).toMatchObject({ role: 'button', name: 'Email' });
    expect(button.shadowRoot!.getElementById(base.getAttribute('aria-describedby')!)!.textContent).toBe('Send it');
  });

  it('has one tab stop with the focus ring on it, and none while disabled', async () => {
    const root = await fixture(`<div><button>Before</button><win-drop-down-button>Email</win-drop-down-button><button>After</button></div>`);
    const button = buttonOf(root);
    const [before, after] = root.querySelectorAll('button');
    before.focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(button);
    expect(button.shadowRoot!.activeElement).toBe(part(button, 'base'));
    expect(getComputedStyle(button.shadowRoot!.querySelector('.focus-ring')!).outlineStyle).toBe('solid');
    expect(getComputedStyle(part(button, 'base')).outlineStyle).toBe('none');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(after);
    button.disabled = true;
    await settle(root);
    before.focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(after);
  });

  it('without a flyout it is a plain button', async () => {
    const root = await fixture(`<div><win-drop-down-button>Lone</win-drop-down-button></div>`);
    const button = buttonOf(root);
    expect(button.flyout).toBeNull();
    expect(part(button, 'base').getAttribute('aria-haspopup')).toBeNull();
    expect(part(button, 'base').getAttribute('aria-expanded')).toBeNull();
    await userEvent.click(button);
  });

  it("text: 32 tall; the label rounded up to the device pixel, then 8 and a 12px chevron (Gallery 'Email' 77.5 at 2x)", async () => {
    const root = await fixture(EMAIL);
    await laidOut(root);
    const button = buttonOf(root);
    const box = rect(button);
    const label = part(button, 'label');
    const chevron = rect(part(button, 'chevron'));
    label.style.minWidth = '';
    label.style.width = 'max-content';
    const natural = rect(label).width;
    label.style.width = '';
    await wait(50);
    expect(box.height).toBe(32);
    expect(box.width).toBeCloseTo(2 + 22 + ceilToDevicePixel(natural) + 8 + 12, 3);
    expect([chevron.width, chevron.height]).toEqual([12, 12]);
    expect(box.right - chevron.right).toBeCloseTo(12, 3);
    // Centred in WinUI's 19 DIP content row: 1 + 5 + (19 - 12) / 2.
    expect(chevron.top - box.top).toBeCloseTo(9.5, 3);
    // The text sits where Button draws it: a 20px line 6 from the top.
    expect(rect(label).top - box.top).toBeCloseTo(6, 3);
  });

  it('a 20px icon as the content: 33 tall and 64 wide, as in the Gallery', async () => {
    const root = await fixture(ICON);
    await laidOut(root);
    const button = buttonOf(root);
    const box = rect(button);
    expect([box.width, box.height]).toEqual([64, 33]);
    expect(rect(part(button, 'chevron')).top - box.top).toBeCloseTo(10, 3);
  });

  it('chevron: TextFillColorSecondary at rest, Tertiary on hover, Disabled when disabled', async () => {
    const root = await fixture(
      EMAIL.replace('</div>', '<win-drop-down-button disabled>Off</win-drop-down-button></div>'),
    );
    const [button, disabled] = root.querySelectorAll('win-drop-down-button');
    const chevronColor = (b: Element) => rgba(getComputedStyle(part(b, 'chevron')).color);
    expect(chevronColor(button)).toEqual(rgba(tokenValue(button, '--win-text-fill-color-secondary', 'color')));
    expect(chevronColor(disabled)).toEqual(rgba(tokenValue(button, '--win-text-fill-color-disabled', 'color')));
    await userEvent.hover(button);
    await vi.waitFor(() =>
      expect(chevronColor(button)).toEqual(rgba(tokenValue(button, '--win-text-fill-color-tertiary', 'color'))),
    );
    await vi.waitFor(() =>
      expect(rgba(getComputedStyle(part(button, 'base')).backgroundColor)).toEqual(
        rgba(tokenValue(button, '--win-control-fill-color-secondary')),
      ),
    );
  });

  it('a click opens the menu below, left edges aligned, 4px down (BottomEdgeAlignedLeft)', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    const menu = await openByClick(root);
    const b = rect(button);
    const m = outerRect(surface(menu));
    expect(m.top - b.bottom).toBeCloseTo(4, 0);
    expect(Math.abs(m.left - b.left)).toBeLessThanOrEqual(0.5);
    // FlyoutThemeMinWidth 96 is the content's: the Gallery's menu is 98, items 88.
    expect(m.width).toBe(98);
  });

  it("the menu's own placement wins", async () => {
    const root = await fixture(
      EMAIL.replace('slot="flyout"', 'slot="flyout" placement="top"').replace('padding: 100px', 'padding: 200px'),
    );
    const button = buttonOf(root);
    const menu = await openByClick(root);
    expect(rect(button).top - outerRect(surface(menu)).bottom).toBeCloseTo(4, 0);
  });

  it('while the menu is open the button shows its rest state, even with the pointer over the menu', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    const menu = await openByClick(root);
    await userEvent.hover((menu.items as WinMenuFlyoutItem[])[1]);
    await wait(100);
    expect(rgba(getComputedStyle(part(button, 'base')).backgroundColor)).toEqual(
      rgba(tokenValue(button, '--win-control-fill-color-default')),
    );
    expect(rgba(getComputedStyle(part(button, 'chevron')).color)).toEqual(
      rgba(tokenValue(button, '--win-text-fill-color-secondary', 'color')),
    );
  });

  it('choosing an item closes the menu without reopening it and returns focus to the button', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    const menu = await openByClick(root);
    const reply = (menu.items as WinMenuFlyoutItem[])[1];
    const chosen = vi.fn();
    reply.addEventListener('click', chosen);
    await userEvent.click(reply);
    await settle(root);
    await wait(100);
    expect(chosen).toHaveBeenCalledOnce();
    expect(menu.open).toBe(false);
    expect(isShown(menu)).toBe(false);
    expect(part(button, 'base').getAttribute('aria-expanded')).toBe('false');
    expect(states(button).has('open')).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('a click on the button while open closes the menu and does not reopen it', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    const menu = await openByClick(root);
    await userEvent.click(button);
    await settle(root);
    await wait(100);
    expect(menu.open).toBe(false);
    expect(states(button).has('dismissing')).toBe(false);
  });

  it('keyboard: Enter opens with the first item focused; Escape closes and focus returns', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    button.focus();
    await userEvent.keyboard('{Enter}');
    await settle(root);
    const menu = button.flyout as WinMenuFlyout;
    await vi.waitFor(() => expect(isShown(menu)).toBe(true));
    expect(document.activeElement).toBe(menu.items[0]);
    await userEvent.keyboard('{Escape}');
    await settle(root);
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('keyboard: Space on a menu item chooses it and does not press or reopen the button', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    button.focus();
    await userEvent.keyboard(' ');
    await settle(root);
    const menu = button.flyout as WinMenuFlyout;
    await vi.waitFor(() => expect(isShown(menu)).toBe(true));
    await userEvent.keyboard('{ArrowDown}');
    const chosen = vi.fn();
    menu.items[1].addEventListener('click', chosen);
    await userEvent.keyboard('{Space>}');
    expect(states(button).has('pressed')).toBe(false);
    await userEvent.keyboard('{/Space}');
    await settle(root);
    await wait(100);
    expect(chosen).toHaveBeenCalledOnce();
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('chevron press: 1.875px down over 150ms; release springs 0.75px past rest, then settles', async () => {
    const root = await fixture(EMAIL);
    const button = buttonOf(root);
    const chevron = part(button, 'chevron');
    button.focus();
    await userEvent.keyboard('{Enter>}');
    const press = chevron.getAnimations()[0];
    expect(press.effect?.getTiming().duration).toBe(150);
    expect((press.effect as KeyframeEffect).getKeyframes().map((k) => k.transform)).toEqual([
      'translateY(0px)',
      'translateY(1.875px)',
    ]);
    await userEvent.keyboard('{/Enter}');
    const release = chevron.getAnimations()[0];
    const frames = (release.effect as KeyframeEffect).getKeyframes();
    expect(frames.map((k) => k.transform)).toEqual(['translateY(1.875px)', 'translateY(-0.75px)', 'translateY(0px)']);
    expect(frames[1].computedOffset).toBeCloseTo(4.95 / 18.95, 3);
    expect(release.effect?.getTiming().duration).toBeCloseTo(315.8, 0);
  });

  it('disabled: a click does not open the menu', async () => {
    const root = await fixture(EMAIL.replace('<win-drop-down-button>', '<win-drop-down-button disabled>'));
    const button = buttonOf(root);
    await userEvent.click(button, { force: true });
    await settle(root);
    await wait(50);
    expect(button.flyout!.open).toBe(false);
    expect(part(button, 'base').getAttribute('aria-disabled')).toBe('true');
  });

  it('dark theme: rest fill and chevron color follow the theme', async () => {
    const root = await fixture(EMAIL, 'dark');
    const button = buttonOf(root);
    expect(rgba(getComputedStyle(part(button, 'base')).backgroundColor)).toEqual(
      rgba(tokenValue(button, '--win-control-fill-color-default')),
    );
    const chevron = rgba(getComputedStyle(part(button, 'chevron')).color);
    expect(chevron).toEqual(rgba(tokenValue(button, '--win-text-fill-color-secondary', 'color')));
    // #FFFFFFC5: white at 77%.
    expect(chevron[0]).toBe(255);
  });
});
