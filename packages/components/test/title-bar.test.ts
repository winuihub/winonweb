import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinTitleBar, WinTooltip } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

// The pointer stays where the last test left it.
beforeEach(async () => {
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } }).catch(() => {});
});
afterEach(cleanup);

const icon = '<span slot="icon">&#xE8A5;</span>';
const search = '<div class="search" style="width: 300px; height: 32px"></div>';
const picture = '<div class="picture" slot="right-header" style="width: 32px; height: 32px"></div>';
const both = 'back-button-visible pane-toggle-button-visible';

async function make(attrs = '', body = '', width = 900, theme?: 'light' | 'dark'): Promise<WinTitleBar> {
  const holder = await fixture<HTMLElement>(`<div style="width: ${width}px"><win-title-bar ${attrs}>${body}</win-title-bar></div>`, theme);
  const el = holder.querySelector('win-title-bar')!;
  await update(el);
  return el;
}
async function update(el: Element): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await settle(el.parentElement ?? document);
    await nextFrame();
  }
}
const x = (el: WinTitleBar, target: Element) => Math.round((target.getBoundingClientRect().left - el.getBoundingClientRect().left) * 10) / 10;
const isCompact = (el: WinTitleBar) => el.matches(':state(compact)');
const inactive = (el: WinTitleBar) => el.matches(':state(inactive)');
const color = (el: Element, token: string) => rgba(tokenValue(el, token, 'color'));

describe('win-title-bar', () => {
  describe('layout', () => {
    it('is 32 high, and 48 with content or a header', async () => {
      const el = await make('heading="My app"', icon);
      expect(el.getBoundingClientRect().height).toBe(32);
      for (const slot of ['', 'left-header', 'right-header']) {
        el.insertAdjacentHTML('beforeend', `<b slot="${slot}">x</b>`);
        await update(el);
        expect(el.getBoundingClientRect().height, slot).toBe(48);
        el.lastElementChild!.remove();
        await update(el);
        expect(el.getBoundingClientRect().height).toBe(32);
      }
    });

    it('starts with the icon at 14, and 2 after one button', async () => {
      const at = async (attrs: string) => {
        const el = await make(`heading="My app" ${attrs}`, icon);
        return [x(el, el.querySelector('[slot=icon]')!), x(el, part(el, 'title'))];
      };
      expect(await at('')).toEqual([14, 46]);
      expect(await at('back-button-visible')).toEqual([46, 78]);
      expect(await at('pane-toggle-button-visible')).toEqual([46, 78]);
      expect(await at(both)).toEqual([102, 134]);
    });

    it('has buttons of 40, as high as the bar less 4', async () => {
      const el = await make(both);
      const size = (name: string) => {
        const r = part(el, name).getBoundingClientRect();
        return [x(el, part(el, name)), r.width, r.height];
      };
      expect([size('back-button'), size('pane-toggle-button')]).toEqual([[2, 40, 28], [46, 40, 28]]);
      el.innerHTML = search;
      await update(el);
      expect(size('back-button')).toEqual([2, 40, 44]);
    });

    it('centers the content in what is left, and keeps 48 at the end', async () => {
      const el = await make('', search + picture);
      expect(x(el, el.querySelector('.picture')!)).toBe(900 - 48 - 32);
      expect(x(el, el.querySelector('.search')!)).toBe(14 + (900 - 14 - 80 - 300) / 2);
    });

    it('is mirrored from right to left', async () => {
      const el = await make(`dir="rtl" heading="My app" ${both}`, icon);
      expect(x(el, part(el, 'back-button'))).toBe(900 - 42);
      expect(x(el, el.querySelector('[slot=icon]')!)).toBe(900 - 102 - 16);
      expect(getComputedStyle(shadow(el, '.back svg')).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
    });

    it('fits an image in 16', async () => {
      const el = await make('', `<svg slot="icon" viewBox="0 0 64 64" width="64" height="64"></svg>`);
      const r = el.querySelector('svg')!.getBoundingClientRect();
      expect([r.width, r.height]).toEqual([16, 16]);
    });
  });

  describe('compact', () => {
    it('hides the title when the content does not fit, and shows it as soon as it does', async () => {
      const el = await make(`heading="My app" subtitle="Preview" ${both}`, icon + search + picture, 900);
      const holder = el.parentElement!;
      const width = async (w: number) => {
        holder.style.width = `${w}px`;
        await update(el);
        return isCompact(el);
      };
      expect(await width(900)).toBe(false);
      expect(await width(500)).toBe(true);
      expect(part(el, 'title').getClientRects().length).toBe(0);
      expect(x(el, el.querySelector('.search')!)).toBe(134);
      // Just what it takes: all but the content, the content, and a little.
      holder.style.width = '900px';
      await update(el);
      const needed = 900 - shadow(el, '.content').getBoundingClientRect().width + 300;
      expect(await width(needed - 1)).toBe(true);
      expect(await width(needed + 1)).toBe(false);
      expect(await width(needed - 1)).toBe(true);
    });

    it('looks again when the title or the content changes', async () => {
      const el = await make('heading="My app"', search, 460);
      expect(isCompact(el)).toBe(false);
      el.heading = 'An app with a long name';
      await update(el);
      expect(isCompact(el)).toBe(true);
      el.heading = 'My app';
      await update(el);
      expect(isCompact(el)).toBe(false);
      el.querySelector<HTMLElement>('.search')!.style.width = '390px';
      await update(el);
      expect(isCompact(el)).toBe(true);
    });

    it('cuts off a title that is too long, when there is no content', async () => {
      const el = await make('heading="An app with a very long name that does not fit"', '', 200);
      expect(isCompact(el)).toBe(false);
      const title = part(el, 'title');
      expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
      expect(el.scrollWidth).toBeLessThanOrEqual(200);
    });

    it('cuts it off in a bar that gets narrower too, and is as wide as it needs in a row', async () => {
      const el = await make('heading="An app with a long name"', icon, 600);
      const title = part(el, 'title');
      expect(title.scrollWidth).toBe(title.clientWidth);
      el.parentElement!.style.width = '120px';
      await update(el);
      expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
      expect(el.scrollWidth).toBeLessThanOrEqual(120);
      el.parentElement!.style.cssText = 'width: 600px; display: flex';
      await update(el);
      expect(title.scrollWidth).toBe(title.clientWidth);
      expect(shadow(el, '.drag').getBoundingClientRect().width).toBeGreaterThan(47);
    });
  });

  describe('buttons', () => {
    it('tell that they were pressed', async () => {
      const el = await make(both);
      const events: string[] = [];
      for (const type of ['backrequested', 'panetogglerequested']) el.addEventListener(type, () => events.push(type));
      await userEvent.click(part(el, 'back-button'));
      await userEvent.click(part(el, 'pane-toggle-button'));
      // Safari does not give a button the focus for a click.
      part(el, 'pane-toggle-button').focus();
      await userEvent.keyboard(' ');
      expect(events).toEqual(['backrequested', 'panetogglerequested', 'panetogglerequested']);
    });

    it('do nothing when the back button is disabled', async () => {
      const el = await make(`${both} back-button-disabled`);
      let count = 0;
      el.addEventListener('backrequested', () => count++);
      part(el, 'back-button').click();
      expect(count).toBe(0);
      expect(rgba(getComputedStyle(part(el, 'back-button')).color)).toEqual(color(el, '--win-text-fill-color-disabled'));
      expect(rgba(getComputedStyle(part(el, 'back-button')).backgroundColor)).toEqual(color(el, '--win-control-fill-color-disabled'));
    });

    it('have names and tooltips, also in other languages', async () => {
      const el = await make(`${both} back-label="Zur\u00fcck"`);
      const label = (name: string) => part(el, name).getAttribute('aria-label');
      expect([label('back-button'), label('pane-toggle-button')]).toEqual(['Zur\u00fcck', 'Toggle Navigation']);
      const tips = [...el.shadowRoot!.querySelectorAll<WinTooltip>('win-tooltip')].map((t) => t.textContent);
      expect(tips).toEqual(['Zur\u00fcck', 'Toggle Navigation']);
    });

    for (const theme of ['light', 'dark'] as const) {
      it(`have WinUI's colors under the pointer (${theme})`, async () => {
        const el = await make(both, '', 900, theme);
        const back = part(el, 'back-button');
        expect(rgba(getComputedStyle(back).backgroundColor)[3]).toBe(0);
        await userEvent.hover(back);
        expect(rgba(getComputedStyle(back).backgroundColor)).toEqual(color(el, '--win-subtle-fill-color-secondary'));
      });
    }
  });

  describe('window', () => {
    it('is gray while the window is not active', async () => {
      const el = await make(`heading="My app" subtitle="Preview" ${both}`, icon + search);
      const has = document.hasFocus.bind(document);
      document.hasFocus = () => false;
      window.dispatchEvent(new FocusEvent('blur'));
      await wait(20);
      document.hasFocus = has;
      expect(inactive(el)).toBe(true);
      const gray = color(el, '--win-text-fill-color-tertiary');
      for (const name of ['title', 'subtitle', 'back-button', 'pane-toggle-button'])
        expect(rgba(getComputedStyle(part(el, name)).color), name).toEqual(gray);
      expect([getComputedStyle(shadow(el, '.icon')).opacity, getComputedStyle(shadow(el, '.content')).opacity]).toEqual(['0.5', '0.5']);
      window.dispatchEvent(new FocusEvent('focus'));
      expect(inactive(el)).toBe(false);
      expect(rgba(getComputedStyle(part(el, 'title')).color)).toEqual(color(el, '--win-text-fill-color-primary'));
    });

    it('stays as it is when a frame in the page takes the focus', async () => {
      const el = await make('heading="My app"');
      const has = document.hasFocus.bind(document);
      document.hasFocus = () => true;
      window.dispatchEvent(new FocusEvent('blur'));
      await wait(20);
      document.hasFocus = has;
      expect(inactive(el)).toBe(false);
    });

    it.runIf(isChromium)('drags the window, and controls in it do not', async () => {
      const el = await make(both, icon + search + picture);
      const region = (e: Element) => getComputedStyle(e).getPropertyValue('-webkit-app-region');
      expect(region(el)).toBe('drag');
      expect([part(el, 'back-button'), el.querySelector('.search')!, el.querySelector('.picture')!].map(region)).toEqual(['no-drag', 'no-drag', 'no-drag']);
      expect(region(el.querySelector('[slot=icon]')!)).toBe('drag');
    });

    it('keeps no room for window buttons in a page', async () => {
      const el = await make('heading="My app"');
      const { paddingLeft, paddingRight } = getComputedStyle(el);
      expect([paddingLeft, paddingRight]).toEqual(['0px', '0px']);
    });
  });

  it('takes a color by its WinUI name', async () => {
    const el = await make(`heading="My app" subtitle="Preview" ${both}`);
    el.style.setProperty('--win-title-bar-foreground-brush', 'rgb(1, 2, 3)');
    el.style.setProperty('--win-title-bar-back-button-background', 'rgb(4, 5, 6)');
    expect(getComputedStyle(part(el, 'title')).color).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(part(el, 'back-button')).backgroundColor).toBe('rgb(4, 5, 6)');
  });

  it.runIf(isChromium)('is a banner with the name of the app', async () => {
    const el = await make('heading="My app"');
    expect(internals(el).role).toBe('banner');
    const ax = await axNode(el);
    expect([ax.role, ax.name]).toEqual(['banner', 'My app']);
  });
});
