import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinSettingsCard, WinSettingsExpander } from '../src/index.js';
import { axNode, cleanup, fill, fixture, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(cleanup);

const rel = (el: Element, child: Element) => {
  const a = el.getBoundingClientRect();
  const b = child.getBoundingClientRect();
  return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height, right: a.right - b.right };
};
const surface = (el: Element) => shadow(el, '.surface');
const items = (el: WinSettingsExpander) => part(el, 'items');
const shown = (el: WinSettingsExpander) => getComputedStyle(items(el)).display !== 'none';
const cards = (el: Element): WinSettingsCard[] => [...el.querySelectorAll('win-settings-card')];
const corners = (el: Element) => {
  const s = getComputedStyle(el);
  return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(parseFloat);
};
const edge = (card: Element, name: 'first' | 'last') => part(card, 'base').classList.contains(name);
const edges = (el: Element) => cards(el).map((c) => `${edge(c, 'first') ? 'first' : ''}${edge(c, 'last') ? 'last' : ''}`);

const ITEMS = `<win-settings-card slot="items" header="One"><button>Go</button></win-settings-card>
  <win-settings-card slot="items" header="Two" click-enabled></win-settings-card>
  <win-settings-card slot="items" header="Three" description="With a description" click-enabled></win-settings-card>`;

async function make(attrs = '', body = ITEMS, theme?: 'light' | 'dark'): Promise<WinSettingsExpander> {
  const el = await fixture<WinSettingsExpander>(
    `<win-settings-expander style="width: 800px" header="Header" description="Description" icon="&#xE91B;" ${attrs}>${body}</win-settings-expander>`,
    theme,
  );
  await settle();
  await wait(60);
  return el;
}

/** Jump every running animation of the expander to its end. */
async function finish(el: WinSettingsExpander): Promise<void> {
  for (const node of [items(el), shadow(el, '.chevron')]) for (const a of node.getAnimations()) a.finish();
  await nextFrame();
  await nextFrame();
  await settle();
  await wait(0);
}

describe('win-settings-expander', () => {
  describe('layout', () => {
    it('has a card for its header, with a 32px chevron box 8 from the edge', async () => {
      const el = await make('', `<win-button>Go</win-button>${ITEMS}`);
      expect(shown(el)).toBe(false);
      expect(rel(el, part(el, 'header-icon')).x).toBe(19);
      expect(rel(el, part(el, 'header')).x).toBe(59);
      const box = rel(el, part(el, 'chevron'));
      expect([box.w, box.h, box.right]).toEqual([32, 32, 9]);
      const chevron = rel(el, shadow(el, '.chevron'));
      expect([chevron.w, chevron.h]).toEqual([16, 16]);
      // The content ends 4 before the chevron's box.
      expect(rel(el, el.querySelector('win-button')!).right).toBeCloseTo(45, 2);
      expect(el.getBoundingClientRect().height).toBe(70);
    });

    it('lays the items out in line with the header, 52 tall, starting under its border', async () => {
      const el = await make('expanded');
      const [one, two, three] = cards(el);
      expect(rel(el, one)).toMatchObject({ x: 1, y: 68, w: 798, h: 52 });
      expect(rel(el, two)).toMatchObject({ y: 120, h: 52 });
      expect(rel(el, three).h).toBeGreaterThanOrEqual(52);
      expect(rel(el, part(one, 'header')).x).toBeCloseTo(59, 3);
      expect(rel(el, one.querySelector('button')!).right).toBeCloseTo(45, 2);
      expect(rel(el, part(two, 'action-icon')).right).toBeCloseTo(17, 2);
      expect(el.getBoundingClientRect().height).toBeCloseTo(rel(el, three).y + rel(el, three).h + 1, 2);
    });

    it('gives the items one border between them and only the outer corners', async () => {
      const el = await make('expanded');
      const [one, two, three] = cards(el).map((c) => getComputedStyle(part(c, 'base')));
      expect(one.borderTopColor).toBe('rgba(0, 0, 0, 0)');
      expect([two.borderTopWidth, two.borderRightWidth, two.borderBottomWidth, two.borderLeftWidth]).toEqual(['1px', '0px', '0px', '0px']);
      expect(two.borderTopLeftRadius).toBe('0px');
      expect([three.borderTopLeftRadius, three.borderBottomLeftRadius]).toEqual(['0px', '4px']);
      expect(corners(part(el, 'toggle'))).toEqual([4.5, 4.5, 0, 0]);
      expect(corners(items(el))).toEqual([0, 0, 4.5, 4.5]);
      const closed = await make();
      expect(corners(part(closed, 'toggle'))).toEqual([4.5, 4.5, 4.5, 4.5]);
    });

    it('opens to 16 without items', async () => {
      const el = await make('expanded', '');
      expect(items(el).getBoundingClientRect().height).toBe(16);
    });

    it('wraps the header and the items on their own', async () => {
      const el = await make('expanded', `<win-button>Go</win-button>${ITEMS}`);
      el.style.width = '400px';
      await wait(60);
      expect(rel(el, el.querySelector('win-button')!).x).toBe(59);
      expect(rel(el, cards(el)[0].querySelector('button')!).x).toBeCloseTo(59, 2);
    });

    it('keeps track of the first and the last item', async () => {
      const el = await make('expanded');
      expect(edges(el)).toEqual(['first', '', 'last']);
      const [one, two, three] = cards(el);
      three.hidden = true;
      await wait(60);
      await settle();
      expect(edges(el).slice(0, 2)).toEqual(['first', 'last']);
      one.remove();
      await settle();
      await wait(0);
      await settle();
      expect(edges(el)[0]).toBe('firstlast');
      expect(edge(two, 'first')).toBe(true);
      // Out of the expander it is an ordinary card again.
      document.body.append(one);
      await settle();
      expect(edge(one, 'first')).toBe(false);
      expect(getComputedStyle(part(one, 'base')).borderLeftWidth).toBe('1px');
      expect(one.getBoundingClientRect().height).toBeGreaterThanOrEqual(68);
      one.remove();
    });

    it('finds cards in a wrapper, but not those of an expander inside it', async () => {
      const el = await make(
        'expanded',
        `<div slot="items"><win-settings-card header="A"></win-settings-card><win-settings-card header="B"></win-settings-card></div>`,
      );
      expect(edges(el)).toEqual(['first', 'last']);
      const nested = await make(
        'expanded',
        `<win-settings-card slot="items" header="A"></win-settings-card>
         <win-settings-expander slot="items" header="In" expanded><win-settings-card slot="items" header="B"></win-settings-card></win-settings-expander>`,
      );
      expect(edges(nested)).toEqual(['firstlast', 'firstlast']);
    });

    it('shows an items header and footer, whose cards are items too', async () => {
      const el = await make(
        'expanded',
        `<div slot="items-header" style="height: 48px">Top</div>${ITEMS}
         <win-settings-card slot="items-footer" header="Footer"></win-settings-card>`,
      );
      expect(rel(el, el.querySelector('div')!).y).toBe(68);
      expect(edges(el)).toEqual(['', '', '', 'last']);
      expect(cards(el)[3].getBoundingClientRect().height).toBe(52);
      expect(getComputedStyle(shadow(el, '.items-header')).clipPath).toContain('2px');
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const) {
      it(`has the card color when closed and the control color when open (${theme})`, async () => {
        const el = await make('', ITEMS, theme);
        const bg = () => fill(part(el, 'toggle'));
        expect(bg()).toEqual(rgba(tokenValue(el, '--win-card-background-fill-color-default')));
        el.expanded = true;
        await settle();
        expect(bg()).toEqual(rgba(tokenValue(el, '--win-control-fill-color-default')));
        expect(rgba(getComputedStyle(items(el)).borderLeftColor)).toEqual(rgba(tokenValue(el, '--win-card-stroke-color-default')));
      });
    }

    it('fills the header on hover and press, and keeps its text color', async () => {
      const el = await make();
      const toggle = part(el, 'toggle');
      await userEvent.hover(part(el, 'header'));
      expect(fill(toggle)).toEqual(rgba(tokenValue(el, '--win-control-fill-color-secondary')));
      el.focus();
      await userEvent.keyboard('{ >}');
      await settle();
      expect(fill(toggle)).toEqual(rgba(tokenValue(el, '--win-control-fill-color-tertiary')));
      expect(rgba(getComputedStyle(part(el, 'header')).color)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary', 'color')));
      await userEvent.keyboard('{/ }');
      await userEvent.unhover(toggle);
    });

    it('greys the header and the items when disabled, and blocks both', async () => {
      const el = await make('expanded disabled', `<button>Go</button>${ITEMS}`);
      const grey = rgba(tokenValue(el, '--win-text-fill-color-disabled', 'color'));
      for (const name of ['header', 'description', 'chevron'])
        expect(rgba(getComputedStyle(part(el, name)).color), name).toEqual(grey);
      for (const c of cards(el)) expect(rgba(getComputedStyle(part(c, 'header')).color)).toEqual(grey);
      expect(part(el, 'content').hasAttribute('inert')).toBe(true);
      expect(items(el).hasAttribute('inert')).toBe(true);
      surface(el).click();
      el.focus();
      expect(el.expanded).toBe(true);
      expect(document.activeElement).not.toBe(el);
      el.disabled = false;
      await settle();
      expect(rgba(getComputedStyle(part(cards(el)[0], 'header')).color)).not.toEqual(grey);
    });
  });

  describe('toggling', () => {
    it('opens and closes on a click on the header, with the same events as an expander', async () => {
      const el = await make();
      const log: string[] = [];
      for (const t of ['expanding', 'collapsed']) el.addEventListener(t, (e) => log.push(`${t} ${e.bubbles}`));
      await userEvent.click(part(el, 'header'));
      await settle();
      expect([el.expanded, shown(el)]).toEqual([true, true]);
      expect(items(el).getAnimations()[0].effect!.getTiming().duration).toBe(333);
      await finish(el);
      await userEvent.click(part(el, 'chevron'));
      await finish(el);
      expect([el.expanded, shown(el)]).toEqual([false, false]);
      expect(log).toEqual(['expanding false', 'collapsed false']);
    });

    for (const [name, key] of [['Space', ' '], ['Enter', 'Enter']]) {
      it(`toggles on ${name}`, async () => {
        const el = await make();
        el.focus();
        await userEvent.keyboard(`{${key}}`);
        expect(el.expanded).toBe(true);
      });
    }

    it('does not toggle for a control in the header or a click on an item', async () => {
      const el = await make('expanded', `<win-toggle-switch></win-toggle-switch>${ITEMS}`);
      const toggle = el.querySelector('win-toggle-switch')!;
      await userEvent.click(toggle);
      expect(toggle.checked).toBe(true);
      const two = cards(el)[1];
      let invoked = 0;
      two.addEventListener('invoked', () => invoked++);
      await userEvent.click(part(two, 'header'));
      expect(invoked).toBe(1);
      expect(el.expanded).toBe(true);
    });

    it('cuts the items only while they slide', async () => {
      const el = await make();
      el.expanded = true;
      await settle();
      expect(getComputedStyle(shadow(el, '.clip')).overflowY).not.toBe('visible');
      await finish(el);
      expect(getComputedStyle(shadow(el, '.clip')).overflowY).toBe('visible');
    });
  });

  describe('focus and accessibility', () => {
    it('goes from the header to its control and then to the items', async () => {
      const el = await make('expanded', `<button id="b">Go</button>${ITEMS}`);
      el.focus();
      expect(el.shadowRoot!.activeElement).toBe(surface(el));
      el.querySelector<HTMLElement>('#b')!.focus();
      expect(document.activeElement!.id).toBe('b');
      cards(el)[1].focus();
      expect(document.activeElement).toBe(cards(el)[1]);
    });

    it('draws an item ring over its neighbours', async () => {
      const el = await make('expanded');
      const two = cards(el)[1];
      two.focus();
      expect(getComputedStyle(two).zIndex).toBe('1');
      expect(corners(surface(two))).toEqual([1, 1, 1, 1]);
    });

    it('moves focus to the header when it closes over the focused item', async () => {
      const el = await make('expanded');
      cards(el)[1].focus();
      el.expanded = false;
      await settle();
      expect(el.shadowRoot!.activeElement).toBe(surface(el));
    });

    it('is a button with its expanded state, in a group named by the header', async () => {
      const el = await make();
      expect(surface(el).getAttribute('aria-controls')).toBe(items(el).id);
      if (isChromium) {
        const ax = await axNode(surface(el));
        expect([ax.role, ax.name, ax.props.expanded]).toEqual(['button', 'Header', false]);
      }
      const root = shadow(el, '.root');
      expect([root.getAttribute('role'), root.getAttribute('aria-labelledby')]).toEqual(['group', part(el, 'header').id]);
    });

    it('has a tooltip on the chevron that can be translated or left out', async () => {
      const el = await make();
      const tip = () => el.shadowRoot!.querySelector('win-tooltip')?.textContent;
      expect(tip()).toBe('Show all settings');
      el.chevronTooltip = 'Alle Einstellungen anzeigen';
      await settle();
      expect(tip()).toBe('Alle Einstellungen anzeigen');
      el.chevronTooltip = '';
      await settle();
      expect(tip()).toBe(undefined);
    });
  });
});
