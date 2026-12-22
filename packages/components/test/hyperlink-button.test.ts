import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinHyperlinkButton } from '../src/index.js';
import { argb, axNode, cleanup, fixture, internals, isChromium, part, rgba, settle, transitioned, wait } from './helpers.js';

afterEach(() => {
  cleanup();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
});

describe('win-hyperlink-button', () => {
  it('is a link with href and a button without', async () => {
    const el = await fixture<WinHyperlinkButton>('<win-hyperlink-button href="#x">Docs</win-hyperlink-button>');
    expect(internals(el).role).toBe('link');
    expect(el.tabIndex).toBe(0);
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('link');
      expect(ax.name).toBe('Docs');
    }
    el.removeAttribute('href');
    await settle(el.parentElement!);
    expect(internals(el).role).toBe('button');
    expect(el.shadowRoot!.querySelector('a')).toBeNull();
  });

  it('has the Button box: 32px tall, 5/11 padding, CornerRadius 4, no underline', async () => {
    const el = await fixture<WinHyperlinkButton>('<win-hyperlink-button href="#x">Link</win-hyperlink-button>');
    const base = getComputedStyle(part(el, 'base'));
    expect(el.getBoundingClientRect().height).toBe(32);
    expect(base.padding).toBe('5px 11px');
    expect(base.borderTopLeftRadius).toBe('4.5px');
    expect(base.textDecorationLine).toBe('none');
    expect(base.backgroundClip).toBe('border-box');
  });

  // Navigation waits for the click to finish propagating, and Firefox moves to a
  // fragment asynchronously, so every check waits.
  it('navigates on click and on Enter', async () => {
    const el = await fixture<WinHyperlinkButton>('<win-hyperlink-button href="#win-hl-1">Go</win-hyperlink-button>');
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    el.click();
    await vi.waitFor(() => expect(location.hash).toBe('#win-hl-1'));
    // The inner link's click does not re-enter the host.
    expect(onClick).toHaveBeenCalledTimes(1);

    el.href = '#win-hl-2';
    await settle(el.parentElement!);
    el.focus();
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(location.hash).toBe('#win-hl-2'));
  });

  it('does not navigate when any click listener cancels, as for <a>', async () => {
    const el = await fixture<WinHyperlinkButton>('<win-hyperlink-button href="#win-hl-x">Go</win-hyperlink-button>');
    // Added after the control's own listener, and on an ancestor: both run after it.
    el.addEventListener('click', (e) => e.preventDefault(), { once: true });
    el.click();
    el.parentElement!.addEventListener('click', (e) => e.preventDefault(), { once: true });
    el.click();
    await wait(100);
    expect(location.hash).toBe('');
  });

  it('does not navigate when disabled', async () => {
    const el = await fixture<WinHyperlinkButton>('<win-hyperlink-button href="#win-hl-off" disabled>Off</win-hyperlink-button>');
    el.click();
    await wait(100);
    expect(location.hash).toBe('');
    expect(el.hasAttribute('tabindex')).toBe(false);
  });

  describe('colors', () => {
    it('rest: AccentTextFillColorPrimary on a transparent fill and border', async () => {
      const light = await fixture<WinHyperlinkButton>('<win-hyperlink-button>L</win-hyperlink-button>', 'light');
      const dark = await fixture<WinHyperlinkButton>('<win-hyperlink-button>D</win-hyperlink-button>', 'dark');
      const l = getComputedStyle(part(light, 'base'));
      const d = getComputedStyle(part(dark, 'base'));
      // Gallery: #003E92 / #99EBFF.
      expect(rgba(l.color)).toEqual(argb('#FF003E92'));
      expect(rgba(d.color)).toEqual(argb('#FF99EBFF'));
      expect(rgba(l.backgroundColor)[3]).toBe(0);
      expect(rgba(l.borderTopColor)[3]).toBe(0);
      expect(rgba(l.borderBottomColor)[3]).toBe(0);
    });

    it('hover: SubtleFillColorSecondary fill, AccentTextFillColorSecondary text', async () => {
      const el = await fixture<WinHyperlinkButton>('<win-hyperlink-button>Hover</win-hyperlink-button>', 'light');
      await userEvent.hover(el);
      await transitioned();
      const s = getComputedStyle(part(el, 'base'));
      expect(rgba(s.backgroundColor)).toEqual(argb('#09000000'));
      expect(rgba(s.color)).toEqual(argb('#FF001A68'));
      await userEvent.unhover(el);
    });

    it('pressed: SubtleFillColorTertiary fill, AccentTextFillColorTertiary text', async () => {
      const el = await fixture<WinHyperlinkButton>('<win-hyperlink-button>Press</win-hyperlink-button>', 'light');
      el.focus();
      await userEvent.keyboard('[Space>]');
      await transitioned();
      const s = getComputedStyle(part(el, 'base'));
      expect(rgba(s.backgroundColor)).toEqual(argb('#06000000'));
      expect(rgba(s.color)).toEqual(argb('#FF0067C0'));
      await userEvent.keyboard('[/Space]');
    });

    it('disabled: AccentTextFillColorDisabled', async () => {
      const el = await fixture<WinHyperlinkButton>('<win-hyperlink-button disabled>Off</win-hyperlink-button>', 'dark');
      expect(rgba(getComputedStyle(part(el, 'base')).color)).toEqual(argb('#5DFFFFFF'));
    });
  });
});
