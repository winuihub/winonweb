import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { WinNavigationView, WinNavigationViewItem } from '../src/index.js';
import { axNode, cleanup, fixture, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

/** Views are wide: the default frame is a phone's. */
beforeAll(() => page.viewport(1200, 800));
afterAll(() => page.viewport(414, 896));
afterEach(async () => {
  cleanup();
  await userEvent.click(document.body, { position: { x: 1150, y: 790 } }).catch(() => {});
});

const rect = (el: Element) => el.getBoundingClientRect();
const items = (nav: Element) => [...nav.querySelectorAll('win-navigation-view-item')];
const item = (nav: Element, name: string): WinNavigationViewItem => {
  const found = items(nav).find((i) => i.label === name);
  if (!found) throw new Error(`no item "${name}"`);
  return found;
};
const row = (i: Element) => part(i, 'row');
const toggle = (nav: Element) => part(nav, 'toggle-button');
const hasPart = (nav: Element, name: string) => !!nav.shadowRoot!.querySelector(`[part~="${name}"]`);
const bg = (el: Element) => rgba(getComputedStyle(el).backgroundColor);
const token = (el: Element, name: string) => rgba(tokenValue(el, name));
const flyout = (i: Element) => shadow(i, '.popup');
const indicators = (nav: WinNavigationView) =>
  [...items(nav), nav.settingsItem].filter((i) => i.shadowRoot?.querySelector('.indicator.on')).map((i) => i.label);
const focused = () => {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement && el.localName !== 'win-navigation-view-item') el = el.shadowRoot.activeElement;
  return el as WinNavigationViewItem | null;
};

/** Every animation under `root`, shadow trees included. */
function animations(root: Document | ShadowRoot = document): Animation[] {
  const inner = [...root.querySelectorAll('*')].flatMap((el) => (el.shadowRoot ? animations(el.shadowRoot) : []));
  return [...root.getAnimations(), ...inner];
}

/** Everything rendered, and every animation and its aftermath over. */
async function rest(nav?: Element): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await settle();
    if (nav && 'updateComplete' in nav) await (nav as WinNavigationView).updateComplete;
    for (const a of animations()) a.finish();
    await nextFrame();
  }
  await settle();
}

const log = (nav: Element) => {
  const seen: string[] = [];
  for (const name of ['iteminvoked', 'selectionchanged', 'backrequested', 'displaymodechanged', 'paneopening', 'paneopened', 'paneclosing', 'paneclosed', 'expanding', 'collapsed']) {
    nav.addEventListener(name, (e) => {
      const d = (e as CustomEvent).detail ?? {};
      seen.push([name, d.item?.label, d.displayMode].filter(Boolean).join(' '));
    });
  }
  return seen;
};

const MENU = `
  <win-navigation-view-item slot="menu" icon="&#xE80F;" selected>Home</win-navigation-view-item>
  <win-navigation-view-item slot="menu" icon="&#xE77B;">Account
    <win-navigation-view-item slot="menu" icon="&#xE715;">Mail</win-navigation-view-item>
    <win-navigation-view-item slot="menu" icon="&#xE787;">Calendar</win-navigation-view-item>
  </win-navigation-view-item>
  <win-navigation-view-item slot="menu" icon="&#xE7C3;" no-select>Options
    <win-navigation-view-item slot="menu">Create</win-navigation-view-item>
  </win-navigation-view-item>
  <win-navigation-view-item slot="footer-menu" icon="&#xE897;">Help</win-navigation-view-item>
  <p id="page">Page <button id="inside">inside</button></p>`;

async function view(attrs = '', body = MENU, width = 800, dir = 'ltr'): Promise<WinNavigationView> {
  const box = await fixture(
    `<div dir="${dir}" style="position: absolute; left: 10px; top: 20px; width: ${width}px; height: 500px"><win-navigation-view ${attrs}>${body}</win-navigation-view></div>`,
  );
  const nav = box.firstElementChild as WinNavigationView;
  await nav.updateComplete;
  return nav;
}

describe('win-navigation-view', () => {
  describe('modes', () => {
    it('follows its width: expanded from 1008, compact from 641, minimal below', async () => {
      for (const [width, mode, open] of [
        [1008, 'expanded', true],
        [1007, 'compact', false],
        [641, 'compact', false],
        [640, 'minimal', false],
      ] as const) {
        const nav = await view('', MENU, width);
        expect([width, nav.displayMode, nav.paneOpen]).toEqual([width, mode, open]);
        expect(nav.matches(`:state(${mode})`)).toBe(true);
        cleanup();
      }
    });

    it('takes its thresholds from the page', async () => {
      const nav = await view('compact-mode-threshold-width="200" expanded-mode-threshold-width="500"', MENU, 600);
      expect(nav.displayMode).toBe('expanded');
    });

    it('changes with the width, and says so once', async () => {
      const nav = await view('', MENU, 1100);
      const seen = log(nav);
      nav.parentElement!.style.width = '700px';
      await vi.waitFor(() => expect(nav.displayMode).toBe('compact'));
      await rest(nav);
      expect(nav.paneOpen).toBe(false);
      expect(seen).toEqual(['paneclosing', 'displaymodechanged compact', 'paneclosed']);
      nav.parentElement!.style.width = '1100px';
      await vi.waitFor(() => expect(nav.displayMode).toBe('expanded'));
      await rest(nav);
      expect(nav.paneOpen).toBe(true);
    });

    it('stays closed at full width once the user closed it there', async () => {
      const nav = await view('', MENU, 1100);
      await userEvent.click(toggle(nav));
      await rest(nav);
      expect(nav.paneOpen).toBe(false);
      for (const [width, mode] of [['700px', 'compact'], ['1100px', 'expanded']] as const) {
        nav.parentElement!.style.width = width;
        await vi.waitFor(() => expect(nav.displayMode).toBe(mode));
        await rest(nav);
      }
      expect(nav.paneOpen).toBe(false);
    });

    it('keeps to a fixed pane display mode, whatever the width', async () => {
      for (const [attr, mode] of [['left', 'expanded'], ['left-compact', 'compact'], ['left-minimal', 'minimal'], ['top', 'minimal']]) {
        const nav = await view(`pane-display-mode="${attr}"`);
        expect([attr, nav.displayMode]).toEqual([attr, mode]);
        cleanup();
      }
    });

    it('starts closed with pane-closed, and fires nothing while starting', async () => {
      const box = document.createElement('div');
      document.body.append(box);
      const seen = log(box);
      for (const name of ['selectionchanged', 'paneopening', 'paneclosing', 'displaymodechanged'])
        box.addEventListener(name, () => seen.push(`captured ${name}`), true);
      box.innerHTML = `<div style="width: 1100px; height: 400px"><win-navigation-view pane-closed>${MENU}</win-navigation-view></div>`;
      const nav = box.querySelector('win-navigation-view')!;
      await rest(nav);
      expect(nav.paneOpen).toBe(false);
      expect(nav.displayMode).toBe('expanded');
      expect(seen).toEqual([]);
      box.remove();
    });

    it('moves between every mode and back without losing an item', async () => {
      const nav = await view('pane-display-mode="left" header="Head"');
      for (const mode of ['top', 'left-compact', 'top', 'left-minimal', 'left', 'left-compact', 'left'] as const) {
        nav.paneDisplayMode = mode;
        await rest(nav);
        const shown = items(nav).filter((i) => i.slot === 'menu' && i.parentElement === nav);
        const visible = shown.filter((i) => i.assignedSlot && (mode === 'left-minimal' || rect(i).height > 0));
        expect([mode, visible.length]).toEqual([mode, 3]);
        expect(indicators(nav)).toEqual(['Home']);
      }
      expect(rect(row(item(nav, 'Home'))).width).toBe(312);
    });
  });

  describe('left layout', () => {
    it('gives the open pane 320 and its items a pitch of 40', async () => {
      const nav = await view('pane-display-mode="left"');
      const o = rect(nav);
      const at = (el: Element) => [rect(el).x - o.x, rect(el).y - o.y, rect(el).width, rect(el).height];
      expect(at(part(nav, 'back-button'))).toEqual([4, 6, 40, 36]);
      expect(at(toggle(nav))).toEqual([4, 46, 40, 36]);
      expect(at(row(item(nav, 'Home')))).toEqual([4, 86, 312, 36]);
      expect(at(row(item(nav, 'Account')))).toEqual([4, 126, 312, 36]);
      expect(at(row(item(nav, 'Help')))).toEqual([4, 418, 312, 36]);
      expect(at(row(nav.settingsItem))).toEqual([4, 458, 312, 36]);
      expect(at(part(nav, 'content'))).toEqual([320, 0, 480, 500]);
    });

    it('moves up without its buttons', async () => {
      const nav = await view('pane-display-mode="left" back-button="collapsed"');
      const top = () => rect(row(item(nav, 'Home'))).y - rect(nav).y;
      expect(top()).toBe(46);
      nav.paneToggleVisible = false;
      await rest(nav);
      expect(top()).toBe(6);
    });

    it('closes to a strip of 48 with the icons only', async () => {
      const nav = await view('pane-display-mode="left-compact"');
      expect(rect(part(nav, 'content')).x - rect(nav).x).toBe(48);
      const home = item(nav, 'Home');
      expect(rect(row(home)).width).toBe(40);
      expect(getComputedStyle(part(home, 'label')).display).toBe('none');
      expect(row(home).getAttribute('aria-label')).toBe('Home');
    });

    it('opens a compact pane over the content, which holds still', async () => {
      const nav = await view('pane-display-mode="left-compact"');
      const before = rect(part(nav, 'content')).x;
      nav.paneOpen = true;
      await rest(nav);
      expect(rect(part(nav, 'content')).x).toBe(before);
      expect(rect(part(nav, 'pane')).width).toBe(320);
      expect(getComputedStyle(shadow(nav, '.fill')).display).toBe('block');
      expect(part(nav, 'content').inert).toBe(true);
      nav.paneOpen = false;
      await rest(nav);
      expect(getComputedStyle(shadow(nav, '.fill')).display).toBe('none');
      expect(part(nav, 'content').inert).toBe(false);
    });

    it('hides a closed minimal pane and leaves its buttons side by side', async () => {
      const nav = await view('pane-display-mode="left-minimal"');
      expect(getComputedStyle(part(nav, 'pane')).visibility).toBe('hidden');
      const x = (el: Element) => rect(el).x - rect(nav).x;
      expect([x(part(nav, 'back-button')), x(toggle(nav))]).toEqual([4, 48]);
      expect(x(part(nav, 'content'))).toBe(0);
      nav.paneOpen = true;
      await rest(nav);
      expect(getComputedStyle(part(nav, 'pane')).visibility).toBe('visible');
      expect(hasPart(nav, 'back-button')).toBe(false);
      await userEvent.click(part(nav, 'close-button'));
      await rest(nav);
      expect(nav.paneOpen).toBe(false);
    });

    it('takes other pane lengths', async () => {
      const nav = await view('pane-display-mode="left" open-pane-length="240" compact-pane-length="60"');
      expect(rect(part(nav, 'pane')).width).toBe(240);
      nav.paneOpen = false;
      await rest(nav);
      expect(rect(part(nav, 'pane')).width).toBe(60);
      expect(rect(part(nav, 'content')).x - rect(nav).x).toBe(60);
      expect(rect(part(item(nav, 'Home'), 'icon')).width).toBe(52);
    });

    it('puts the title in the toggle, or alone without one', async () => {
      const nav = await view('pane-display-mode="left" pane-title="App"');
      expect(toggle(nav).textContent).toContain('App');
      expect(rect(toggle(nav)).width).toBe(312);
      // What is read on it is in its name, for people who tell the computer what to click.
      expect(toggle(nav).getAttribute('aria-label')).toMatch(/^App, Close/);
      nav.paneToggleVisible = false;
      await rest(nav);
      expect(shadow(nav, '.head .title').textContent).toBe('App');
    });

    it('shows what the page puts in the pane over the acrylic of an open overlay', async () => {
      const nav = await view(
        'pane-display-mode="left-compact"',
        ['pane-header', 'pane-custom-content', 'pane-footer'].map((s) => `<span slot="${s}">Text</span>`).join(''),
      );
      nav.paneOpen = true;
      await rest(nav);
      const fill = shadow(nav, '.fill');
      expect(getComputedStyle(fill).display).toBe('block');
      // What a press would hit is what is painted on top.
      fill.style.pointerEvents = 'auto';
      for (const text of nav.querySelectorAll('span')) {
        const r = rect(text);
        const hit = nav.shadowRoot!.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        expect(hit).toContain(fill);
        expect(hit.indexOf(shadow(nav, '.pane'))).toBeLessThan(hit.indexOf(fill));
      }
    });

    it('shares the room between two long lists, with a separator and scrolling', async () => {
      const many = (slot: string, n: number, name: string) =>
        Array.from({ length: n }, (_, i) => `<win-navigation-view-item slot="${slot}">${name} ${i}</win-navigation-view-item>`).join('');
      const nav = await view('pane-display-mode="left" no-settings', many('menu', 12, 'M') + many('footer-menu', 12, 'F'));
      const height = (name: string) => rect(shadow(nav, `.list.${name}`)).height;
      expect(shadow(nav, '.split').hidden).toBe(false);
      expect(height('menu')).toBeCloseTo(height('footer'), 0);
      expect(shadow(nav, '.list.menu').scrollHeight).toBeGreaterThan(height('menu'));
      // A footer that needs less than half keeps what it needs.
      for (const i of items(nav).filter((e) => e.slot === 'footer-menu').slice(2)) i.remove();
      await rest(nav);
      expect(height('footer')).toBe(80);
      expect(height('menu')).toBeGreaterThan(250);
    });

    it('mirrors right to left', async () => {
      const nav = await view('pane-display-mode="left"', MENU, 800, 'rtl');
      expect(rect(nav).right - rect(part(nav, 'pane')).right).toBe(0);
      expect(rect(part(nav, 'content')).x).toBe(rect(nav).x);
      expect(getComputedStyle(part(nav, 'content')).borderRightWidth).not.toBe('0px');
    });
  });

  describe('header and content', () => {
    it('names the page 56 and 44 from the corner', async () => {
      const nav = await view('pane-display-mode="top" header="Title"');
      const content = rect(part(nav, 'content'));
      const header = part(nav, 'header');
      expect(header.textContent).toBe('Title');
      expect(rect(header).x - content.x).toBe(56);
      expect(rect(header).y - content.y).toBe(45);
    });

    it('shows no header without one, nor outside minimal when it need not', async () => {
      const nav = await view('pane-display-mode="left"');
      expect(hasPart(nav, 'header')).toBe(false);
      nav.header = 'Title';
      nav.alwaysShowHeader = false;
      await rest(nav);
      expect(hasPart(nav, 'header')).toBe(false);
      nav.paneDisplayMode = 'left-minimal';
      await rest(nav);
      expect(hasPart(nav, 'header')).toBe(true);
    });

    it('takes a rich header', async () => {
      const nav = await view('pane-display-mode="left"', `<h1 slot="header">Rich</h1>${MENU}`);
      expect(rect(nav.querySelector('h1')!).height).toBeGreaterThan(20);
    });

    it('leaves only the content without a pane', async () => {
      const nav = await view('no-pane');
      expect(hasPart(nav, 'pane')).toBe(false);
      expect(rect(part(nav, 'content')).width).toBe(800);
      expect(rect(nav.querySelector('#page')!).height).toBeGreaterThan(0);
    });
  });

  describe('selection', () => {
    it('starts with the item marked selected', async () => {
      const nav = await view('pane-display-mode="left"');
      expect(nav.selectedItem).toBe(item(nav, 'Home'));
      expect(indicators(nav)).toEqual(['Home']);
      expect(row(item(nav, 'Home')).getAttribute('aria-current')).toBe('page');
      expect(bg(row(item(nav, 'Home')))).toEqual(token(nav, '--win-subtle-fill-color-secondary'));
    });

    it('selects a pressed item, in the order WinUI reports it', async () => {
      const nav = await view('pane-display-mode="left"');
      const seen = log(nav);
      await userEvent.click(row(item(nav, 'Help')));
      await rest(nav);
      expect(seen).toEqual(['iteminvoked Help', 'selectionchanged Help']);
      expect(items(nav).filter((i) => i.selected).map((i) => i.label)).toEqual(['Help']);
      await userEvent.click(row(item(nav, 'Help')));
      expect(seen.at(-1)).toBe('iteminvoked Help');
      expect(seen.length).toBe(3);
    });

    it('reports the previous item and the settings item', async () => {
      const nav = await view('pane-display-mode="left"');
      const details: unknown[] = [];
      nav.addEventListener('selectionchanged', (e) => details.push((e as CustomEvent).detail));
      const home = item(nav, 'Home');
      await userEvent.click(row(nav.settingsItem));
      expect(details).toEqual([{ item: nav.settingsItem, previous: home, isSettings: true, transition: 'entrance' }]);
      expect(nav.selectedItem).toBe(nav.settingsItem);
    });

    it('says from which side the page should come, with the pane at the top', async () => {
      const seen: string[] = [];
      for (const mode of ['top', 'left']) {
        const nav = await view(`pane-display-mode="${mode}"`);
        nav.addEventListener('selectionchanged', (e) => seen.push((e as CustomEvent).detail.transition));
        const [first, second] = items(nav).filter((i) => i.slot === 'menu' && i.selectsOnInvoked) as WinNavigationViewItem[];
        nav.selectedItem = second;
        nav.selectedItem = first;
        nav.selectedItem = nav.settingsItem;
        nav.selectedItem = second;
      }
      expect(seen).toEqual(['from-right', 'from-left', 'entrance', 'entrance', 'entrance', 'entrance', 'entrance', 'entrance']);
    });

    it('is set by the view or by the item', async () => {
      const nav = await view('pane-display-mode="left"');
      nav.selectedItem = item(nav, 'Account');
      await rest(nav);
      expect(item(nav, 'Account').selected).toBe(true);
      expect(item(nav, 'Home').selected).toBe(false);
      item(nav, 'Help').selected = true;
      await rest(nav);
      expect(nav.selectedItem).toBe(item(nav, 'Help'));
      expect(indicators(nav)).toEqual(['Help']);
      nav.selectedItem = null;
      await rest(nav);
      expect(indicators(nav)).toEqual([]);
    });

    it('invokes a command without selecting it', async () => {
      const nav = await view('pane-display-mode="left"');
      const seen = log(nav);
      await userEvent.click(row(item(nav, 'Options')));
      await rest(nav);
      expect(seen).toEqual(['iteminvoked Options', 'expanding Options']);
      expect(nav.selectedItem).toBe(item(nav, 'Home'));
    });

    it('drops a removed item, and takes items added later', async () => {
      const nav = await view('pane-display-mode="left"');
      const seen = log(nav);
      item(nav, 'Home').remove();
      await rest(nav);
      expect(nav.selectedItem).toBe(null);
      expect(seen).toEqual(['selectionchanged']);
      const added = document.createElement('win-navigation-view-item');
      added.slot = 'menu';
      added.textContent = 'New';
      added.selected = true;
      nav.prepend(added);
      await rest(nav);
      expect(nav.selectedItem).toBe(added);
      expect(rect(row(added)).y).toBeLessThan(rect(row(item(nav, 'Account'))).y);
    });

    it('shows the indicator on the parent that hides the selected child', async () => {
      const nav = await view('pane-display-mode="left"');
      item(nav, 'Account').expanded = true;
      nav.selectedItem = item(nav, 'Calendar');
      await rest(nav);
      expect(indicators(nav)).toEqual(['Calendar']);
      item(nav, 'Account').expanded = false;
      await rest(nav);
      expect(indicators(nav)).toEqual(['Account']);
      nav.paneDisplayMode = 'top';
      await rest(nav);
      expect(indicators(nav)).toEqual(['Account']);
    });

    it('slides the indicator between items, and to another level', async () => {
      const nav = await view('pane-display-mode="left"');
      const bar = (name: string) => item(nav, name).shadowRoot!.querySelector('.indicator')!;
      nav.selectedItem = item(nav, 'Help');
      await nav.updateComplete;
      expect(bar('Home').getAnimations()).toHaveLength(1);
      const [move] = bar('Help').getAnimations();
      expect((move.effect as KeyframeEffect).getTiming().duration).toBe(600);
      move.pause();
      // At a third it spans the whole way from the old item to the new one.
      move.currentTime = 200;
      const span = rect(bar('Help'));
      expect(span.top).toBeCloseTo(rect(row(item(nav, 'Home'))).top + 10, 0);
      expect(span.bottom).toBeGreaterThan(rect(row(item(nav, 'Help'))).bottom - 14);
      await rest(nav);
    });
  });

  describe('children', () => {
    it('opens and closes them in place, 31 further in', async () => {
      const nav = await view('pane-display-mode="left"');
      const seen = log(nav);
      const account = item(nav, 'Account');
      const below = () => rect(item(nav, 'Options')).y - rect(account).y;
      expect(below()).toBe(40);
      await userEvent.click(shadow(account, '.chevron-box'));
      await rest(nav);
      expect(account.expanded).toBe(true);
      expect(below()).toBe(120);
      const icon = (n: string) => rect(part(item(nav, n), 'icon')).x;
      expect(icon('Mail') - icon('Account')).toBe(31);
      expect(rect(row(item(nav, 'Mail'))).width).toBe(312);
      await userEvent.click(shadow(account, '.chevron-box'));
      await rest(nav);
      expect(below()).toBe(40);
      expect(seen).toEqual(['expanding Account', 'collapsed Account']);
    });

    it('slides the items below to their place', async () => {
      const nav = await view('pane-display-mode="left"');
      item(nav, 'Account').expanded = true;
      await nav.updateComplete;
      const [move] = item(nav, 'Options').getAnimations();
      expect((move.effect as KeyframeEffect).getKeyframes()[0].transform).toBe('translateY(-80px)');
      expect((move.effect as KeyframeEffect).getTiming().duration).toBe(200);
    });

    it('does not cut off the items that still slide up', async () => {
      const nav = await view('pane-display-mode="left"');
      const list = shadow(nav, '.list.menu');
      const end = rect(list).bottom;
      item(nav, 'Account').expanded = true;
      await rest(nav);
      item(nav, 'Account').expanded = false;
      await nav.updateComplete;
      expect(rect(list).bottom).toBe(end);
      expect(end).toBeGreaterThan(rect(items(nav).filter((i) => i.slot === 'menu' && i.parentElement === nav).at(-1)!).bottom + 80);
    });

    it('selects a parent and opens it with one press', async () => {
      const nav = await view('pane-display-mode="left"');
      await userEvent.click(part(item(nav, 'Account'), 'label'));
      await rest(nav);
      expect(nav.selectedItem).toBe(item(nav, 'Account'));
      expect(item(nav, 'Account').expanded).toBe(true);
    });

    it('lets the page fill them in on expanding', async () => {
      const nav = await view('pane-display-mode="left"', '<win-navigation-view-item slot="menu" has-unrealized-children>Later</win-navigation-view-item>');
      const later = item(nav, 'Later');
      expect(getComputedStyle(shadow(later, '.chevron-box')).display).toBe('flex');
      nav.addEventListener('expanding', (e) => {
        const child = document.createElement('win-navigation-view-item');
        child.slot = 'menu';
        child.textContent = 'Now';
        (e as CustomEvent).detail.item.append(child);
      });
      await userEvent.click(row(later));
      await rest(nav);
      expect(rect(row(item(nav, 'Now'))).height).toBe(36);
    });

    it('opens them in a flyout from a closed pane', async () => {
      const nav = await view('pane-display-mode="left-compact"');
      const account = item(nav, 'Account');
      await userEvent.click(row(account));
      await rest(nav);
      expect(account.expanded).toBe(true);
      expect(flyout(account).matches(':popover-open')).toBe(true);
      const mail = rect(row(item(nav, 'Mail')));
      expect(mail.x).toBeGreaterThan(rect(nav).x + 48);
      expect(focused()).toBe(item(nav, 'Mail'));
      await userEvent.click(row(item(nav, 'Calendar')));
      await rest(nav);
      expect(account.expanded).toBe(false);
      expect(nav.selectedItem).toBe(item(nav, 'Calendar'));
      expect(indicators(nav)).toEqual(['Account']);
    });

    it('dismisses the flyout with Escape, a press elsewhere or a press on its item', async () => {
      const nav = await view('pane-display-mode="top"');
      const account = item(nav, 'Account');
      await userEvent.click(row(account));
      await rest(nav);
      await userEvent.keyboard('{Escape}');
      await rest(nav);
      expect(account.expanded).toBe(false);
      expect(focused()).toBe(account);
      await userEvent.click(row(account));
      await rest(nav);
      await userEvent.click(nav.querySelector('#page')!);
      await rest(nav);
      expect(account.expanded).toBe(false);
      await userEvent.click(row(account));
      await rest(nav);
      expect(account.expanded).toBe(true);
      await userEvent.click(row(account));
      await rest(nav);
      expect(account.expanded).toBe(false);
    });

    it('shows one flyout at a time', async () => {
      const nav = await view('pane-display-mode="top"');
      item(nav, 'Account').expanded = true;
      await rest(nav);
      item(nav, 'Options').expanded = true;
      await rest(nav);
      expect(item(nav, 'Account').expanded).toBe(false);
      expect(flyout(item(nav, 'Options')).matches(':popover-open')).toBe(true);
    });

    it('closes open parents with the pane, and opens them again with it', async () => {
      const nav = await view('pane-display-mode="left"');
      item(nav, 'Account').expanded = true;
      await rest(nav);
      nav.paneOpen = false;
      await rest(nav);
      expect(item(nav, 'Account').expanded).toBe(false);
      nav.paneOpen = true;
      await rest(nav);
      expect(item(nav, 'Account').expanded).toBe(true);
      expect(rect(row(item(nav, 'Mail'))).height).toBe(36);
    });
  });

  describe('top layout', () => {
    const wide = Array.from({ length: 6 }, (_, i) => `<win-navigation-view-item slot="menu" ${i ? '' : 'selected'}>Menu Item ${i}</win-navigation-view-item>`).join('');
    const inBar = (nav: Element) => items(nav).filter((i) => i.layout.position === 'top').map((i) => i.label);
    const inMenu = (nav: Element) => items(nav).filter((i) => i.layout.position === 'overflow').map((i) => i.label);
    const more = (nav: Element) => part(nav, 'more-button');

    it('is a bar of 48 with items of 44, then the content', async () => {
      const nav = await view('pane-display-mode="top"');
      const o = rect(nav);
      const home = rect(row(item(nav, 'Home')));
      expect([home.x - o.x, home.y - o.y, home.height]).toEqual([48, 2, 44]);
      expect(rect(row(nav.settingsItem)).width).toBe(36);
      expect(o.right - rect(row(nav.settingsItem)).right).toBe(6);
      expect(rect(part(nav, 'content')).y - o.y).toBe(48);
      expect(hasPart(nav, 'toggle-button')).toBe(false);
    });

    it('rounds each item up to whole device pixels', async () => {
      const nav = await view('pane-display-mode="top"');
      for (const i of items(nav).filter((e) => e.parentElement === nav)) {
        const w = rect(row(i)).width * devicePixelRatio;
        expect(Math.abs(w - Math.round(w))).toBeLessThan(0.05);
      }
    });

    it('marks the selected item with the bar below it alone', async () => {
      const nav = await view('pane-display-mode="top"');
      const home = item(nav, 'Home');
      expect(bg(row(home))[3]).toBe(0);
      const bar = rect(shadow(home, '.indicator'));
      expect([bar.width, bar.height, rect(row(home)).bottom - bar.bottom]).toEqual([16, 3, 4]);
    });

    it('moves what does not fit into the More menu, and back', async () => {
      const nav = await view('pane-display-mode="top"', wide, 500);
      expect(more(nav).hidden).toBe(false);
      const kept = inBar(nav).length;
      expect(kept).toBeGreaterThan(1);
      expect(inMenu(nav)).toHaveLength(6 - kept);
      const last = rect(items(nav)[kept - 1]).right;
      expect(last).toBeLessThanOrEqual(rect(more(nav)).left + 0.1);
      nav.parentElement!.style.width = '1000px';
      await vi.waitFor(() => expect(inMenu(nav)).toEqual([]));
      await rest(nav);
      expect(more(nav).hidden).toBe(true);
      nav.parentElement!.style.width = '360px';
      await vi.waitFor(() => expect(inBar(nav).length).toBeLessThan(kept));
    });

    it('opens the More menu and brings the selected item into the bar', async () => {
      const nav = await view('pane-display-mode="top"', wide, 500);
      await userEvent.click(more(nav));
      await rest(nav);
      expect(more(nav).getAttribute('aria-expanded')).toBe('true');
      const last = item(nav, 'Menu Item 5');
      expect(rect(row(last)).height).toBe(36);
      expect(rect(row(last)).y).toBeGreaterThan(rect(more(nav)).bottom);
      await userEvent.click(row(last));
      await rest(nav);
      expect(more(nav).getAttribute('aria-expanded')).toBe('false');
      expect(inBar(nav)).toContain('Menu Item 5');
      expect(inBar(nav)[0]).toBe('Menu Item 0');
      expect(indicators(nav)).toEqual(['Menu Item 5']);
      expect(focused()).toBe(last);
    });

    it('opens children in place inside the More menu', async () => {
      const nested = wide + '<win-navigation-view-item slot="menu">Parent<win-navigation-view-item slot="menu">Child</win-navigation-view-item></win-navigation-view-item>';
      const nav = await view('pane-display-mode="top"', nested, 500);
      await userEvent.click(more(nav));
      await rest(nav);
      await userEvent.click(shadow(item(nav, 'Parent'), '.chevron-box'));
      await rest(nav);
      const [parent, child] = [item(nav, 'Parent'), item(nav, 'Child')];
      expect(rect(row(child)).y).toBe(rect(row(parent)).bottom);
      expect(nav.shadowRoot!.querySelector('.popup')!.matches(':popover-open')).toBe(true);
    });

    it('keeps the search box and the footers whole', async () => {
      const nav = await view(
        'pane-display-mode="top"',
        `${wide}<win-text-box slot="auto-suggest-box"></win-text-box><span slot="pane-footer">Foot</span>`,
        700,
      );
      expect(rect(nav.querySelector('win-text-box')!).width).toBe(216);
      expect(rect(nav.querySelector('span')!).right).toBeLessThanOrEqual(rect(row(nav.settingsItem)).left);
      expect(inMenu(nav).length).toBeGreaterThan(0);
    });
  });

  describe('pane', () => {
    it('opens and closes with its button, and reports each step', async () => {
      const nav = await view('pane-display-mode="left-compact"');
      const seen = log(nav);
      await userEvent.click(toggle(nav));
      await rest(nav);
      expect(nav.paneOpen).toBe(true);
      expect(toggle(nav).getAttribute('aria-expanded')).toBe('true');
      await userEvent.click(toggle(nav));
      await rest(nav);
      expect(seen).toEqual(['paneopening', 'paneopened', 'paneclosing', 'paneclosed']);
    });

    it('can be kept open', async () => {
      const nav = await view('pane-display-mode="left-compact"');
      nav.paneOpen = true;
      await rest(nav);
      nav.addEventListener('paneclosing', (e) => e.preventDefault(), { once: true });
      nav.paneOpen = false;
      await rest(nav);
      expect(nav.paneOpen).toBe(true);
      expect(nav.hasAttribute('pane-closed')).toBe(false);
      nav.paneOpen = false;
      await rest(nav);
      expect(nav.paneOpen).toBe(false);
    });

    it('closes over the content on a press outside, Escape, and a choice', async () => {
      const nav = await view('pane-display-mode="left-minimal"');
      const open = async () => {
        nav.paneOpen = true;
        await rest(nav);
      };
      await open();
      await userEvent.click(shadow(nav, '.dismiss'), { position: { x: 600, y: 300 } });
      await rest(nav);
      expect(nav.paneOpen).toBe(false);
      await open();
      item(nav, 'Home').focus();
      await userEvent.keyboard('{Escape}');
      await rest(nav);
      expect(nav.paneOpen).toBe(false);
      expect(nav.shadowRoot!.activeElement).toBe(toggle(nav));
      await open();
      await userEvent.click(row(item(nav, 'Account')));
      await rest(nav);
      expect(nav.paneOpen).toBe(true);
      await userEvent.click(row(item(nav, 'Mail')));
      await rest(nav);
      expect(nav.paneOpen).toBe(false);
    });

    it('stays open at full width whatever is chosen', async () => {
      const nav = await view('pane-display-mode="left"');
      await userEvent.click(row(item(nav, 'Help')));
      item(nav, 'Help').focus();
      await userEvent.keyboard('{Escape}');
      await rest(nav);
      expect(nav.paneOpen).toBe(true);
    });

    it('times its motion as WinUI does', async () => {
      const nav = await view('pane-display-mode="left-compact"');
      const timing = async (open: boolean) => {
        nav.paneOpen = open;
        await settle();
        await wait(0);
        const t = (shadow(nav, '.fill').getAnimations()[0].effect as KeyframeEffect).getTiming();
        await rest(nav);
        return t.duration;
      };
      expect(await timing(true)).toBe(350);
      expect(await timing(false)).toBe(120);
    });

    it('opens to the search box from the strip of icons', async () => {
      const nav = await view('pane-display-mode="left-compact"', `${MENU}<win-text-box slot="auto-suggest-box"></win-text-box>`);
      const box = nav.querySelector('win-text-box')!;
      expect(rect(box).height).toBe(0);
      await userEvent.click(part(nav, 'search-button'));
      await rest(nav);
      expect(nav.paneOpen).toBe(true);
      expect(rect(box).width).toBe(288);
      expect(document.activeElement).toBe(box);
    });

    it('asks to go back only when it can', async () => {
      const nav = await view('pane-display-mode="left"');
      const seen = log(nav);
      const back = part(nav, 'back-button') as HTMLButtonElement;
      expect(back.disabled).toBe(true);
      nav.backEnabled = true;
      await rest(nav);
      await userEvent.click(back);
      expect(seen).toEqual(['backrequested']);
      nav.backButton = 'collapsed';
      await rest(nav);
      expect(hasPart(nav, 'back-button')).toBe(false);
    });
  });

  describe('keyboard', () => {
    it('has a tab stop in each list, on the selected item', async () => {
      const nav = await view('pane-display-mode="left"');
      const stops = () => [...items(nav), nav.settingsItem].filter((i) => row(i).getAttribute('tabindex') === '0').map((i) => i.label);
      expect(stops()).toEqual(['Home', 'Help']);
      nav.selectedItem = item(nav, 'Account');
      await rest(nav);
      expect(stops()).toEqual(['Account', 'Help']);
    });

    it('walks both lists with the arrows, through open children', async () => {
      const nav = await view('pane-display-mode="left"');
      item(nav, 'Account').expanded = true;
      await rest(nav);
      item(nav, 'Home').focus();
      const path = [];
      for (let i = 0; i < 7; i++) {
        await userEvent.keyboard('{ArrowDown}');
        path.push(focused()?.label);
      }
      expect(path).toEqual(['Account', 'Mail', 'Calendar', 'Options', 'Help', 'Settings', 'Settings']);
      await userEvent.keyboard('{Home}');
      expect(focused()?.label).toBe('Help');
      await userEvent.keyboard('{ArrowUp}');
      expect(focused()?.label).toBe('Options');
      await userEvent.keyboard('{Home}');
      expect(focused()?.label).toBe('Home');
    });

    it('uses left and right in the bar, mirrored right to left', async () => {
      for (const [dir, key] of [['ltr', 'ArrowRight'], ['rtl', 'ArrowLeft']]) {
        const nav = await view('pane-display-mode="top"', MENU, 800, dir);
        item(nav, 'Home').focus();
        await userEvent.keyboard(`{${key}}`);
        expect([dir, focused()?.label]).toEqual([dir, 'Account']);
        cleanup();
      }
    });

    it('skips disabled items', async () => {
      const nav = await view('pane-display-mode="left"');
      item(nav, 'Account').disabled = true;
      await rest(nav);
      item(nav, 'Home').focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(focused()?.label).toBe('Options');
      const seen = log(nav);
      item(nav, 'Account').click();
      expect(seen).toEqual([]);
    });

    it('invokes with Enter and Space', async () => {
      const nav = await view('pane-display-mode="left"');
      item(nav, 'Help').focus();
      await userEvent.keyboard('{Enter}');
      expect(nav.selectedItem).toBe(item(nav, 'Help'));
      item(nav, 'Home').focus();
      await userEvent.keyboard(' ');
      expect(nav.selectedItem).toBe(item(nav, 'Home'));
    });

    it('selects as it goes when told to', async () => {
      const nav = await view('pane-display-mode="left" selection-follows-focus');
      item(nav, 'Home').focus();
      await userEvent.keyboard('{End}');
      await rest(nav);
      // Options, the last of the list, is a command.
      expect(nav.selectedItem).toBe(item(nav, 'Home'));
      await userEvent.keyboard('{ArrowDown}');
      await rest(nav);
      expect(nav.selectedItem).toBe(item(nav, 'Help'));
    });

    it('moves focus out of children that close', async () => {
      const nav = await view('pane-display-mode="left"');
      item(nav, 'Account').expanded = true;
      await rest(nav);
      item(nav, 'Mail').focus();
      item(nav, 'Account').expanded = false;
      await rest(nav);
      expect(focused()).toBe(item(nav, 'Account'));
    });

    it('draws the focus ring inside the item', async () => {
      const nav = await view('pane-display-mode="left"');
      item(nav, 'Home').focus();
      await userEvent.keyboard('{ArrowDown}');
      const ring = shadow(item(nav, 'Account'), '.ring');
      expect(getComputedStyle(ring).outlineStyle).toBe('solid');
      expect(rect(ring).x - rect(row(item(nav, 'Account'))).x).toBe(3);
    });
  });

  describe('accessibility', () => {
    it.runIf(isChromium)('exposes a landmark with buttons that say where you are', async () => {
      const nav = await view('pane-display-mode="left" label="Main"');
      const landmark = await axNode(shadow(nav, 'nav'));
      expect([landmark.role, landmark.name]).toEqual(['navigation', 'Main']);
      const home = await axNode(row(item(nav, 'Home')));
      expect([home.role, home.name]).toEqual(['button', 'Home']);
      const account = await axNode(row(item(nav, 'Account')));
      expect([account.name, account.props.expanded]).toEqual(['Account', false]);
      expect((await axNode(toggle(nav))).name).toBe('Close Navigation');
    });

    it.runIf(isChromium)('names icons that show alone', async () => {
      const nav = await view('pane-display-mode="left-compact"');
      expect((await axNode(row(item(nav, 'Account')))).name).toBe('Account');
      expect((await axNode(row(nav.settingsItem))).name).toBe('Settings');
      expect((await axNode(toggle(nav))).name).toBe('Open Navigation');
    });

    it('follows a label that changes', async () => {
      const nav = await view('pane-display-mode="left-compact"');
      const home = item(nav, 'Home');
      home.firstChild!.nodeValue = 'Start';
      await wait(0);
      await rest(nav);
      expect(row(home).getAttribute('aria-label')).toBe('Start');
      nav.settingsLabel = 'Einstellungen';
      await rest(nav);
      expect(row(nav.settingsItem).getAttribute('aria-label')).toBe('Einstellungen');
    });
  });

  describe('entries', () => {
    const MIXED = `<win-navigation-view-item slot="menu">One</win-navigation-view-item>
      <win-navigation-view-item-separator slot="menu"></win-navigation-view-item-separator>
      <win-navigation-view-item-header slot="menu">Group</win-navigation-view-item-header>
      <win-navigation-view-item slot="menu">Two</win-navigation-view-item>`;

    it('spaces headers and separators as WinUI does', async () => {
      const nav = await view('pane-display-mode="left"', MIXED);
      const y = (i: string) => rect(row(item(nav, i))).y;
      // 2 under the item, 3 + 1 + 4 of separator, 40 of header, 2 over the next item.
      expect(y('Two') - y('One')).toBe(36 + 2 + 8 + 40 + 2);
      expect(rect(nav.querySelector('win-navigation-view-item-separator')!).height).toBe(1);
      nav.paneOpen = false;
      await rest(nav);
      expect(rect(nav.querySelector('win-navigation-view-item-header')!).height).toBe(0);
    });

    it('stands them upright in the bar', async () => {
      const nav = await view('pane-display-mode="top"', MIXED);
      const line = rect(nav.querySelector('win-navigation-view-item-separator')!);
      expect([line.width, line.height]).toEqual([1, 24]);
      expect(rect(nav.querySelector('win-navigation-view-item-header')!).height).toBe(48);
    });

    it('colors an item by its state', async () => {
      const nav = await view('pane-display-mode="left"');
      const help = row(item(nav, 'Help'));
      expect(bg(help)[3]).toBe(0);
      await userEvent.hover(help);
      expect(bg(help)).toEqual(token(nav, '--win-subtle-fill-color-secondary'));
      const home = row(item(nav, 'Home'));
      await userEvent.hover(home);
      expect(bg(home)).toEqual(token(nav, '--win-subtle-fill-color-tertiary'));
      item(nav, 'Help').disabled = true;
      await rest(nav);
      expect(getComputedStyle(help).opacity).toBe('0.3');
    });

    it('leaves items in the pane footer to the page', async () => {
      const nav = await view('pane-display-mode="left"', `${MENU}<win-navigation-view-item slot="pane-footer" icon="&#xE896;">Get</win-navigation-view-item>`);
      const seen = log(nav);
      const click = vi.fn();
      const get = item(nav, 'Get');
      get.addEventListener('click', click);
      await userEvent.click(row(get));
      expect(click).toHaveBeenCalledTimes(1);
      expect(seen).toEqual([]);
      expect(row(get).getAttribute('tabindex')).toBe('0');
    });

    it('survives being moved to another place in the page', async () => {
      const nav = await view('pane-display-mode="left"');
      const other = document.createElement('div');
      nav.parentElement!.append(other);
      other.append(nav);
      await rest(nav);
      await userEvent.click(row(item(nav, 'Help')));
      await rest(nav);
      expect(indicators(nav)).toEqual(['Help']);
    });
  });
});
