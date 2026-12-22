import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinInfoBar } from '../src/index.js';
import { cleanup, fixture, internals, part, rgba, shadow, settle, tokenValue, wait } from './helpers.js';

afterEach(cleanup);

const rel = (el: Element, child: Element) => {
  const a = el.getBoundingClientRect();
  const b = child.getBoundingClientRect();
  return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height, right: a.right - b.right };
};

describe('win-info-bar', () => {
  it("rounds the close button's focus ring as a Button's", async () => {
    const root = await fixture<HTMLDivElement>(
      '<div><win-button>OK</win-button><win-info-bar open heading="Title"></win-info-bar></div>',
    );
    const button = root.querySelector('win-button')!;
    const close = part(root.querySelector('win-info-bar')!, 'close-button');
    button.focus();
    await userEvent.tab();
    expect(close.matches(':focus-visible')).toBe(true);
    const ring = getComputedStyle(close, '::after');
    expect(ring.outlineStyle).toBe('solid');
    expect(ring.borderTopRightRadius).toBe(getComputedStyle(shadow(button, '.focus-ring')).borderTopRightRadius);
    expect([ring.width, ring.height]).toEqual(['38px', '38px']);
    expect(getComputedStyle(close).outlineStyle).toBe('none');
  });

  it('is hidden until open', async () => {
    const el = await fixture<WinInfoBar>('<win-info-bar heading="Title" message="Message"></win-info-bar>');
    expect(getComputedStyle(el).display).toBe('none');
    el.open = true;
    await settle();
    expect(getComputedStyle(el).display).toBe('block');
  });

  it('stacks a title on its own, 14 from the top and 18 from the bottom', async () => {
    const el = await fixture<WinInfoBar>('<win-info-bar open no-icon heading="Title"></win-info-bar>');
    await wait(50);
    expect(el.isVertical).toBe(true);
    const title = rel(el, part(el, 'title'));
    expect(title.y).toBeGreaterThanOrEqual(15); // with the border
    expect(title.y).toBeLessThanOrEqual(15.5);
    expect(title.h).toBeLessThan(20);
    expect(el.getBoundingClientRect().height).toBeCloseTo(1 + 14 + title.h + 18 + 1, 1);
  });

  it('rounds text widths up to the device pixel in the row layout only', async () => {
    // Wider than the 414px test viewport: the row needs about 422.
    const root = await fixture<HTMLElement>(
      `<div style="width: 1000px"><div style="display: inline-block">
         <win-info-bar open heading="Title" message="A short essential app message.">
           <win-button slot="action">Action</win-button>
         </win-info-bar>
       </div></div>`,
      'light',
    );
    const el = root.querySelector<WinInfoBar>('win-info-bar')!;
    await wait(0);
    expect(el.isVertical).toBe(false);
    const dpr = window.devicePixelRatio;
    const onGrid = (v: number) => Math.abs(v * dpr - Math.round(v * dpr)) < 0.01;
    const title = part(el, 'title');
    const message = part(el, 'message');
    expect(onGrid(title.getBoundingClientRect().width)).toBe(true);
    expect(onGrid(message.getBoundingClientRect().width)).toBe(true);
    // The bar is as wide as its rounded row (WinUI: 422 at 2x for this content).
    const action = el.querySelector('win-button')!.getBoundingClientRect();
    expect(rel(el, message).x).toBeCloseTo(rel(el, title).x + title.getBoundingClientRect().width + 12, 3);
    expect(action.left - message.getBoundingClientRect().right).toBeCloseTo(16, 3);

    // Stacked, the text fills the bar: no rounding applied.
    el.style.width = '200px';
    await wait(50);
    expect(el.isVertical).toBe(true);
    expect(title.style.minWidth).toBe('');
    expect(message.style.minWidth).toBe('');
  });

  it('lays a short bar out in one row: 50 tall, icon at 17, title at 47, close 38x38 inset 6', async () => {
    const el = await fixture<WinInfoBar>(
      '<win-info-bar open heading="Title" message="Essential app message." style="width: 694px"></win-info-bar>',
      'light',
    );
    await wait(0);
    expect(el.isVertical).toBe(false);
    expect(el.getBoundingClientRect().height).toBe(50);
    const icon = rel(el, part(el, 'icon'));
    expect([icon.x, icon.y, icon.w, icon.h]).toEqual([17, 17, 16, 16]);
    const title = rel(el, part(el, 'title'));
    expect(title.x).toBe(47);
    // The box is at 15 (border 1 + 14); the text is drawn half a pixel lower, as DirectWrite does.
    expect(title.y).toBe(15.5);
    expect(getComputedStyle(part(el, 'title')).top).toBe('0.5px');
    const message = rel(el, part(el, 'message'));
    expect(message.x).toBeCloseTo(title.x + title.w + 12, 3);
    const close = rel(el, part(el, 'close-button'));
    expect([close.w, close.h, close.y, close.right]).toEqual([38, 38, 6, 6]);
    expect(getComputedStyle(part(el, 'title')).fontWeight).toBe('600');
  });

  it('stacks when the text does not fit: padding 14 / 18, message 4 below the title', async () => {
    const el = await fixture<WinInfoBar>(
      `<win-info-bar open heading="Title" message="${'A long essential app message. '.repeat(12)}" style="width: 694px">
         <win-button slot="action">Action</win-button>
       </win-info-bar>`,
    );
    await wait(0);
    expect(el.isVertical).toBe(true);
    const title = rel(el, part(el, 'title'));
    const message = rel(el, part(el, 'message'));
    const action = rel(el, el.querySelector('win-button')!);
    expect(title.y).toBe(15.5);
    expect(message.y).toBeCloseTo(title.y + title.h + 4, 3);
    expect(message.x).toBe(title.x);
    expect(action.x).toBe(title.x);
    // The message box ends half a pixel above its drawn position (the 0.5px ink offset).
    expect(action.y).toBeCloseTo(message.y - 0.5 + message.h + 12, 3);
    expect(el.getBoundingClientRect().bottom - el.querySelector('win-button')!.getBoundingClientRect().bottom).toBeCloseTo(19, 3);
  });

  it('re-chooses the layout when resized', async () => {
    const el = await fixture<WinInfoBar>('<win-info-bar open heading="Title" message="Essential app message for your users." style="width: 694px"></win-info-bar>');
    await wait(0);
    expect(el.isVertical).toBe(false);
    el.style.width = '200px';
    await wait(50);
    expect(el.isVertical).toBe(true);
    el.style.width = '694px';
    await wait(50);
    expect(el.isVertical).toBe(false);
  });

  it('colours the background and icon by severity, in both themes', async () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const [severity, name] of [
        ['informational', 'attention'],
        ['success', 'success'],
        ['warning', 'caution'],
        ['error', 'critical'],
      ]) {
        const el = await fixture<WinInfoBar>(`<win-info-bar open severity="${severity}" heading="T"></win-info-bar>`, theme);
        expect(rgba(getComputedStyle(part(el, 'base')).backgroundColor)).toEqual(
          rgba(tokenValue(el, `--win-system-fill-color-${name}-background`)),
        );
        expect(rgba(getComputedStyle(shadow(el, '.icon-bg')).color)).toEqual(
          rgba(tokenValue(el, `--win-system-fill-color-${name}`, 'color')),
        );
      }
    }
  });

  it('draws the severity glyph over the circle glyph', async () => {
    const el = await fixture<WinInfoBar>('<win-info-bar open severity="error"></win-info-bar>');
    expect(shadow(el, '.icon-bg').textContent!.codePointAt(0)).toBe(0xf136);
    expect(shadow(el, '.icon-glyph').textContent!.codePointAt(0)).toBe(0xf13d);
    expect(part(el, 'close-button').textContent!.trim().codePointAt(0)).toBe(0xe711);
  });

  it('closes from the close button: closebuttonclick, closing, closed', async () => {
    const el = await fixture<WinInfoBar>('<win-info-bar open heading="T"></win-info-bar>');
    const log: string[] = [];
    el.addEventListener('closebuttonclick', () => log.push('click'));
    el.addEventListener('closing', (e) => log.push(`closing:${(e as CustomEvent).detail.reason}`));
    el.addEventListener('closed', (e) => log.push(`closed:${(e as CustomEvent).detail.reason}`));
    part(el, 'close-button').click();
    await settle();
    expect(log).toEqual(['click', 'closing:close-button', 'closed:close-button']);
    expect(el.open).toBe(false);
    expect(el.hasAttribute('open')).toBe(false);
  });

  it('stays open when closing is cancelled; a programmatic close says so', async () => {
    const el = await fixture<WinInfoBar>('<win-info-bar open heading="T"></win-info-bar>');
    const cancel = (e: Event) => e.preventDefault();
    el.addEventListener('closing', cancel);
    part(el, 'close-button').click();
    await settle();
    await settle();
    expect(el.open).toBe(true);
    el.removeEventListener('closing', cancel);
    let reason = '';
    el.addEventListener('closed', (e) => (reason = (e as CustomEvent).detail.reason));
    el.open = false;
    await settle();
    expect(reason).toBe('programmatic');
  });

  it('hides the close button and icon with no-close and no-icon', async () => {
    const el = await fixture<WinInfoBar>('<win-info-bar open no-close no-icon heading="T"></win-info-bar>');
    expect(el.closable).toBe(false);
    expect(el.iconVisible).toBe(false);
    expect(getComputedStyle(part(el, 'close-button')).display).toBe('none');
    expect(getComputedStyle(part(el, 'icon')).display).toBe('none');
    el.closable = true;
    await settle();
    expect(el.hasAttribute('no-close')).toBe(false);
  });

  it('is a region named by its title, and announces itself on open', async () => {
    const el = await fixture<WinInfoBar>('<win-info-bar open severity="warning" heading="Low disk" message="Free some space."></win-info-bar>');
    expect(internals(el).role).toBe('region');
    expect(internals(el).ariaLabel).toBe('Low disk');
    await wait(200);
    expect(shadow(el, '.announcer').textContent).toBe('Warning: Low disk Free some space.');
    expect(part(el, 'close-button').getAttribute('aria-label')).toBe('Close');
  });
});
