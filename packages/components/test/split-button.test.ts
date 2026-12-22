import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinMenuFlyout, WinMenuFlyoutItem, WinSplitButton } from '../src/index.js';
import { ceilToDevicePixel } from '../src/base/layout-round.js';
import { cleanup, fixture, internals, part, rgba, settle, tokenValue, wait } from './helpers.js';

afterEach(async () => {
  for (const m of document.querySelectorAll('win-menu-flyout')) m.hide();
  cleanup();
  await userEvent.click(document.body, { position: { x: 1, y: 1 } }).catch(() => {});
});

const rect = (el: Element) => el.getBoundingClientRect();
const surface = (m: Element) => part(m, 'menu');
const isShown = (m: Element) => getComputedStyle(surface(m)).display !== 'none';
const states = (el: Element) => internals(el).states as unknown as Set<string>;
const bg = (el: Element) => rgba(getComputedStyle(el).backgroundColor);
const fg = (el: Element) => rgba(getComputedStyle(el).color);
const token = (el: Element, name: string, prop: 'color' | 'background-color' = 'background-color') =>
  rgba(tokenValue(el, name, prop));

const MENU = `<win-menu-flyout slot="flyout" label="Save">
    <win-menu-flyout-item>Save as</win-menu-flyout-item>
    <win-menu-flyout-item>Save a copy</win-menu-flyout-item>
  </win-menu-flyout>`;

/** A default SplitButton (SplitButtonPadding 11,6,11,7). */
const SAVE = `<div style="padding: 100px 200px 300px"><win-split-button>Save${MENU}</win-split-button></div>`;

/** The Gallery's samples: Padding 0 around a 32px swatch, and Padding 5 around text. */
const GALLERY = `<div style="padding: 100px 200px 300px">
  <style>
    .swatch::part(primary) { padding: 0 }
    .padded::part(primary) { padding: 5px }
  </style>
  <win-split-button class="swatch" aria-label="Font color"
    ><span style="display: block; width: 32px; height: 32px; border-radius: 4px 0 0 4px; background: green"></span
    >${MENU}</win-split-button>
  <win-split-button class="padded">Choose color${MENU}</win-split-button>
</div>`;

const buttonOf = (root: HTMLElement) => root.querySelector('win-split-button') as WinSplitButton;

/** Wait for a fresh label measurement (text rounding runs in a frame). */
async function laidOut(root: HTMLElement): Promise<void> {
  await settle(root);
  await document.fonts.ready;
  await wait(50);
}

/** Wait out the 83 ms background transition. */
const transitioned = () => wait(150);

async function clickSecondary(button: WinSplitButton): Promise<WinMenuFlyout> {
  await userEvent.click(part(button, 'secondary'));
  await settle(button);
  const menu = button.flyout as WinMenuFlyout;
  await vi.waitFor(() => expect(isShown(menu)).toBe(true));
  return menu;
}

describe('win-split-button', () => {
  it('is one button: role button, aria-expanded follows the menu, F4 and Alt+Down named as shortcuts', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    expect(part(button, 'base').getAttribute('role')).toBe('button');
    expect(part(button, 'base').tabIndex).toBe(0);
    expect(part(button, 'base').getAttribute('aria-expanded')).toBe('false');
    expect(part(button, 'base').getAttribute('aria-keyshortcuts')).toBe('F4 Alt+ArrowDown');
    expect(part(button, 'base').getAttribute('aria-haspopup')).toBeNull();
    expect(part(button, 'chevron').getAttribute('aria-hidden')).toBe('true');
    await clickSecondary(button);
    expect(part(button, 'base').getAttribute('aria-expanded')).toBe('true');
    expect(states(button).has('open')).toBe(true);
  });

  it('default: 32 tall; primary is 11 + text (rounded up) + 11, then a 1px divider and a 35px chevron half', async () => {
    const root = await fixture(SAVE);
    await laidOut(root);
    const button = buttonOf(root);
    const label = part(button, 'label');
    const box = rect(button);
    const rounded = label.style.minWidth;
    label.style.minWidth = '';
    const natural = rect(label).width;
    label.style.minWidth = rounded;
    expect(box.height).toBe(32);
    expect(box.width).toBeCloseTo(Math.max(35, 22 + ceilToDevicePixel(natural)) + 1 + 35, 3);
    expect(rect(part(button, 'secondary')).width).toBe(35);
    const chevron = rect(part(button, 'chevron'));
    expect([chevron.width, chevron.height]).toEqual([12, 12]);
    expect(box.right - chevron.right).toBeCloseTo(12, 3);
    expect(chevron.top - box.top).toBeCloseTo(10, 3);
    // SplitButtonPadding's 6 on top: the text line sits where WinUI draws it.
    expect(rect(label).top - box.top).toBeCloseTo(6, 3);
  });

  it("Gallery samples: the swatch (Padding 0) is 71 x 32, 'Choose color' (Padding 5) 29 tall, chevron where the Gallery draws it", async () => {
    const root = await fixture(GALLERY);
    await laidOut(root);
    const [swatch, text] = root.querySelectorAll('win-split-button');
    const s = rect(swatch);
    expect([s.width, s.height]).toEqual([71, 32]);
    // A 32 wide swatch centred in the 35 MinWidth column.
    expect(rect(swatch.querySelector('span')!).left - s.left).toBeCloseTo(1.5, 3);
    const sc = rect(part(swatch, 'chevron'));
    expect([sc.left - s.left, sc.top - s.top]).toEqual([47, 10]);
    const t = rect(text);
    expect(t.height).toBe(29);
    const tc = rect(part(text, 'chevron'));
    expect(t.right - tc.right).toBeCloseTo(12, 3);
    expect(tc.top - t.top).toBeCloseTo(8.5, 3);
  });

  it('the fill runs under the border overlays and the divider; the divider spans the full height', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const primary = part(button, 'primary');
    const cs = getComputedStyle(primary);
    expect(cs.backgroundClip).toBe('border-box');
    expect(cs.borderRightWidth).toBe('1px');
    const divider = getComputedStyle(primary, '::before');
    expect(divider.width).toBe('1px');
    expect(divider.height).toBe(`${rect(button).height}px`);
    expect(rgba(divider.backgroundColor)).toEqual(token(button, '--win-control-stroke-color-default'));
    const border = getComputedStyle(primary, '::after');
    expect([border.borderTopWidth, border.borderRightWidth, border.borderBottomWidth, border.borderLeftWidth]).toEqual([
      '1px',
      '0px',
      '1px',
      '1px',
    ]);
    const secondaryBorder = getComputedStyle(part(button, 'secondary'), '::after');
    expect([secondaryBorder.borderLeftWidth, secondaryBorder.borderRightWidth]).toEqual(['0px', '1px']);
  });

  it('rest: ControlFillColorDefault on both halves, primary text TextFillColorPrimary, chevron TextFillColorSecondary', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const [p, s] = [part(button, 'primary'), part(button, 'secondary')];
    expect(bg(p)).toEqual(token(button, '--win-control-fill-color-default'));
    expect(bg(s)).toEqual(token(button, '--win-control-fill-color-default'));
    expect(fg(p)).toEqual(token(button, '--win-text-fill-color-primary', 'color'));
    expect(fg(s)).toEqual(token(button, '--win-text-fill-color-secondary', 'color'));
  });

  it('hover lights one half: PrimaryPointerOver, then SecondaryPointerOver (chevron to TextFillColorPrimary)', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const [p, s] = [part(button, 'primary'), part(button, 'secondary')];
    await userEvent.hover(p);
    await transitioned();
    expect(bg(p)).toEqual(token(button, '--win-control-fill-color-secondary'));
    expect(bg(s)).toEqual(token(button, '--win-control-fill-color-default'));
    await userEvent.hover(s);
    await transitioned();
    expect(bg(p)).toEqual(token(button, '--win-control-fill-color-default'));
    expect(bg(s)).toEqual(token(button, '--win-control-fill-color-secondary'));
    expect(fg(s)).toEqual(token(button, '--win-text-fill-color-primary', 'color'));
  });

  it('a click on the primary half is the click; the chevron half opens the menu without one', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const clicked = vi.fn();
    button.addEventListener('click', clicked);
    await userEvent.click(part(button, 'primary'));
    expect(clicked).toHaveBeenCalledOnce();
    expect(clicked.mock.calls[0][0].target).toBe(button);
    expect(button.flyout!.open).toBe(false);
    await clickSecondary(button);
    expect(clicked).toHaveBeenCalledOnce();
  });

  it('the menu opens below, left edges aligned, 4px down (OpenFlyout: BottomEdgeAlignedLeft)', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const menu = await clickSecondary(button);
    const b = rect(button);
    const m = rect(surface(menu));
    expect(m.top - b.bottom).toBeCloseTo(4, 0);
    expect(Math.abs(m.left - b.left)).toBeLessThanOrEqual(0.5);
  });

  it('FlyoutOpen: both halves pressed (ControlFillColorTertiary, flat borders), text secondary, chevron tertiary', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    await clickSecondary(button);
    await userEvent.hover((button.flyout as WinMenuFlyout).items[0]);
    await transitioned();
    const [p, s] = [part(button, 'primary'), part(button, 'secondary')];
    expect(bg(p)).toEqual(token(button, '--win-control-fill-color-tertiary'));
    expect(bg(s)).toEqual(token(button, '--win-control-fill-color-tertiary'));
    expect(fg(p)).toEqual(token(button, '--win-text-fill-color-secondary', 'color'));
    expect(fg(s)).toEqual(token(button, '--win-text-fill-color-tertiary', 'color'));
    const flat = token(button, '--win-control-stroke-color-default', 'color');
    expect(rgba(getComputedStyle(p, '::after').borderTopColor)).toEqual(flat);
    expect(rgba(getComputedStyle(s, '::after').borderBottomColor)).toEqual(flat);
  });

  it('a press on either half while the menu is open only closes it: no click, no reopening', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const clicked = vi.fn();
    button.addEventListener('click', clicked);
    let menu = await clickSecondary(button);
    await userEvent.click(part(button, 'primary'));
    await settle(root);
    await wait(100);
    expect(menu.open).toBe(false);
    expect(clicked).not.toHaveBeenCalled();
    menu = await clickSecondary(button);
    await userEvent.click(part(button, 'secondary'));
    await settle(root);
    await wait(100);
    expect(menu.open).toBe(false);
    expect(states(button).has('dismissing')).toBe(false);
    // The next press is an ordinary click again.
    await userEvent.click(part(button, 'primary'));
    expect(clicked).toHaveBeenCalledOnce();
  });

  it('choosing an item closes the menu, returns focus, and bubbles a click whose target is the item', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const menu = await clickSecondary(button);
    const targets: EventTarget[] = [];
    button.addEventListener('click', (e) => targets.push(e.target!));
    const item = (menu.items as WinMenuFlyoutItem[])[1];
    await userEvent.click(item);
    await settle(root);
    await wait(100);
    expect(targets).toEqual([item]);
    expect(menu.open).toBe(false);
    expect(states(button).has('open')).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('keyboard: Space and Enter are the primary click and press both halves while held (TouchPressed)', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const clicked = vi.fn();
    button.addEventListener('click', clicked);
    button.focus();
    await userEvent.keyboard('{Enter>}');
    await transitioned();
    expect(states(button).has('pressed')).toBe(true);
    expect(bg(part(button, 'primary'))).toEqual(token(button, '--win-control-fill-color-tertiary'));
    expect(bg(part(button, 'secondary'))).toEqual(token(button, '--win-control-fill-color-tertiary'));
    expect(clicked).not.toHaveBeenCalled();
    await userEvent.keyboard('{/Enter}');
    expect(clicked).toHaveBeenCalledOnce();
    await userEvent.keyboard(' ');
    expect(clicked).toHaveBeenCalledTimes(2);
    expect(button.flyout!.open).toBe(false);
  });

  it('keyboard: F4 and Alt+Down open the menu with the first item focused; Escape returns focus', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const menu = button.flyout as WinMenuFlyout;
    for (const keys of ['{F4}', '{Alt>}{ArrowDown}{/Alt}']) {
      button.focus();
      await userEvent.keyboard(keys);
      await settle(root);
      await vi.waitFor(() => expect(isShown(menu)).toBe(true));
      expect(document.activeElement).toBe(menu.items[0]);
      await userEvent.keyboard('{Escape}');
      await settle(root);
      expect(menu.open).toBe(false);
      expect(document.activeElement).toBe(button);
    }
  });

  it('chevron: a press on the chevron half moves it down; a press on the primary half does not', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const chevron = part(button, 'chevron');
    await userEvent.hover(part(button, 'primary'));
    await userEvent.pointer?.([{ keys: '[MouseLeft>]', target: part(button, 'primary') }]).catch(() => {});
    const primaryPress = chevron.getAnimations().length;
    await userEvent.pointer?.([{ keys: '[/MouseLeft]', target: part(button, 'primary') }]).catch(() => {});
    part(button, 'secondary').dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0, pointerType: 'mouse' }),
    );
    const press = chevron.getAnimations()[0];
    expect(primaryPress).toBe(0);
    expect((press.effect as KeyframeEffect).getKeyframes().map((k) => k.transform)).toEqual([
      'translateY(0px)',
      'translateY(1.875px)',
    ]);
    window.dispatchEvent(new PointerEvent('pointerup', { button: 0, pointerType: 'mouse' }));
    const frames = (chevron.getAnimations()[0].effect as KeyframeEffect).getKeyframes();
    expect(frames.map((k) => k.transform)).toEqual(['translateY(1.875px)', 'translateY(-0.75px)', 'translateY(0px)']);
  });

  it('touch: a press on either half presses both; no half shows hover afterwards', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    part(button, 'primary').dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0, pointerType: 'touch' }),
    );
    expect(states(button).has('touch-pressed')).toBe(true);
    await transitioned();
    expect(bg(part(button, 'secondary'))).toEqual(token(button, '--win-control-fill-color-tertiary'));
    window.dispatchEvent(new PointerEvent('pointerup', { button: 0, pointerType: 'touch' }));
    expect(states(button).has('touch-pressed')).toBe(false);
    expect(states(button).has('touch')).toBe(true);
  });

  it('disabled: no click, no menu; ControlFillColorDisabled on each half, none under the divider', async () => {
    const root = await fixture(SAVE.replace('<win-split-button>', '<win-split-button disabled>'));
    const button = buttonOf(root);
    const clicked = vi.fn();
    button.addEventListener('click', clicked);
    await userEvent.click(part(button, 'primary'), { force: true });
    await userEvent.click(part(button, 'secondary'), { force: true });
    await settle(root);
    await wait(50);
    expect(clicked).not.toHaveBeenCalled();
    expect(button.flyout!.open).toBe(false);
    expect(part(button, 'base').getAttribute('aria-disabled')).toBe('true');
    const [p, s] = [part(button, 'primary'), part(button, 'secondary')];
    expect(bg(p)).toEqual(token(button, '--win-control-fill-color-disabled'));
    expect(getComputedStyle(p).backgroundClip).toBe('padding-box');
    expect(fg(p)).toEqual(token(button, '--win-text-fill-color-disabled', 'color'));
    expect(fg(s)).toEqual(token(button, '--win-text-fill-color-disabled', 'color'));
  });

  it('an explicit height is the height of both halves', async () => {
    const root = await fixture(SAVE.replace('<win-split-button>', '<win-split-button style="height: 44px">'));
    const button = buttonOf(root);
    expect(rect(part(button, 'primary')).height).toBe(44);
    const chevron = rect(part(button, 'chevron'));
    expect(chevron.top - rect(button).top).toBeCloseTo(16, 3);
  });

  it('right to left: the chevron half is on the left, with its rounded corners', async () => {
    const root = await fixture(SAVE);
    root.dir = 'rtl';
    const button = buttonOf(root);
    const [p, s] = [part(button, 'primary'), part(button, 'secondary')];
    expect(rect(s).left).toBe(rect(button).left);
    expect(rect(part(button, 'chevron')).left - rect(button).left).toBeCloseTo(12, 3);
    const radii = (el: Element) => {
      const c = getComputedStyle(el);
      return [c.borderTopLeftRadius, c.borderTopRightRadius];
    };
    expect(radii(s)).toEqual(['4px', '0px']);
    expect(radii(p)).toEqual(['0px', '4px']);
    expect(getComputedStyle(p).borderLeftWidth).toBe('1px');
    expect(getComputedStyle(s, '::after').borderRightWidth).toBe('0px');
  });

  it('focus ring: 1px outside the button and 2 inside (FocusVisualMargin -1), above the fill', async () => {
    const root = await fixture(SAVE);
    const button = buttonOf(root);
    const ring = button.shadowRoot!.querySelector('.focus-ring')!;
    const [r, b] = [rect(ring), rect(button)];
    expect([r.left - b.left, r.top - b.top, b.right - r.right, b.bottom - r.bottom]).toEqual([2, 2, 2, 2]);
    expect(getComputedStyle(ring).zIndex).toBe('1');
  });

  it('dark theme: rest fill and chevron follow the theme', async () => {
    const root = await fixture(SAVE, 'dark');
    const button = buttonOf(root);
    expect(bg(part(button, 'primary'))).toEqual(token(button, '--win-control-fill-color-default'));
    const chevron = fg(part(button, 'secondary'));
    expect(chevron).toEqual(token(button, '--win-text-fill-color-secondary', 'color'));
    expect(chevron[0]).toBe(255);
  });
});
