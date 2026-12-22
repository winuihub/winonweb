import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinDropDownButton, WinFlyout } from '../src/index.js';
import { axNode, cleanup, fixture, isChromium, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(async () => {
  for (const f of document.querySelectorAll('win-flyout')) f.hide();
  cleanup();
  await userEvent.click(document.body, { position: { x: 1, y: 1 } }).catch(() => {});
});

const rect = (el: Element) => el.getBoundingClientRect();
const flyoutOf = (root: HTMLElement) => root.querySelector('win-flyout') as WinFlyout;
/** The outer box, border included: placed, focused and exposed as the dialog. */
const surface = (f: Element) => shadow(f, '.popup');
/** The filled interior, which draws the border around itself. */
const interior = (f: Element) => part(f, 'surface');
const isShown = (f: Element) => getComputedStyle(surface(f)).display !== 'none';

/**
 * The Gallery's Flyout sample: a BaseTextBlockStyle line (Margin 0,0,0,12; 11 under the
 * 20px CSS line, 1 taller than WinUI's natural 19) and a button.
 */
const CART = `<div style="padding: 200px 0; display: flex; justify-content: center">
  <win-button id="cart">Empty cart</win-button>
  <win-flyout anchor="cart">
    <p style="margin: 0 0 11px; font: var(--win-type-body-strong)">All items will be removed. Do you want to continue?</p>
    <win-button id="yes">Yes, empty my cart</win-button>
  </win-flyout>
</div>`;

/** Three tab stops, one of them a text box (its shadow root delegates focus). */
const FORM = `<div style="padding: 200px 10px">
  <win-button id="open">Rename</win-button>
  <win-flyout anchor="open" label="Rename" placement="bottom-start">
    <div style="display: grid; gap: 8px; justify-items: start">
      <win-text-box id="name" header="Name"></win-text-box>
      <win-button id="cancel" disabled>Disabled</win-button>
      <win-button id="save">Save</win-button>
      <win-button id="close">Close</win-button>
    </div>
  </win-flyout>
</div>`;

async function openByClick(root: HTMLElement, anchor: Element = root.querySelector('win-button')!): Promise<WinFlyout> {
  const flyout = flyoutOf(root);
  await userEvent.click(anchor);
  await settle(root);
  await vi.waitFor(() => expect(isShown(flyout)).toBe(true));
  atRest(flyout);
  return flyout;
}

/** Skip the opening slide, so that measured positions are the final ones. */
function atRest(flyout: Element): void {
  for (const a of surface(flyout).getAnimations({ subtree: true })) a.finish();
}

/** Closing fades out first. */
const closes = (flyout: Element) => vi.waitFor(() => expect(isShown(flyout)).toBe(false));

/** The innermost focused element, through shadow roots. */
const deepActive = (): Element | null => {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
};

describe('win-flyout', () => {
  it('is called what its button is called, or its own label', async () => {
    const root = await fixture(CART);
    const flyout = flyoutOf(root);
    flyout.show();
    await settle(root);
    expect(surface(flyout).getAttribute('aria-label')).toBe('Empty cart');
    flyout.label = 'Sure?';
    await settle(root);
    expect(surface(flyout).getAttribute('aria-label')).toBe('Sure?');
  });

  it('is a dialog; the anchor says it opens one and whether it is open', async () => {
    const root = await fixture(FORM);
    const flyout = flyoutOf(root);
    const anchor = root.querySelector('#open')!;
    expect(surface(flyout).getAttribute('role')).toBe('dialog');
    expect(surface(flyout).getAttribute('aria-label')).toBe('Rename');
    expect(anchor.getAttribute('aria-haspopup')).toBe('dialog');
    expect(anchor.getAttribute('aria-expanded')).toBe('false');
    expect(isShown(flyout)).toBe(false);
    await openByClick(root, anchor);
    expect(anchor.getAttribute('aria-expanded')).toBe('true');
    if (isChromium) {
      const ax = await axNode(surface(flyout));
      expect(ax.role).toBe('dialog');
      expect(ax.name).toBe('Rename');
    }
  });

  it('the Gallery sample: 97 tall, whole-pixel wide, centred 4px above the button', async () => {
    const root = await fixture(CART);
    const flyout = await openByClick(root);
    const box = rect(surface(flyout));
    const button = rect(root.querySelector('#cart')!);
    const text = flyout.querySelector('p')!;
    // 1 + 15 + 20 + 11 + 32 + 17 + 1 (WinUI: 1 + 15 + 19 + 12 + 32 + 17 + 1).
    expect(box.height).toBe(97);
    expect(Number.isInteger(box.width)).toBe(true);
    expect(box.width - rect(text).width).toBeGreaterThanOrEqual(34);
    expect(box.width - rect(text).width).toBeLessThan(35);
    expect(button.top - box.bottom).toBe(4);
    expect(Math.abs(box.left + box.width / 2 - (button.left + button.width / 2))).toBeLessThanOrEqual(0.5);
    // Content: padding 16 left, 15 top inside the 1px border.
    expect(rect(text).left - box.left).toBe(17);
    expect(rect(text).top - box.top).toBe(16);
    expect(surface(flyout).classList.contains('up')).toBe(true);
  });

  it('FlyoutPresenter: 1px SurfaceStrokeColorFlyout border, radius 8, acrylic, the flyout shadow', async () => {
    const root = await fixture(CART);
    const flyout = await openByClick(root);
    const s = getComputedStyle(interior(flyout));
    expect([s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]).toEqual(['15px', '16px', '17px', '16px']);
    expect(rect(interior(flyout)).left - rect(surface(flyout)).left).toBe(1);
    // CornerRadius 8 on the centre of the border: 7.5 inside, 8.5 outside.
    expect(s.borderTopLeftRadius).toBe('7.5px');
    expect(rgba(s.color)).toEqual(rgba(tokenValue(flyout, '--win-text-fill-color-primary')));
    if (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) {
      expect(rgba(s.backgroundColor)).toEqual(rgba(tokenValue(flyout, '--win-acrylic-in-app-fill-color-default')));
    }
    const probe = document.createElement('div');
    probe.style.boxShadow = '0 0 0 1px var(--win-surface-stroke-color-flyout), 0 8px 10px 1px var(--win-shadow-color-flyout)';
    root.append(probe);
    expect(s.boxShadow).toBe(getComputedStyle(probe).boxShadow);
    expect(s.boxShadow).toMatch(/0px 8px 10px/);
    probe.remove();
  });

  it('MinWidth 96, MinHeight 40; MaxWidth 456 wraps text; MaxHeight 758 scrolls', async () => {
    const root = await fixture(`<div style="padding: 200px 300px">
      <win-button id="a">Open</win-button>
      <win-flyout anchor="a" placement="bottom"></win-flyout>
    </div>`);
    let flyout = await openByClick(root);
    expect([rect(surface(flyout)).width, rect(surface(flyout)).height]).toEqual([96, 40]);
    flyout.hide();
    cleanup();

    const long = 'word '.repeat(400);
    const root2 = await fixture(`<div style="padding: 0 10px">
      <win-button id="b">Open</win-button>
      <win-flyout anchor="b" placement="bottom"><p style="margin: 0">${long}</p></win-flyout>
    </div>`);
    flyout = await openByClick(root2);
    const box = rect(surface(flyout));
    expect(box.width).toBe(Math.min(456, document.documentElement.clientWidth));
    expect(box.height).toBe(Math.min(758, document.documentElement.clientHeight));
    expect(interior(flyout).scrollHeight).toBeGreaterThan(interior(flyout).clientHeight);
    expect(rect(interior(flyout)).height).toBe(box.height - 2);
  });

  it('focus: the first enabled tab stop on opening, the surface when there is none', async () => {
    const root = await fixture(FORM);
    await openByClick(root);
    expect(document.activeElement).toBe(root.querySelector('#name'));
    expect(deepActive()?.localName).toBe('input');

    const root2 = await fixture(`<div style="padding: 200px 300px">
      <win-button id="info">Info</win-button>
      <win-flyout anchor="info"><p style="margin: 0">Nothing to press.</p></win-flyout>
    </div>`);
    const flyout = await openByClick(root2);
    expect(flyout.shadowRoot!.activeElement).toBe(surface(flyout));
  });

  it('Tab and Shift+Tab cycle inside, skipping disabled controls', async () => {
    const root = await fixture(FORM);
    const flyout = await openByClick(root);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.id).toBe('save');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.id).toBe('close');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.id).toBe('name');
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement?.id).toBe('close');
    expect(flyout.open).toBe(true);
  });

  it('Escape closes and returns focus to the anchor', async () => {
    const root = await fixture(CART);
    const flyout = await openByClick(root);
    expect(document.activeElement?.id).toBe('yes');
    const closed = vi.fn();
    flyout.addEventListener('close', closed);
    await userEvent.keyboard('{Escape}');
    await settle(root);
    expect(flyout.open).toBe(false);
    expect(document.activeElement?.id).toBe('cart');
    await closes(flyout);
    expect(closed).toHaveBeenCalledTimes(1);
    expect(root.querySelector('#cart')!.getAttribute('aria-expanded')).toBe('false');
  });

  it('light dismiss: a click outside closes; a click on the anchor while open closes without reopening', async () => {
    const root = await fixture(CART);
    const flyout = await openByClick(root);
    await userEvent.click(surface(flyout));
    expect(flyout.open).toBe(true);
    await userEvent.click(document.body, { position: { x: 5, y: 5 } });
    await settle(root);
    expect(flyout.open).toBe(false);
    await openByClick(root);
    await userEvent.click(root.querySelector('#cart')!);
    await settle(root);
    await wait(50);
    expect(flyout.open).toBe(false);
    // The next click opens it again straight away.
    await openByClick(root);
    expect(flyout.open).toBe(true);
  });

  it('flips below the anchor when there is no room above', async () => {
    const root = await fixture(CART.replace('padding: 200px 0', 'padding: 0'));
    const flyout = await openByClick(root);
    const box = rect(surface(flyout));
    expect(box.top - rect(root.querySelector('#cart')!).bottom).toBe(4);
    expect(surface(flyout).classList.contains('up')).toBe(false);
  });

  it('placement="bottom-start" aligns the left edges 4px below the anchor', async () => {
    const root = await fixture(FORM);
    const flyout = await openByClick(root);
    const box = rect(surface(flyout));
    const anchor = rect(root.querySelector('#open')!);
    expect(box.left).toBe(anchor.left);
    expect(box.top - anchor.bottom).toBe(4);
  });

  it('showAt() at a point from script fires open and close', async () => {
    const root = await fixture(CART);
    const flyout = flyoutOf(root);
    const opened = vi.fn();
    const closed = vi.fn();
    flyout.addEventListener('open', opened);
    flyout.addEventListener('close', closed);
    flyout.showAt(null, { x: 20, y: 30 });
    await settle(root);
    expect(isShown(flyout)).toBe(true);
    atRest(flyout);
    expect([rect(surface(flyout)).left, rect(surface(flyout)).top]).toEqual([20, 30]);
    flyout.hide();
    await settle(root);
    await closes(flyout);
    expect([opened.mock.calls.length, closed.mock.calls.length]).toEqual([1, 1]);
  });

  it('in a drop-down button: opens below it, left-aligned; the button says it opens a dialog', async () => {
    const root = await fixture(`<div style="padding: 100px 200px 300px">
      <win-drop-down-button>Share
        <win-flyout slot="flyout"><win-button id="copy">Copy link</win-button></win-flyout>
      </win-drop-down-button>
    </div>`);
    const button = root.querySelector('win-drop-down-button') as WinDropDownButton;
    await settle(root);
    expect(part(button, 'base').getAttribute('aria-haspopup')).toBe('dialog');
    await userEvent.click(button);
    await settle(root);
    const flyout = flyoutOf(root);
    await vi.waitFor(() => expect(isShown(flyout)).toBe(true));
    atRest(flyout);
    const box = rect(surface(flyout));
    expect(box.left).toBe(rect(button).left);
    expect(box.top - rect(button).bottom).toBe(4);
    expect(document.activeElement?.id).toBe('copy');
    // A click inside does not close it or reopen it.
    await userEvent.click(flyout.querySelector('#copy')!);
    expect(flyout.open).toBe(true);
  });

  it('Tab reaches controls in display: contents wrappers and in shadow roots', async () => {
    const root = await fixture(`<div style="padding: 200px 10px">
      <win-button id="open">Open</win-button>
      <win-flyout anchor="open">
        <div style="display: contents"><win-button id="one">One</win-button></div>
        <div id="host"></div>
      </win-flyout>
    </div>`);
    const host = root.querySelector('#host')!;
    host.attachShadow({ mode: 'open' }).innerHTML = '<button id="inner" tabindex="0">Inner</button>';
    await openByClick(root);
    expect(document.activeElement?.id).toBe('one');
    await userEvent.keyboard('{Tab}');
    expect(deepActive()?.id).toBe('inner');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.id).toBe('one');
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(deepActive()?.id).toBe('inner');
  });

  it('inside a shadow root, closing returns focus to the anchor', async () => {
    const root = await fixture('<div style="padding: 200px 10px"></div>');
    const shadowRoot = root.attachShadow({ mode: 'open' });
    shadowRoot.innerHTML = `<win-button id="in">Open</win-button>
      <win-flyout anchor="in"><win-button id="go">Go</win-button></win-flyout>`;
    await settle(shadowRoot);
    const flyout = shadowRoot.querySelector('win-flyout')!;
    const anchor = shadowRoot.querySelector<HTMLElement>('#in')!;
    await userEvent.click(anchor);
    await vi.waitFor(() => expect(shadowRoot.activeElement?.id).toBe('go'));
    await userEvent.keyboard('{Escape}');
    await settle(shadowRoot);
    expect(flyout.open).toBe(false);
    expect(shadowRoot.activeElement).toBe(anchor);
  });

  it('opens by sliding 50px from the anchor over 367ms, fading in from 83ms; closes by fading for 83ms', async () => {
    const root = await fixture(CART);
    const flyout = flyoutOf(root);
    flyout.showAt(root.querySelector('#cart'));
    await settle(root);
    const s = surface(flyout);
    expect(s.dataset.side).toBe('top');
    const inner = interior(flyout);
    const [slide] = s.getAnimations();
    const [fade] = inner.getAnimations();
    for (const a of [slide, fade]) a.pause();
    expect(slide.effect!.getComputedTiming().duration).toBe(367);
    expect([fade.effect!.getComputedTiming().delay, fade.effect!.getComputedTiming().duration]).toEqual([83, 83]);
    for (const a of [slide, fade]) a.currentTime = 0;
    expect(getComputedStyle(s).translate).toBe('0px 50px');
    expect(getComputedStyle(inner).opacity).toBe('0');
    fade.currentTime = 124.5;
    expect(Number(getComputedStyle(inner).opacity)).toBeCloseTo(0.5, 2);
    for (const a of [slide, fade]) a.finish();
    flyout.hide();
    await settle(root);
    expect(getComputedStyle(s).pointerEvents).toBe('none');
    await closes(flyout);
  });

  it('dark theme: border and text resolve to the dark tokens', async () => {
    const root = await fixture(CART, 'dark');
    const flyout = await openByClick(root);
    const s = getComputedStyle(interior(flyout));
    expect(s.boxShadow).toContain(tokenValue(flyout, '--win-surface-stroke-color-flyout'));
    expect(rgba(s.color)[0]).toBe(255);
  });
});
