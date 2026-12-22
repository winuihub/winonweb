import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import type { WinCommandBar, WinMenuFlyout } from '../src/index.js';
import { cleanup, fixture, nextFrame, settle, shadow } from './helpers.js';

beforeAll(async () => {
  await page.viewport(800, 600);
  await frames(); // the resize is reported later, and closes popups
});
afterAll(() => page.viewport(414, 896));
afterEach(() => {
  cleanup();
  window.scrollTo(0, 0);
});

type Opens = HTMLElement & { open: boolean };

const ITEMS = '<win-menu-flyout-item text="Copy"></win-menu-flyout-item><win-menu-flyout-item text="Paste"></win-menu-flyout-item>';
const CASES: [name: string, markup: string, popup: string][] = [
  ['win-flyout', '<win-button id="at">Open</win-button><win-flyout id="it" anchor="at">Text</win-flyout>', '.popup'],
  ['win-menu-flyout', `<win-button id="at">Open</win-button><win-menu-flyout id="it" anchor="at">${ITEMS}</win-menu-flyout>`, '.popup'],
  ['win-combo-box', '<win-combo-box id="it"><win-combo-box-item>One</win-combo-box-item></win-combo-box>', '.popup'],
  ['win-date-picker', '<win-date-picker id="it"></win-date-picker>', '.popup'],
  ['win-time-picker', '<win-time-picker id="it"></win-time-picker>', '.popup'],
  [
    'win-command-bar',
    '<win-command-bar id="it"><win-app-bar-button label="Add"></win-app-bar-button><win-app-bar-button slot="secondary" label="Settings"></win-app-bar-button></win-command-bar>',
    '.overflow',
  ],
];

/** Two frames for the browser to report a scroll, and one more. */
async function frames(): Promise<void> {
  for (let i = 0; i < 4; i++) await nextFrame();
}

async function longPage(markup: string): Promise<Opens> {
  const root = await fixture(
    `<div style="height: 4000px; padding-top: 1500px">${markup}
      <div id="other" style="height: 60px; width: 200px; overflow: auto"><div style="height: 600px"></div></div></div>`,
  );
  return root.querySelector<Opens>('#it')!;
}

describe('a popup and scrolling', () => {
  it.each(CASES)('%s opened just after a scroll stays open, and closes when a scroll moves its anchor', async (_, markup, popup) => {
    const el = await longPage(markup);
    window.scrollTo(0, 1300);
    el.open = true;
    await settle(el.parentElement!);
    await frames();
    expect(el.open).toBe(true);
    expect(getComputedStyle(shadow(el, popup)).display).not.toBe('none');

    // Something else that scrolls does not concern it.
    el.parentElement!.querySelector('#other')!.scrollTop = 100;
    await frames();
    expect(el.open).toBe(true);

    window.scrollBy(0, 40);
    await vi.waitFor(() => expect(el.open).toBe(false));
  });

  it('a sticky command bar keeps its menu, at the bar', async () => {
    const el = (await longPage(CASES[5][1].replace('id="it"', 'id="it" sticky'))) as WinCommandBar;
    window.scrollTo(0, 1300);
    el.open = true;
    await settle(el.parentElement!);
    await frames();
    const gap = () => shadow(el, '.overflow').getBoundingClientRect().top - el.getBoundingClientRect().top;
    const before = gap();
    window.scrollBy(0, 40);
    await frames();
    expect(el.open).toBe(true);
    expect(gap()).toBeCloseTo(before, 0);
  });

  it('a menu at a point closes when what is under the point scrolls away', async () => {
    const el = (await longPage(`<win-menu-flyout id="it">${ITEMS}</win-menu-flyout>`)) as unknown as WinMenuFlyout;
    const other = el.parentElement!.querySelector('#other')!;
    window.scrollTo(0, 1300);
    const r = other.getBoundingClientRect();
    const open = async () => {
      el.showAt(null, { x: r.left + 20, y: r.top + 20 });
      await settle(el.parentElement!);
      await frames();
      expect(el.open).toBe(true);
    };
    await open();
    other.scrollTop = 30;
    await vi.waitFor(() => expect(el.open).toBe(false));
    await open();
    window.scrollBy(0, 40);
    await vi.waitFor(() => expect(el.open).toBe(false));
  });
});
