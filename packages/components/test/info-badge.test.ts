import { afterEach, describe, expect, it } from 'vitest';
import type { WinInfoBadge, WinNavigationView, WinNavigationViewItem } from '../src/index.js';
import { argb, axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow } from './helpers.js';

afterEach(cleanup);

const size = (el: Element): [number, number] => {
  const r = el.getBoundingClientRect();
  return [r.width, r.height];
};

describe('win-info-badge', () => {
  it('is a dot, 4 by 4, with nothing in it', async () => {
    const el = await fixture<WinInfoBadge>('<win-info-badge></win-info-badge>');
    expect(size(el)).toEqual([4, 4]);
    expect(getComputedStyle(part(el, 'badge')).borderTopLeftRadius).toBe('2px');
    expect(el.shadowRoot!.querySelector('[part="value"]')).toBeNull();
    expect(part(el, 'icon').hidden).toBe(true);
  });

  it('shows a value, 16 tall and at least as wide', async () => {
    const el = await fixture<WinInfoBadge>('<win-info-badge value="0"></win-info-badge>');
    expect(part(el, 'value').textContent).toBe('0');
    expect(size(el)).toEqual([16, 16]);
    expect(getComputedStyle(part(el, 'badge')).borderTopLeftRadius).toBe('8px');
    el.value = 1000;
    await settle(el.parentElement!);
    await nextFrame();
    const box = part(el, 'badge').getBoundingClientRect();
    const text = part(el, 'value').getBoundingClientRect();
    expect(box.height).toBe(16);
    // 4 at each side of the text, rounded up to a device pixel.
    expect(box.width - text.width).toBeGreaterThanOrEqual(7.99);
    expect(box.width - text.width).toBeLessThan(9.01);
    expect(Math.abs(text.left - box.left - (box.right - text.right))).toBeLessThan(0.1);
    el.value = 2;
    await settle(el.parentElement!);
    await nextFrame();
    expect(size(el)).toEqual([16, 16]);
  });

  it('has no value below 0 or when the attribute is not a number', async () => {
    const el = await fixture<WinInfoBadge>('<win-info-badge value="-1"></win-info-badge>');
    expect(size(el)).toEqual([4, 4]);
    el.setAttribute('value', 'many');
    expect(el.value).toBeUndefined();
    el.setAttribute('value', '3');
    expect(el.value).toBe(3);
    el.removeAttribute('value');
    await settle(el.parentElement!);
    expect(size(el)).toEqual([4, 4]);
  });

  it('shows an icon of 8 in 16, unless it has a value', async () => {
    const el = await fixture<WinInfoBadge>('<win-info-badge icon="&#xE895;"></win-info-badge>');
    expect(size(el)).toEqual([16, 16]);
    expect(size(part(el, 'icon'))).toEqual([8, 8]);
    expect(part(el, 'icon').textContent).toBe('\uE895');
    el.value = 7;
    await settle(el.parentElement!);
    expect(part(el, 'icon').hidden).toBe(true);
    expect(part(el, 'value').textContent).toBe('7');
  });

  it('takes an icon of your own, also one added later', async () => {
    const el = await fixture<WinInfoBadge>('<win-info-badge></win-info-badge>');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('slot', 'icon');
    el.append(svg);
    await nextFrame();
    await settle(el.parentElement!);
    expect(size(el)).toEqual([16, 16]);
    expect(size(svg)).toEqual([8, 8]);
  });

  it("shows WinUI's icon of a severity when asked", async () => {
    const icons = { attention: '\uEA38', informational: '\uF13F', success: '\uE8FB', caution: '\uE8C9', critical: '\uE711' };
    for (const [severity, glyph] of Object.entries(icons)) {
      const el = await fixture<WinInfoBadge>(`<win-info-badge severity="${severity}" severity-icon></win-info-badge>`);
      expect(part(el, 'icon').textContent, severity).toBe(glyph);
    }
    const plain = await fixture<WinInfoBadge>('<win-info-badge severity="success"></win-info-badge>');
    expect(size(plain)).toEqual([4, 4]);
  });

  it('has the colors of its severity in light and dark', async () => {
    const colors: Record<string, [string, string]> = {
      '': ['#FF0067C0', '#FF4CC2FF'],
      attention: ['#FF0078D4', '#FF4CC2FF'],
      informational: ['#FF8A8A8A', '#FF9D9D9D'],
      success: ['#FF0F7B0F', '#FF6CCB5F'],
      caution: ['#FF9D5D00', '#FFFCE100'],
      critical: ['#FFC42B1C', '#FFFF99A4'],
    };
    for (const [severity, [light, dark]] of Object.entries(colors)) {
      for (const [theme, fill, text] of [['light', light, '#FFFFFFFF'], ['dark', dark, '#FF000000']] as const) {
        const el = await fixture<WinInfoBadge>(`<win-info-badge value="1" ${severity && `severity="${severity}"`}></win-info-badge>`, theme);
        const style = getComputedStyle(part(el, 'badge'));
        expect(rgba(style.backgroundColor), `${severity} ${theme}`).toEqual(argb(fill));
        expect(rgba(style.color), `${severity} ${theme}`).toEqual(argb(text));
      }
    }
  });

  it('takes no focus, and is an image only with a label', async () => {
    const el = await fixture<WinInfoBadge>('<win-info-badge severity="critical" severity-icon></win-info-badge>');
    expect(el.hasAttribute('tabindex')).toBe(false);
    expect(internals(el).role).toBeNull();
    el.setAttribute('aria-label', 'Failed');
    expect(internals(el).role).toBe('img');
    if (isChromium) {
      const ax = await axNode(el);
      expect([ax.role, ax.name]).toEqual(['image', 'Failed']);
    }
    el.removeAttribute('aria-label');
    expect(internals(el).role).toBeNull();
  });

  it('is part of the name of what it is in', async () => {
    const button = await fixture('<button>Inbox <win-info-badge value="5"></win-info-badge></button>');
    if (isChromium) expect((await axNode(button)).name).toBe('Inbox 5');
  });
});

describe('win-info-badge in a navigation view', () => {
  const view = async (mode: string, badge: string): Promise<WinNavigationViewItem> => {
    const el = await fixture<WinNavigationView>(
      `<win-navigation-view pane-display-mode="${mode}" ${mode === 'left' ? '' : 'pane-closed'} style="width: 800px; height: 300px">
        <win-navigation-view-item slot="menu" icon="&#xE715;">Inbox${badge}</win-navigation-view-item>
      </win-navigation-view>`,
    );
    await nextFrame();
    await settle(el.parentElement!);
    return el.querySelector('win-navigation-view-item')!;
  };
  const badgeIn = (item: Element): DOMRect => item.querySelector('win-info-badge')!.getBoundingClientRect();
  const FIVE = '<win-info-badge slot="info-badge" value="5"></win-info-badge>';
  const DOT = '<win-info-badge slot="info-badge"></win-info-badge>';

  it('sits at the end of the row, centered', async () => {
    for (const markup of [FIVE, DOT]) {
      const item = await view('left', markup);
      const row = shadow(item, '.row').getBoundingClientRect();
      const b = badgeIn(item);
      expect(row.right - b.right).toBeCloseTo(14, 1);
      expect(b.top + b.height / 2).toBeCloseTo(row.top + row.height / 2, 1);
    }
  });

  it('sits in the top corner of a closed pane', async () => {
    for (const markup of [FIVE, DOT]) {
      const item = await view('left-compact', markup);
      const row = shadow(item, '.row').getBoundingClientRect();
      const b = badgeIn(item);
      expect([row.right - b.right, b.top - row.top]).toEqual([2, 2]);
    }
  });

  it('sits above the end of the label in a top pane, where a dot takes the room of a number', async () => {
    const plain = (await view('top', '')).getBoundingClientRect().width;
    const five = await view('top', FIVE);
    expect(five.getBoundingClientRect().width).toBeCloseTo(plain + 2, 1);
    const dot = await view('top', DOT);
    expect(dot.getBoundingClientRect().width).toBeCloseTo(plain, 1);
    const label = part(dot, 'label').getBoundingClientRect();
    expect(badgeIn(dot).left - label.right).toBeCloseTo(1, 1);
  });

  it("is read with the item's name, also in a closed pane", async () => {
    for (const mode of ['left', 'left-compact']) {
      const item = await view(mode, FIVE);
      if (isChromium) expect((await axNode(shadow(item, '.row'))).name, mode).toBe('Inbox 5');
    }
    const named = await view('left-compact', '<win-info-badge slot="info-badge" aria-label="new mail"></win-info-badge>');
    if (isChromium) expect((await axNode(shadow(named, '.row'))).name).toBe('Inbox new mail');
  });
});
