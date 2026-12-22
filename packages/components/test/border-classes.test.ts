import base from '@winonweb/tokens/base.css?inline';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fixture, part, rgba, tokenValue } from './helpers.js';

/** The tokens package's border classes, for elements of a page's own, look as the controls do. */
describe('the border classes of @winonweb/tokens', () => {
  const sheet = document.createElement('style');
  sheet.textContent = base;
  beforeAll(() => document.head.append(sheet));
  afterAll(() => sheet.remove());
  afterEach(cleanup);

  const edges = (el: Element) => {
    const s = getComputedStyle(el);
    return {
      colors: [s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor].map(rgba),
      widths: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth],
      clip: s.backgroundClip,
    };
  };

  describe.each(['light', 'dark'] as const)('%s', (theme) => {
    it.each([
      ['win-control-elevation-border', '<win-button>B</win-button>'],
      ['win-accent-control-elevation-border', '<win-button appearance="accent">B</win-button>'],
      ['win-text-control-elevation-border', '<win-text-box></win-text-box>'],
    ])('%s is the border of %s', async (name, control) => {
      const own = await fixture(`<div class="${name}">B</div>`, theme);
      expect(edges(own)).toEqual(edges(part(await fixture(control, theme), 'base')));
    });

    it('a text field with the focus has the lower edge of a text box, and does not move', async () => {
      const own = await fixture<HTMLInputElement>(
        '<input class="win-text-control-elevation-border" style="width: 200px; background-color: #f00">',
        theme,
      );
      const before = own.getBoundingClientRect();
      own.focus();
      const after = own.getBoundingClientRect();
      expect([after.width, after.height]).toEqual([before.width, before.height]);
      const s = getComputedStyle(own);
      expect(s.outlineStyle).toBe('none');
      expect(rgba(s.borderBottomColor)[3]).toBe(0);
      expect(rgba(s.backgroundColor)).toEqual([255, 0, 0, 1]);
      const strip = s.backgroundImage.match(/(?:rgba?|color)\([^)]*\)/)![0];
      expect(rgba(strip)).toEqual(rgba(tokenValue(own, '--win-text-control-elevation-border-color-focused-bottom')));
      expect(s.backgroundSize).toMatch(/^100% 2px/);
      own.blur();
    });

    it('a round one has a ring of a gradient, 1px wide', async () => {
      const own = await fixture('<div class="win-circle-elevation-border" style="width: 40px; height: 40px"></div>', theme);
      const ring = getComputedStyle(own, '::after');
      // The width of its hole, and of the ring around it.
      expect(ring.width).toBe('38px');
      expect(ring.paddingTop).toBe('1px');
      expect(ring.backgroundImage).toMatch(/50%.*70%/);
      expect(ring.maskComposite).toMatch(/^exclude/);
      expect(ring.pointerEvents).toBe('none');
    });
  });
});
