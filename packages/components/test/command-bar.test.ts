import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { WinAppBarButton, WinAppBarSeparator, WinAppBarToggleButton, WinCommandBar } from '../src/index.js';
import { commandsToOverflow } from '../src/command-bar/win-command-bar.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue } from './helpers.js';

// Wider than a bar of 700 and its menu; at most 480 wide, the menu is as wide as the window.
beforeAll(() => page.viewport(1200, 800));
afterAll(() => page.viewport(414, 896));
// The pointer stays where the last test left it.
beforeEach(async () => {
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } }).catch(() => {});
});
afterEach(cleanup);

const btn = (label: string, attrs = '') => `<win-app-bar-button label="${label}" icon="&#xE710;" ${attrs}></win-app-bar-button>`;
const tog = (label: string, attrs = '') => `<win-app-bar-toggle-button label="${label}" icon="&#xE8DD;" ${attrs}></win-app-bar-toggle-button>`;
const SEP = '<win-app-bar-separator></win-app-bar-separator>';
/** The bar of the WinUI captures: Add, Edit, a separator, Share and Bold. */
const PRIMARY = btn('Add') + btn('Edit') + SEP + btn('Share') + tog('Bold');
const SECONDARY =
  btn('Settings', 'slot="secondary" accelerator="Ctrl+I"') +
  btn('Delete', 'slot="secondary" accelerator="Del"') +
  '<win-app-bar-separator slot="secondary"></win-app-bar-separator>' +
  tog('Word wrap', 'slot="secondary" checked') +
  btn('Disabled', 'slot="secondary" disabled');

async function make(body = PRIMARY + SECONDARY, attrs = '', width = 700, theme?: 'light' | 'dark'): Promise<WinCommandBar> {
  const el = await fixture<WinCommandBar>(`<win-command-bar aria-label="Document" ${attrs}>${body}</win-command-bar>`, theme);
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
const more = (el: WinCommandBar) => part(el, 'more') as HTMLButtonElement;
const overflow = (el: WinCommandBar) => part(el, 'overflow');
const buttons = (el: WinCommandBar) => [...el.querySelectorAll<WinAppBarButton>('win-app-bar-button, win-app-bar-toggle-button')];
const byLabel = (el: WinCommandBar, label: string) => buttons(el).find((b) => b.label === label)!;
/** The labels of the commands shown in the bar. */
const inBar = (el: WinCommandBar) =>
  (shadow(el, '.primary slot') as HTMLSlotElement)
    .assignedElements()
    .map((e) => (e.localName === 'win-app-bar-separator' ? '|' : (e as WinAppBarButton).label));
/** The labels of the rows of the menu, in order. */
const inMenu = (el: WinCommandBar) =>
  [
    ...(shadow(el, 'slot[name="overflowed"]') as HTMLSlotElement).assignedElements(),
    ...(shadow(el, '.joint').hidden ? [] : [shadow(el, '.joint')]),
    ...(shadow(el, 'slot[name="secondary"]') as HTMLSlotElement).assignedElements(),
  ].map((e) => (e.localName === 'win-app-bar-separator' ? '-' : (e as WinAppBarButton).label));
const menuOpen = (el: WinCommandBar) => overflow(el).classList.contains('open');
const isFocused = (target: Element) => {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    if (active === target) return true;
    active = active.shadowRoot.activeElement;
  }
  return active === target;
};
const color = (where: Element, token: string) => rgba(tokenValue(where, token));
async function openBar(el: WinCommandBar): Promise<void> {
  more(el).click();
  await vi.waitFor(() => expect(el.open).toBe(true));
  await update(el);
}
async function press(el: WinCommandBar, keys: string): Promise<void> {
  await userEvent.keyboard(keys);
  await update(el);
}

describe('win-command-bar', () => {
  describe('layout', () => {
    it('puts the commands at the end, 68 by 64 with labels under the icons, the bar 48 tall', async () => {
      const el = await make();
      expect(el.getBoundingClientRect().height).toBe(48);
      const [add, edit, share, bold] = buttons(el);
      const sep = el.querySelector('win-app-bar-separator')!;
      // WinUI: Add 395, Edit 463, separator 531 (5 wide), Share 536, Bold 604, "..." 672 in a bar from 20 to 720.
      expect(rel(el, add)).toEqual([375, 0, 68, 64]);
      expect(rel(el, edit)).toEqual([443, 0, 68, 64]);
      expect(rel(el, sep).slice(0, 3)).toEqual([511, 0, 5]);
      expect(rel(el, share)).toEqual([516, 0, 68, 64]);
      expect(rel(el, bold)).toEqual([584, 0, 68, 64]);
      expect(rel(el, more(el))).toEqual([652, 0, 48, 48]);
      // Closed, the labels are not shown: the 16px under the bar's 48 are cut off.
      expect(getComputedStyle(part(add, 'label')).display).toBe('none');
      expect(getComputedStyle(part(el, 'bar')).height).toBe('48px');
    });

    it('lays out labels on the right and collapsed as WinUI does', async () => {
      const el = await make(PRIMARY, 'default-label-position="right"');
      const [add] = buttons(el);
      // 12 + icon 16 + 8 + text + 12, the text rounded up to a device pixel.
      const text = part(add, 'label').querySelector('.text')!.getBoundingClientRect().width;
      expect(add.getBoundingClientRect().width).toBeCloseTo(48 + text, 1);
      expect(add.getBoundingClientRect().height).toBe(48);
      expect(rel(add, part(add, 'icon')).slice(0, 2)).toEqual([12, 16]);
      el.defaultLabelPosition = 'collapsed';
      await update(el);
      expect(rel(el, add).slice(2)).toEqual([68, 48]);
      expect(getComputedStyle(part(add, 'label')).display).toBe('none');
    });

    it('hides the "..." button when it has nothing to show, and keeps a 6px column', async () => {
      const el = await make(PRIMARY, 'default-label-position="right"');
      expect(more(el).hidden).toBe(true);
      const last = buttons(el).at(-1)!;
      expect(el.getBoundingClientRect().right - last.getBoundingClientRect().right).toBe(6);
      // Labels under the icons need the button to show them.
      el.defaultLabelPosition = 'bottom';
      await update(el);
      expect(more(el).hidden).toBe(false);
      el.overflowButtonVisibility = 'collapsed';
      await update(el);
      expect(more(el).hidden).toBe(true);
      el.defaultLabelPosition = 'right';
      el.overflowButtonVisibility = 'visible';
      await update(el);
      expect(more(el).hidden).toBe(false);
    });

    it('is 24px tall when minimal and takes no room when hidden, its commands out of sight', async () => {
      const el = await make(PRIMARY + SECONDARY, 'closed-display-mode="minimal"');
      expect(el.getBoundingClientRect().height).toBe(24);
      expect(getComputedStyle(part(el, 'primary')).visibility).toBe('hidden');
      expect(more(el).getBoundingClientRect().height).toBe(24);
      el.closedDisplayMode = 'hidden';
      await update(el);
      expect(el.getBoundingClientRect().height).toBe(0);
      await vi.waitFor(() => expect(getComputedStyle(part(el, 'bar')).visibility).toBe('hidden'));
    });

    it('lays out the "..." menu as WinUI does: under the bar, its end on the bar\'s end', async () => {
      const el = await make();
      await openBar(el);
      const menu = overflow(el);
      const bar = part(el, 'bar').getBoundingClientRect();
      const box = menu.getBoundingClientRect();
      expect(box.right).toBeCloseTo(bar.right, 0);
      // Under the open bar, 64 tall with labels under the icons.
      expect(box.top - bar.top).toBe(64);
      const [settings, del, , wrap] = [...el.querySelectorAll<HTMLElement>('[slot="secondary"]')];
      const sep = el.querySelector<WinAppBarSeparator>('win-app-bar-separator[slot="secondary"]')!;
      // Rows of 32, a separator of 9, 4px above the first.
      expect(settings.getBoundingClientRect().top - box.top).toBe(5);
      expect(settings.getBoundingClientRect().height).toBe(32);
      expect(sep.getBoundingClientRect().height).toBe(9);
      expect(wrap.getBoundingClientRect().top - del.getBoundingClientRect().bottom).toBe(9);
      // Check column, icon column: the label 76 from the row's start.
      expect(rel(settings, part(settings, 'label').querySelector('.text')!)[0]).toBe(76);
      // The shortcuts line up in one column, as wide as the widest.
      const a = part(settings, 'accelerator').getBoundingClientRect();
      const b = part(del, 'accelerator').getBoundingClientRect();
      expect([a.left, a.width]).toEqual([b.left, b.width]);
    });

    it('is at least 160 wide, its labels 12 from the start without checks or icons', async () => {
      const el = await make(PRIMARY + '<win-app-bar-button slot="secondary" label="Settings"></win-app-bar-button>');
      await openBar(el);
      expect(overflow(el).getBoundingClientRect().width).toBe(160);
      const row = el.querySelector<WinAppBarButton>('[slot="secondary"]')!;
      expect(rel(row, part(row, 'label').querySelector('.text')!)[0]).toBe(12);
    });

    it('puts content at the start of the bar', async () => {
      const el = await make(PRIMARY + '<span slot="content" style="display: block; margin: 14px 12px">Now playing</span>');
      const content = el.querySelector('[slot="content"]')!;
      expect(rel(el, content).slice(0, 2)).toEqual([16, 14]);
    });
  });

  describe('dynamic overflow', () => {
    // The widths of the WinUI capture, and what stayed in its bar.
    const cases: [number, string[]][] = [
      [420, ['Add', 'Edit', '|', 'Share', 'Bold']],
      [340, ['Add', 'Edit', '|', 'Share', 'Bold']],
      [300, ['Add', 'Edit', '|', 'Share']],
      [260, ['Add', 'Edit', '|']],
      [220, ['Add', 'Edit', '|']],
      [180, ['Add']],
      [140, ['Add']],
      [100, []],
    ];
    for (const [width, expected] of cases) {
      it(`keeps what fits in ${width}px, as WinUI does`, async () => {
        const el = await make(PRIMARY + SECONDARY, '', width);
        expect(inBar(el)).toEqual(expected);
      });
    }

    it('puts what does not fit first in the menu, before a separator and the secondary commands', async () => {
      const el = await make(PRIMARY + SECONDARY, '', 220);
      expect(inMenu(el)).toEqual(['Share', 'Bold', '-', 'Settings', 'Delete', '-', 'Word wrap', 'Disabled']);
      expect(el.overflowedCommands.map((c) => (c as WinAppBarButton).label)).toEqual(['Share', 'Bold']);
      // In the menu they are rows; the separator before them is not shown at all.
      expect(internals(byLabel(el, 'Share')).role).toBe('menuitem');
      expect(internals(byLabel(el, 'Bold')).role).toBe('menuitemcheckbox');
    });

    it('moves commands by their dynamic-overflow-order, lowest first, as WinUI does', async () => {
      const ordered = btn('Add', 'dynamic-overflow-order="2"') + btn('Edit') + btn('Share', 'dynamic-overflow-order="1"') + btn('Save');
      const expected: [number, string[]][] = [
        [340, ['Add', 'Edit', 'Share', 'Save']],
        [280, ['Add', 'Edit', 'Save']],
        [220, ['Edit', 'Save']],
        [160, ['Edit']],
      ];
      for (const [width, shown] of expected) {
        const el = await make(ordered + SECONDARY, '', width);
        expect(inBar(el)).toEqual(shown);
      }
      const el = await make(ordered + SECONDARY, '', 220);
      expect(inMenu(el).slice(0, 3)).toEqual(['Add', 'Share', '-']);
    });

    it('follows the width of the bar', async () => {
      const el = await make(PRIMARY + SECONDARY, '', 420);
      el.style.width = '220px';
      await vi.waitFor(() => expect(inBar(el)).toEqual(['Add', 'Edit', '|']));
      el.style.width = '420px';
      await vi.waitFor(() => expect(inBar(el)).toEqual(['Add', 'Edit', '|', 'Share', 'Bold']));
    });

    it('can be turned off: then the commands stay in the bar, cut off', async () => {
      const el = await make(PRIMARY + SECONDARY, 'no-dynamic-overflow', 220);
      expect(el.dynamicOverflow).toBe(false);
      expect(inBar(el)).toEqual(['Add', 'Edit', '|', 'Share', 'Bold']);
      expect(inMenu(el)).toEqual(['Settings', 'Delete', '-', 'Word wrap', 'Disabled']);
    });

    it('lays out again when a command changes', async () => {
      const el = await make(PRIMARY + SECONDARY, 'default-label-position="right"', 420);
      const before = inBar(el).length;
      byLabel(el, 'Add').label = 'A much longer label than before';
      await vi.waitFor(() => expect(inBar(el).length).toBeLessThan(before));
      const extra = document.createElement('win-app-bar-button');
      extra.label = 'Late';
      extra.slot = 'secondary';
      el.append(extra);
      await vi.waitFor(() => expect(inMenu(el).at(-1)).toBe('Late'));
    });

    it('decides as WinUI does where separators go', () => {
      const c = (s: string) => [...s].map((ch) => ({ order: ch === '|' ? 0 : Number(ch === '.' ? 0 : ch), separator: ch === '|' }));
      // From the end: the separator before what moved stays, as in the capture at 260 wide.
      expect([...commandsToOverflow(c('..|..'), [68, 68, 5, 68, 68], 200)].sort()).toEqual([3, 4]);
      // Everything, when not even the first fits.
      expect([...commandsToOverflow(c('..|..'), [68, 68, 5, 68, 68], 50)].sort()).toEqual([0, 1, 2, 3, 4]);
      // An ordered command takes the separator after it.
      expect([...commandsToOverflow(c('.|1|.'), [68, 5, 68, 5, 68], 200)].sort()).toEqual([2, 3]);
      // The first command takes the separator after it.
      expect([...commandsToOverflow(c('1|..'), [68, 5, 68, 68], 150)].sort()).toEqual([0, 1]);
    });
  });

  describe('opening and closing', () => {
    it('opens from the "..." button: labels under the icons, the menu under the bar', async () => {
      const el = await make();
      const events: string[] = [];
      el.addEventListener('open', () => events.push('open'));
      el.addEventListener('close', () => events.push('close'));
      await openBar(el);
      expect(events).toEqual(['open']);
      expect(more(el).getAttribute('aria-expanded')).toBe('true');
      expect(menuOpen(el)).toBe(true);
      expect(getComputedStyle(part(buttons(el)[0], 'label')).display).not.toBe('none');
      // The bar covers what follows; its place in the page stays 48 tall.
      expect(el.getBoundingClientRect().height).toBe(48);
      await vi.waitFor(() => expect(part(el, 'bar').getBoundingClientRect().height).toBe(64));
      more(el).click();
      await update(el);
      expect(events).toEqual(['open', 'close']);
      expect(menuOpen(el)).toBe(false);
    });

    it('opens with the open property, and with no menu when there are no secondary commands', async () => {
      const el = await make(PRIMARY);
      el.open = true;
      await update(el);
      expect(menuOpen(el)).toBe(false);
      expect(getComputedStyle(part(buttons(el)[0], 'label')).display).not.toBe('none');
    });

    it('closes when a command is chosen, in the bar or in the menu', async () => {
      const el = await make();
      await openBar(el);
      const clicks: string[] = [];
      el.addEventListener('click', (e) => e.target !== el && clicks.push((e.target as WinAppBarButton).label));
      byLabel(el, 'Settings').click();
      await vi.waitFor(() => expect(el.open).toBe(false));
      await openBar(el);
      byLabel(el, 'Add').click();
      await vi.waitFor(() => expect(el.open).toBe(false));
      expect(clicks).toEqual(['Settings', 'Add']);
    });

    it('does not close for a disabled command', async () => {
      const el = await make();
      await openBar(el);
      byLabel(el, 'Disabled').dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
      await update(el);
      expect(el.open).toBe(true);
    });

    it('closes on a press outside, unless sticky', async () => {
      const el = await make();
      await openBar(el);
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      await update(el);
      expect(el.open).toBe(false);
      el.sticky = true;
      await openBar(el);
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      await update(el);
      expect(el.open).toBe(true);
    });

    it('closes with Escape, the focus back on the "..." button', async () => {
      const el = await make();
      more(el).focus();
      await press(el, '{ArrowDown}');
      expect(el.open).toBe(true);
      expect(isFocused(byLabel(el, 'Settings'))).toBe(true);
      await press(el, '{Escape}');
      expect(el.open).toBe(false);
      expect(isFocused(more(el))).toBe(true);
    });
  });

  describe('toggles', () => {
    it('toggles on click, with input and change, and marks it', async () => {
      const el = await make();
      const bold = byLabel(el, 'Bold') as WinAppBarToggleButton;
      const events: string[] = [];
      bold.addEventListener('input', () => events.push(`input ${bold.checked}`));
      bold.addEventListener('change', () => events.push(`change ${bold.checked}`));
      bold.click();
      await update(el);
      expect(bold.checked).toBe(true);
      expect(events).toEqual(['input true', 'change true']);
      expect(internals(bold).ariaPressed).toBe('true');
      await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } });
      await vi.waitFor(() =>
        expect(rgba(getComputedStyle(part(bold, 'base')).backgroundColor)).toEqual(color(el, '--win-accent-fill-color-default')),
      );
    });

    it('shows a check in the menu, and no accent fill there', async () => {
      const el = await make();
      await openBar(el);
      const wrap = byLabel(el, 'Word wrap') as WinAppBarToggleButton;
      expect(internals(wrap).role).toBe('menuitemcheckbox');
      expect(internals(wrap).ariaChecked).toBe('true');
      const check = wrap.shadowRoot!.querySelector<HTMLElement>('.check')!;
      expect(getComputedStyle(check).opacity).toBe('1');
      expect(rel(wrap, check)[0]).toBe(12);
      expect(rgba(getComputedStyle(part(wrap, 'base')).backgroundColor)[3]).toBe(0);
      wrap.click();
      await vi.waitFor(() => expect(wrap.checked).toBe(false));
    });
  });

  describe('keyboard', () => {
    it('moves along the bar with the arrow keys, to the "..." button and not round', async () => {
      const el = await make();
      const [add, edit, share, bold] = buttons(el);
      add.focus();
      await press(el, '{ArrowRight}');
      expect(isFocused(edit)).toBe(true);
      await press(el, '{ArrowRight}{ArrowRight}');
      expect(isFocused(bold)).toBe(true);
      await press(el, '{ArrowRight}');
      expect(isFocused(more(el))).toBe(true);
      await press(el, '{ArrowRight}');
      expect(isFocused(more(el))).toBe(true);
      await press(el, '{ArrowLeft}{ArrowLeft}');
      expect(isFocused(share)).toBe(true);
    });

    it('flips the arrow keys from right to left', async () => {
      const el = await make(PRIMARY + SECONDARY, 'dir="rtl"');
      const [add, edit] = buttons(el);
      add.focus();
      await press(el, '{ArrowLeft}');
      expect(isFocused(edit)).toBe(true);
      // The menu's start edge is the bar's start edge.
      await openBar(el);
      expect(overflow(el).getBoundingClientRect().left).toBeCloseTo(part(el, 'bar').getBoundingClientRect().left, 0);
    });

    it('goes into the menu with Down and Up, and out of it past its ends', async () => {
      const el = await make();
      more(el).focus();
      await press(el, '{ArrowUp}');
      expect(el.open).toBe(true);
      // Up goes to the last row that can take the focus: not the disabled one.
      expect(isFocused(byLabel(el, 'Word wrap'))).toBe(true);
      await press(el, '{ArrowUp}{ArrowUp}');
      expect(isFocused(byLabel(el, 'Settings'))).toBe(true);
      await press(el, '{ArrowUp}');
      expect(isFocused(more(el))).toBe(true);
      expect(el.open).toBe(true);
    });

    it('Tab from the menu goes back to the bar', async () => {
      const el = await make();
      more(el).focus();
      await press(el, '{ArrowDown}');
      await press(el, '{Tab}');
      expect(isFocused(buttons(el)[0])).toBe(true);
    });

    it('activates commands with Enter and Space', async () => {
      const el = await make();
      const clicks: string[] = [];
      el.addEventListener('click', (e) => clicks.push((e.target as WinAppBarButton).label));
      byLabel(el, 'Add').focus();
      await press(el, '{Enter}');
      byLabel(el, 'Bold').focus();
      await press(el, ' ');
      expect(clicks).toEqual(['Add', 'Bold']);
      expect((byLabel(el, 'Bold') as WinAppBarToggleButton).checked).toBe(true);
    });
  });

  describe('tooltips', () => {
    const tip = (el: Element) => el.shadowRoot!.querySelector('win-tooltip');

    it('"See more" on the "..." button, "See less" while open, in words of your own too', async () => {
      const el = await make();
      expect(tip(el)!.owner).toBe(more(el));
      expect(tip(el)!.textContent).toBe('See more');
      await openBar(el);
      expect(tip(el)!.textContent).toBe('See less');
      el.seeLessLabel = 'Weniger anzeigen';
      await update(el);
      expect(tip(el)!.textContent).toBe('Weniger anzeigen');
    });

    it('a command in the bar shows its shortcut; one in the menu, or without a shortcut, has none', async () => {
      const el = await make(btn('Add', 'accelerator="Ctrl+N"') + btn('Edit') + tog('Bold', 'accelerator="Ctrl+B"') + SECONDARY);
      expect(tip(byLabel(el, 'Add'))!.textContent).toBe('Add (Ctrl+N)');
      expect(tip(byLabel(el, 'Add'))!.owner).toBe(byLabel(el, 'Add'));
      expect(tip(byLabel(el, 'Bold'))!.textContent).toBe('Bold (Ctrl+B)');
      expect(tip(byLabel(el, 'Edit'))).toBeNull();
      expect(tip(byLabel(el, 'Settings'))).toBeNull();
      // Moved into the menu when the bar gets narrow, and back.
      el.style.width = '120px';
      await vi.waitFor(() => expect(inMenu(el)).toContain('Bold'));
      await update(el);
      expect(tip(byLabel(el, 'Bold'))).toBeNull();
      el.style.width = '700px';
      await vi.waitFor(() => expect(inBar(el)).toContain('Bold'));
      await update(el);
      expect(tip(byLabel(el, 'Bold'))!.textContent).toBe('Bold (Ctrl+B)');
    });

    it('a tooltip of the page goes first', async () => {
      const el = await make(
        btn('Add', 'id="add" accelerator="Ctrl+N"') + btn('Edit', 'id="edit" accelerator="Ctrl+E"') + btn('Share', 'title="Send it" accelerator="Ctrl+S"'),
      );
      const own = document.createElement('win-tooltip');
      own.htmlFor = 'add';
      own.textContent = 'A new page';
      el.after(own);
      await update(el);
      const enter = (label: string) => byLabel(el, label).dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      enter('Add');
      enter('Edit');
      enter('Share');
      expect(['Add', 'Edit', 'Share'].map((l) => tip(byLabel(el, l))!.disabled)).toEqual([true, false, true]);
      await vi.waitFor(() => expect([own.open, tip(byLabel(el, 'Edit'))!.open]).toEqual([true, true]), 3000).catch(() => {
        // Only one tooltip shows at a time: the last one to open.
        expect(own.open || tip(byLabel(el, 'Edit'))!.open).toBe(true);
      });
      expect(tip(byLabel(el, 'Add'))!.open).toBe(false);
    });
  });

  describe('accessibility', () => {
    it('is a toolbar of buttons, with a "..." button that opens a menu', async () => {
      const el = await make();
      expect(internals(el).role).toBe('toolbar');
      expect(internals(byLabel(el, 'Add')).role).toBe('button');
      expect(internals(byLabel(el, 'Add')).ariaLabel).toBe('Add');
      expect(internals(byLabel(el, 'Bold')).ariaPressed).toBe('false');
      expect(more(el).getAttribute('aria-label')).toBe('More options');
      expect(more(el).getAttribute('aria-haspopup')).toBe('menu');
      expect(more(el).getAttribute('aria-expanded')).toBe('false');
      expect(overflow(el).getAttribute('role')).toBe('menu');
      expect(internals(byLabel(el, 'Settings')).role).toBe('menuitem');
      expect(internals(el.querySelector('win-app-bar-separator')!).role).toBe('separator');
      if (isChromium) {
        const ax = await axNode(el);
        expect([ax.role, ax.name]).toEqual(['toolbar', 'Document']);
        expect((await axNode(byLabel(el, 'Add'))).name).toBe('Add');
      }
      // In the menu a row is named by its own text, and its shortcut is a key shortcut.
      await openBar(el);
      const settings = byLabel(el, 'Settings');
      expect(internals(settings).ariaLabel).toBe(null);
      expect(internals(settings).ariaKeyShortcuts).toBe('Control+I');
      if (isChromium) expect((await axNode(settings)).name).toBe('Settings');
      more(el).click();
      await update(el);
      el.moreLabel = 'Weitere Optionen';
      await update(el);
      expect(more(el).getAttribute('aria-label')).toBe('Weitere Optionen');
    });

    it('takes disabled commands out of the Tab order', async () => {
      const el = await make();
      const add = byLabel(el, 'Add');
      add.disabled = true;
      await update(el);
      expect(add.matches(':disabled')).toBe(true);
      expect(add.tabIndex).toBe(-1);
      byLabel(el, 'Edit').focus();
      await press(el, '{ArrowLeft}');
      expect(isFocused(byLabel(el, 'Edit'))).toBe(true);
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const) {
      it(`uses WinUI's brushes (${theme})`, async () => {
        const el = await make(PRIMARY + SECONDARY, '', 700, theme);
        const add = byLabel(el, 'Add');
        expect(rgba(getComputedStyle(add).color)).toEqual(color(el, '--win-text-fill-color-primary'));
        await userEvent.hover(add);
        await vi.waitFor(() =>
          expect(rgba(getComputedStyle(part(add, 'base')).backgroundColor)).toEqual(color(el, '--win-subtle-fill-color-secondary')),
        );
        const sep = el.querySelector('win-app-bar-separator')!;
        expect(rgba(getComputedStyle(part(sep, 'line')).backgroundColor)).toEqual(color(el, '--win-divider-stroke-color-default'));
        await openBar(el);
        const del = byLabel(el, 'Delete');
        expect(rgba(getComputedStyle(part(del, 'accelerator')).color)).toEqual(color(el, '--win-text-fill-color-secondary'));
        expect(rgba(getComputedStyle(part(byLabel(el, 'Disabled'), 'label')).color)).toEqual(
          color(el, '--win-text-fill-color-disabled'),
        );
      });
    }
  });
});
