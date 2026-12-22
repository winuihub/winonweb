import { afterEach, describe, expect, it } from 'vitest';
import type { WinTooltip } from '../src/index.js';
import { cleanup, fixture, internals, part, settle, wait } from './helpers.js';

afterEach(cleanup);

const FAST = 'style="--win-duration-fast: 0ms"';

describe('win-tooltip', () => {
  it('describes its owner, by id or as the parent', async () => {
    const root = await fixture<HTMLElement>(
      `<div><button id="own">Save</button><win-tooltip for="own">Save it</win-tooltip>
       <button id="parent">Open<win-tooltip>Open it</win-tooltip></button></div>`,
    );
    const [a, b] = root.querySelectorAll<WinTooltip>('win-tooltip');
    expect(a.owner?.id).toBe('own');
    expect(root.querySelector('#own')!.getAttribute('aria-describedby')).toBe(a.id);
    expect(b.owner?.id).toBe('parent');
    expect(internals(a).role).toBe('tooltip');
    a.remove();
    expect(root.querySelector('#own')!.hasAttribute('aria-describedby')).toBe(false);
  });

  it('shows above the owner, centred and 12px clear, in WinUI tooltip style', async () => {
    const root = await fixture<HTMLElement>(
      `<div style="padding: 100px"><button id="o" style="width: 120px">Owner</button>
       <win-tooltip for="o" ${FAST}>Simple ToolTip</win-tooltip></div>`,
      'light',
    );
    const tip = root.querySelector<WinTooltip>('win-tooltip')!;
    let opened = 0;
    tip.addEventListener('open', () => opened++);
    tip.show();
    await settle();
    const base = part(tip, 'base');
    const s = getComputedStyle(base);
    expect(s.display).not.toBe('none');
    expect(opened).toBe(1);
    expect([s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]).toEqual(['6px', '9px', '8px', '9px']);
    // CornerRadius 4 on the centre of the border: 4.5 outside.
    expect(s.borderTopLeftRadius).toBe('4.5px');
    expect(s.fontSize).toBe('12px');
    const r = base.getBoundingClientRect();
    const o = root.querySelector('#o')!.getBoundingClientRect();
    expect(r.bottom).toBeCloseTo(o.top - 12, 3);
    // Within a layout unit (1/64 px).
    expect(Math.abs(r.left + r.width / 2 - (o.left + o.width / 2))).toBeLessThan(1 / 32);
    expect(r.height).toBe(32);
  });

  // The Gallery's box is 97.5 inside its border: 79.328 of text rounded up to the device
  // pixel (79.5 at 2x) plus 18 of padding. The web box is 97.33 inside the border.
  it('draws 12px text at opsz 9, as WinUI does for 9pt', async (ctx) => {
    const width = (font: string, text = 'Simple ToolTip') => {
      const s = document.createElement('span');
      s.style.cssText = `font: ${font}; position: absolute; white-space: nowrap`;
      s.textContent = text;
      document.body.append(s);
      const w = s.getBoundingClientRect().width;
      s.remove();
      return w;
    };
    // Segoe UI Variable is a Windows font: nothing to check without it.
    if (width('12px "Segoe UI Variable Text", monospace') === width('12px monospace')) ctx.skip();
    // Firefox on Windows Server has it, and cannot open it by the name that the tokens use.
    const faces = await document.fonts.load('12px "WinOnWeb Segoe UI Variable Caption"').catch(() => []);
    if (!faces.length) ctx.skip();

    const root = await fixture<HTMLElement>(
      `<div style="padding: 100px"><button id="o">Owner</button>
       <win-tooltip for="o" ${FAST}>Simple ToolTip</win-tooltip></div>`,
      'light',
    );
    const tip = root.querySelector<WinTooltip>('win-tooltip')!;
    tip.show();
    await settle();
    const text = part(tip, 'text');
    text.style.minWidth = '';
    const natural = text.getBoundingClientRect().width;
    if (/Chrome|Firefox/.test(navigator.userAgent)) {
      // opsz 9. The Small instance (opsz 8) was 80.547.
      expect(natural).toBeCloseTo(79.33, 1);
    } else {
      // WebKit ignores the @font-face variation descriptor; the alias's local() names the
      // Small instance, the closest one.
      expect(natural).toBeCloseTo(width('12px "Segoe UI Variable Small"'), 1);
    }
  });

  it('rounds the text width up to the device pixel, widening the surface', async () => {
    const root = await fixture<HTMLElement>(
      `<div style="padding: 100px"><button id="o">Owner</button>
       <win-tooltip for="o" ${FAST}>Simple ToolTip</win-tooltip></div>`,
      'light',
    );
    const tip = root.querySelector<WinTooltip>('win-tooltip')!;
    tip.show();
    await settle();
    const dpr = window.devicePixelRatio;
    const text = part(tip, 'text');
    const rounded = text.getBoundingClientRect().width;
    expect(Math.abs(rounded * dpr - Math.round(rounded * dpr))).toBeLessThan(0.01);
    // padding 9 + 9, border 1 + 1
    expect(part(tip, 'base').getBoundingClientRect().width).toBeCloseTo(rounded + 20, 3);
    text.style.minWidth = '';
    const natural = text.getBoundingClientRect().width;
    expect(rounded).toBe(Math.ceil(natural * dpr - 0.01) / dpr);
  });

  it('flips below when there is no room above', async () => {
    const root = await fixture<HTMLElement>(
      `<div style="position: fixed; top: 0; left: 200px"><button id="o">Owner</button>
       <win-tooltip for="o" ${FAST}>Below</win-tooltip></div>`,
    );
    const tip = root.querySelector<WinTooltip>('win-tooltip')!;
    tip.show();
    await settle();
    const r = part(tip, 'base').getBoundingClientRect();
    const o = root.querySelector('#o')!.getBoundingClientRect();
    expect(r.top).toBeCloseTo(o.bottom + 12, 3);
    expect(part(tip, 'base').dataset.placement).toBe('bottom');
  });

  it('opens 800ms after keyboard focus and closes on blur', async () => {
    const root = await fixture<HTMLElement>(`<div><button id="o">Owner</button><win-tooltip for="o" ${FAST}>Tip</win-tooltip></div>`);
    const tip = root.querySelector<WinTooltip>('win-tooltip')!;
    const owner = root.querySelector<HTMLButtonElement>('#o')!;
    owner.focus();
    await wait(600);
    expect(tip.open).toBe(false);
    await wait(300);
    expect(tip.open).toBe(true);
    owner.blur();
    await settle();
    expect(tip.open).toBe(false);
  });

  it('closes on most keys but not arrows, Space or Home', async () => {
    const root = await fixture<HTMLElement>(`<div><button id="o">Owner</button><win-tooltip for="o" ${FAST}>Tip</win-tooltip></div>`);
    const tip = root.querySelector<WinTooltip>('win-tooltip')!;
    tip.show();
    await settle();
    for (const key of ['ArrowDown', ' ', 'Home']) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      expect(tip.open).toBe(true);
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tip.open).toBe(false);
  });

  it('shows one tooltip at a time and hides the surface after the fade', async () => {
    const root = await fixture<HTMLElement>(
      `<div><button id="a">A</button><button id="b">B</button>
       <win-tooltip for="a">A</win-tooltip><win-tooltip for="b">B</win-tooltip></div>`,
    );
    const [a, b] = root.querySelectorAll<WinTooltip>('win-tooltip');
    a.show();
    await settle();
    b.show();
    await settle(root);
    expect(a.open).toBe(false);
    expect(b.open).toBe(true);
    await wait(250);
    expect(getComputedStyle(part(a, 'base')).display).toBe('none');
  });

  it('does not open automatically while disabled', async () => {
    const root = await fixture<HTMLElement>(`<div><button id="o">Owner</button><win-tooltip for="o" disabled>Tip</win-tooltip></div>`);
    root.querySelector<HTMLButtonElement>('#o')!.focus();
    await wait(900);
    expect(root.querySelector<WinTooltip>('win-tooltip')!.open).toBe(false);
  });
});
