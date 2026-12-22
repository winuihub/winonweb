import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinMenuFlyout, WinToggleSplitButton } from '../src/index.js';
import { axNode, cleanup, fixture, isChromium, part, rgba, settle, tokenValue, wait } from './helpers.js';

afterEach(async () => {
  for (const m of document.querySelectorAll('win-menu-flyout')) m.hide();
  cleanup();
  await userEvent.click(document.body, { position: { x: 1, y: 1 } }).catch(() => {});
});

const MENU = `<win-menu-flyout slot="flyout" label="Bullets">
    <win-menu-flyout-item>Dots</win-menu-flyout-item>
    <win-menu-flyout-item>Numbers</win-menu-flyout-item>
  </win-menu-flyout>`;

const create = async (attrs = '', theme?: 'light' | 'dark'): Promise<WinToggleSplitButton> => {
  const root = await fixture(
    `<div style="padding: 60px 200px 200px"><win-toggle-split-button ${attrs}>List${MENU}</win-toggle-split-button></div>`,
    theme,
  );
  return root.querySelector('win-toggle-split-button')!;
};

const halves = (b: Element) => [part(b, 'primary'), part(b, 'secondary')] as const;
const bg = (el: Element) => rgba(getComputedStyle(el).backgroundColor);
const fg = (el: Element) => rgba(getComputedStyle(el).color);
const borders = (el: Element) => {
  const s = getComputedStyle(el, '::after');
  return [rgba(s.borderTopColor), rgba(s.borderBottomColor)];
};
const token = (el: Element, name: string, prop: 'color' | 'background-color' = 'background-color') => rgba(tokenValue(el, name, prop));

/** Wait out the 83 ms background transition. */
const transitioned = () => wait(150);

const ACCENT = '--win-accent-fill-color-default';
const ACCENT_OVER = '--win-accent-fill-color-secondary';
const ACCENT_PRESSED = '--win-accent-fill-color-tertiary';
const TEXT = '--win-text-on-accent-fill-color-primary';
const TEXT_PRESSED = '--win-text-on-accent-fill-color-secondary';

describe('win-toggle-split-button', () => {
  it('is one button, pressed or not, that also expands', async () => {
    const button = await create();
    const base = part(button, 'base');
    const state = (name: string) => base.getAttribute(name);
    expect([state('role'), state('aria-pressed'), state('aria-expanded')]).toEqual(['button', 'false', 'false']);
    expect(part(button, 'base').tabIndex).toBe(0);
    button.checked = true;
    await settle(button.parentElement!);
    expect(state('aria-pressed')).toBe('true');
    expect(button.hasAttribute('checked')).toBe(true);
    if (isChromium) {
      const ax = await axNode(base);
      expect([ax.name, ax.props.pressed, ax.props.expanded]).toEqual(['List', 'true', false]);
    }
  });

  it('the primary half toggles, then fires click; input and change come first', async () => {
    const button = await create();
    const seen: string[] = [];
    for (const type of ['input', 'change', 'click']) button.addEventListener(type, () => seen.push(`${type} ${button.checked}`));
    await userEvent.click(part(button, 'primary'));
    expect(seen).toEqual(['input true', 'change true', 'click true']);
    await userEvent.click(part(button, 'primary'));
    expect(button.checked).toBe(false);
    expect(button.flyout!.open).toBe(false);
  });

  it('setting checked fires nothing', async () => {
    const button = await create();
    const changed = vi.fn();
    button.addEventListener('change', changed);
    button.checked = true;
    await settle(button.parentElement!);
    expect(changed).not.toHaveBeenCalled();
    button.toggle();
    expect(changed).toHaveBeenCalledOnce();
    expect(button.checked).toBe(false);
  });

  it('the chevron half and the menu toggle nothing', async () => {
    const button = await create();
    const menu = button.flyout as WinMenuFlyout;
    await userEvent.click(part(button, 'secondary'));
    await vi.waitFor(() => expect(menu.open).toBe(true));
    expect(button.checked).toBe(false);
    await userEvent.click(menu.items[0]);
    await vi.waitFor(() => expect(menu.open).toBe(false));
    expect(button.checked).toBe(false);
  });

  it('keyboard: Space and Enter toggle; F4 and Alt+Down open the menu', async () => {
    const button = await create();
    button.focus();
    await userEvent.keyboard(' ');
    expect(button.checked).toBe(true);
    await userEvent.keyboard('{Enter}');
    expect(button.checked).toBe(false);
    for (const keys of ['{F4}', '{Alt>}{ArrowDown}{/Alt}']) {
      button.focus();
      await userEvent.keyboard(keys);
      await vi.waitFor(() => expect(button.flyout!.open).toBe(true));
      await userEvent.keyboard('{Escape}');
      await vi.waitFor(() => expect(button.flyout!.open).toBe(false));
    }
    expect(button.checked).toBe(false);
  });

  it('disabled: no toggle, and checked looks like unchecked', async () => {
    const button = await create('checked disabled');
    await userEvent.click(part(button, 'primary'), { force: true });
    expect(button.checked).toBe(true);
    for (const half of halves(button)) {
      expect(bg(half)).toEqual(token(button, '--win-control-fill-color-disabled'));
      expect(fg(half)).toEqual(token(button, '--win-text-fill-color-disabled', 'color'));
    }
  });

  describe('colors while checked', () => {
    it('both halves are accent, in light and dark', async () => {
      for (const theme of ['light', 'dark'] as const) {
        const button = await create('checked', theme);
        for (const half of halves(button)) {
          expect(bg(half), theme).toEqual(token(button, ACCENT));
          expect(fg(half), theme).toEqual(token(button, TEXT, 'color'));
        }
        const divider = getComputedStyle(part(button, 'primary'), '::before').backgroundColor;
        expect(rgba(divider)).toEqual(token(button, '--win-control-stroke-color-on-accent-tertiary'));
      }
    });

    it('hover lights one half', async () => {
      const button = await create('checked');
      const [p, s] = halves(button);
      for (const [over, other] of [[p, s], [s, p]]) {
        await userEvent.hover(over);
        await transitioned();
        expect(bg(over)).toEqual(token(button, ACCENT_OVER));
        expect(fg(over)).toEqual(token(button, TEXT, 'color'));
        expect(bg(other)).toEqual(token(button, ACCENT));
      }
    });

    it('held with a key or with its menu open, both halves are pressed and have no border', async () => {
      const button = await create('checked');
      const check = () => {
        for (const half of halves(button)) {
          expect(bg(half)).toEqual(token(button, ACCENT_PRESSED));
          expect(fg(half)).toEqual(token(button, TEXT_PRESSED, 'color'));
          expect(borders(half).map((c) => c[3])).toEqual([0, 0]);
        }
      };
      button.focus();
      await userEvent.keyboard('{Enter>}');
      await transitioned();
      check();
      await userEvent.keyboard('{/Enter}');
      button.checked = true;
      button.openFlyout();
      await vi.waitFor(() => expect(button.flyout!.open).toBe(true));
      await transitioned();
      check();
    });
  });

  it('is submitted while checked, and resets to its attribute', async () => {
    const form = await fixture<HTMLFormElement>(
      `<form><win-toggle-split-button name="list" value="dots" checked>List</win-toggle-split-button></form>`,
    );
    const button = form.querySelector('win-toggle-split-button')!;
    expect(new FormData(form).get('list')).toBe('dots');
    button.checked = false;
    await settle(form);
    expect(new FormData(form).get('list')).toBeNull();
    form.reset();
    expect(button.checked).toBe(true);
  });
});
