import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinToggleButton } from '../src/index.js';
import { argb, axNode, cleanup, fixture, internals, isChromium, part, rgba, settle, tokenValue, transitioned } from './helpers.js';

afterEach(cleanup);

describe('win-toggle-button', () => {
  it('is a button with aria-pressed', async () => {
    const el = await fixture<WinToggleButton>('<win-toggle-button>Bold</win-toggle-button>');
    expect(internals(el).role).toBe('button');
    expect(internals(el).ariaPressed).toBe('false');
    el.checked = true;
    await settle(el.parentElement!);
    expect(internals(el).ariaPressed).toBe('true');
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('button');
      expect(ax.name).toBe('Bold');
      expect(ax.props.pressed).toBe('true');
    }
  });

  it('toggles on click, Space and Enter, firing input and change', async () => {
    const el = await fixture<WinToggleButton>('<win-toggle-button>T</win-toggle-button>');
    const onChange = vi.fn();
    const onInput = vi.fn();
    el.addEventListener('change', onChange);
    el.addEventListener('input', onInput);
    el.click();
    expect(el.checked).toBe(true);
    el.focus();
    await userEvent.keyboard('[Space>]');
    expect(el.checked).toBe(true);
    await userEvent.keyboard('[/Space]');
    expect(el.checked).toBe(false);
    await userEvent.keyboard('{Enter}');
    expect(el.checked).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onInput).toHaveBeenCalledTimes(3);
  });

  it('cycles through indeterminate with three-state', async () => {
    const el = await fixture<WinToggleButton>('<win-toggle-button three-state checked>T</win-toggle-button>');
    el.click();
    expect([el.checked, el.indeterminate]).toEqual([false, true]);
    await settle(el.parentElement!);
    expect(internals(el).ariaPressed).toBe('mixed');
    el.click();
    expect([el.checked, el.indeterminate]).toEqual([false, false]);
    el.click();
    expect([el.checked, el.indeterminate]).toEqual([true, false]);
  });

  it('submits name=value while checked and resets to its initial state', async () => {
    const form = await fixture<HTMLFormElement>('<form><win-toggle-button name="bold" value="1">B</win-toggle-button></form>');
    const el = form.querySelector('win-toggle-button')!;
    expect([...new FormData(form)]).toEqual([]);
    el.click();
    await settle(form);
    expect([...new FormData(form)]).toEqual([['bold', '1']]);
    form.reset();
    await settle(form);
    expect(el.checked).toBe(false);
  });

  it('is inert when disabled', async () => {
    const el = await fixture<WinToggleButton>('<win-toggle-button disabled>T</win-toggle-button>');
    el.click();
    expect(el.checked).toBe(false);
  });

  describe('colors', () => {
    it('unchecked is the standard Button', async () => {
      const el = await fixture<WinToggleButton>('<win-toggle-button>T</win-toggle-button>', 'light');
      const s = getComputedStyle(part(el, 'base'));
      expect(el.getBoundingClientRect().height).toBe(32);
      expect(rgba(s.backgroundColor)).toEqual(argb('#B3FFFFFF'));
      expect(rgba(s.borderBottomColor)).toEqual(argb('#29000000'));
      expect(s.backgroundClip).toBe('padding-box');
    });

    it('checked is the accent Button: border-box fill under the accent elevation border', async () => {
      const light = await fixture<WinToggleButton>('<win-toggle-button checked>T</win-toggle-button>', 'light');
      const dark = await fixture<WinToggleButton>('<win-toggle-button checked>T</win-toggle-button>', 'dark');
      const l = getComputedStyle(part(light, 'base'));
      const d = getComputedStyle(part(dark, 'base'));
      expect(rgba(l.backgroundColor)).toEqual(argb('#FF0067C0'));
      expect(rgba(d.backgroundColor)).toEqual(argb('#FF4CC2FF'));
      expect(rgba(l.color)).toEqual(argb('#FFFFFFFF'));
      expect(rgba(d.color)).toEqual(argb('#FF000000'));
      expect(l.backgroundClip).toBe('border-box');
      expect(rgba(l.borderTopColor)).toEqual(argb('#14FFFFFF'));
      expect(rgba(l.borderBottomColor)).toEqual(argb('#66000000'));
    });

    it('indeterminate looks unchecked', async () => {
      const el = await fixture<WinToggleButton>('<win-toggle-button checked indeterminate>T</win-toggle-button>', 'light');
      expect(rgba(getComputedStyle(part(el, 'base')).backgroundColor)).toEqual(argb('#B3FFFFFF'));
    });

    it('checked pressed: AccentFillColorTertiary, TextOnAccentFillColorSecondary, transparent border', async () => {
      const el = await fixture<WinToggleButton>('<win-toggle-button checked>T</win-toggle-button>', 'light');
      el.focus();
      await userEvent.keyboard('[Space>]');
      await transitioned();
      const s = getComputedStyle(part(el, 'base'));
      expect(rgba(s.backgroundColor)).toEqual(rgba('rgb(0 103 192 / 0.8)'));
      expect(rgba(s.color)).toEqual(argb('#B3FFFFFF'));
      expect(rgba(s.borderBottomColor)[3]).toBe(0);
      await userEvent.keyboard('[/Space]');
    });

    it('checked disabled: AccentFillColorDisabled inside a transparent border (InnerBorderEdge)', async () => {
      const el = await fixture<WinToggleButton>('<win-toggle-button checked disabled>T</win-toggle-button>', 'dark');
      const s = getComputedStyle(part(el, 'base'));
      expect(rgba(s.backgroundColor)).toEqual(rgba(tokenValue(el, '--win-accent-fill-color-disabled')));
      expect(rgba(s.color)).toEqual(rgba(tokenValue(el, '--win-text-on-accent-fill-color-disabled', 'color')));
      expect(rgba(s.borderTopColor)[3]).toBe(0);
      expect(s.backgroundClip).toBe('padding-box');
    });
  });
});
