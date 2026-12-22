import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinToggleSwitch } from '../src/index.js';
import { argb, axNode, cleanup, fill, fixture, internals, isChromium, part, rgba, settle, shadow, transitioned, wait } from './helpers.js';

afterEach(cleanup);

/** Knob geometry relative to the track, once transitions settle. */
async function knob(el: WinToggleSwitch) {
  await wait(350);
  const t = part(el, 'track').getBoundingClientRect();
  const k = part(el, 'thumb').getBoundingClientRect();
  return { x: k.left - t.left, y: k.top - t.top, w: k.width, h: k.height };
}

describe('win-toggle-switch', () => {
  it('renders a 40x20 track, Off content, and the switch role named by its header', async () => {
    const el = await fixture<WinToggleSwitch>('<win-toggle-switch header="Wi-Fi"></win-toggle-switch>');
    const track = part(el, 'track').getBoundingClientRect();
    expect([track.width, track.height]).toEqual([40, 20]);
    expect(part(el, 'header').hidden).toBe(false);
    expect(part(el, 'header').textContent!.trim()).toBe('Wi-Fi');
    expect(getComputedStyle(part(el, 'header')).paddingBottom).toBe('4px');
    expect(getComputedStyle(shadow(el, '.off')).visibility).toBe('visible');
    expect(getComputedStyle(shadow(el, '.on')).visibility).toBe('hidden');
    expect(el.getBoundingClientRect().width).toBeGreaterThanOrEqual(154);
    // Switch row: 10 + 20 + 10.
    expect(shadow(el, '.area').getBoundingClientRect().height).toBe(40);
    expect(internals(el).role).toBe('switch');
    expect(internals(el).ariaLabel).toBe('Wi-Fi');
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('switch');
      expect(ax.name).toBe('Wi-Fi');
      expect(ax.props.checked).toBe('false');
    }
  });

  it('hides the header when there is none and takes the name from a header slot', async () => {
    const el = await fixture<WinToggleSwitch>('<win-toggle-switch></win-toggle-switch>');
    expect(part(el, 'header').hidden).toBe(true);
    const slotted = await fixture<WinToggleSwitch>('<win-toggle-switch><b slot="header">Airplane mode</b></win-toggle-switch>');
    await settle();
    expect(part(slotted, 'header').hidden).toBe(false);
    expect(internals(slotted).ariaLabel).toBe('Airplane mode');
  });

  it('moves and resizes the knob like the WinUI template', async () => {
    const el = await fixture<WinToggleSwitch>('<win-toggle-switch></win-toggle-switch>');
    expect(await knob(el)).toEqual({ x: 3.5, y: 4, w: 12, h: 12 });
    el.checked = true;
    await el.updateComplete;
    expect(await knob(el)).toEqual({ x: 23.5, y: 4, w: 12, h: 12 });

    await userEvent.hover(part(el, 'track'));
    expect(await knob(el)).toEqual({ x: 22.5, y: 3, w: 14, h: 14 });
    await userEvent.unhover(part(el, 'track'));

    el.focus();
    await userEvent.keyboard('[Space>]');
    // Pressed: 17x14, right-aligned 3px from the end when on.
    expect(await knob(el)).toEqual({ x: 20, y: 3, w: 17, h: 14 });
    await userEvent.keyboard('[/Space]');
    expect(el.checked).toBe(false);
  });

  it('toggles on click, Space release and Left/Right arrows', async () => {
    const el = await fixture<WinToggleSwitch>('<win-toggle-switch></win-toggle-switch>');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.click();
    expect(el.checked).toBe(true);
    await el.updateComplete;
    expect(internals(el).ariaChecked).toBe('true');
    expect(getComputedStyle(shadow(el, '.on')).visibility).toBe('visible');

    el.focus();
    await userEvent.keyboard('[Space>]');
    expect(el.checked).toBe(true);
    await userEvent.keyboard('[/Space]');
    expect(el.checked).toBe(false);

    await userEvent.keyboard('{ArrowRight}');
    expect(el.checked).toBe(true);
    await userEvent.keyboard('{ArrowRight}');
    expect(el.checked).toBe(true);
    await userEvent.keyboard('{ArrowLeft}');
    expect(el.checked).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(4);

    await userEvent.keyboard('{Enter}');
    expect(el.checked).toBe(false);
  });

  it('does nothing while disabled', async () => {
    const el = await fixture<WinToggleSwitch>('<win-toggle-switch disabled></win-toggle-switch>');
    el.click();
    expect(el.checked).toBe(false);
    expect(el.hasAttribute('tabindex')).toBe(false);
    expect(internals(el).ariaDisabled).toBe('true');
  });

  it('submits name=value while on and resets to its initial state', async () => {
    const form = await fixture<HTMLFormElement>('<form><win-toggle-switch name="wifi" checked></win-toggle-switch><win-toggle-switch name="bt" value="1"></win-toggle-switch></form>');
    const [wifi, bt] = form.querySelectorAll<WinToggleSwitch>('win-toggle-switch');
    const data = () => [...new FormData(form)].map(([k, v]) => `${k}=${v}`);
    expect(data()).toEqual(['wifi=on']);
    wifi.click();
    bt.click();
    await settle(form);
    expect(data()).toEqual(['bt=1']);
    form.reset();
    await settle(form);
    expect(data()).toEqual(['wifi=on']);
  });

  it('uses custom on/off content', async () => {
    const el = await fixture<WinToggleSwitch>('<win-toggle-switch on-content="Working" off-content="Do work"></win-toggle-switch>');
    expect(part(el, 'content').textContent!.replace(/\s+/g, ' ').trim()).toBe('Working Do work');
    expect(part(el, 'content').getAttribute('aria-hidden')).toBe('true');
  });

  describe('brushes', () => {
    it('off: ControlAltFillColorSecondary track, ControlStrongStrokeColorDefault stroke, TextFillColorSecondary knob', async () => {
      const el = await fixture<WinToggleSwitch>('<win-toggle-switch></win-toggle-switch>', 'light');
      const outer = getComputedStyle(part(el, 'track'), '::before');
      expect(fill(part(el, 'track'), '::before')).toEqual(argb('#06000000'));
      expect(rgba(outer.borderTopColor)).toEqual(argb('#72000000'));
      expect(rgba(getComputedStyle(part(el, 'thumb')).backgroundColor)).toEqual(argb('#9E000000'));
      el.parentElement!.dataset.winTheme = 'dark';
      expect(fill(part(el, 'track'), '::before')).toEqual(argb('#19000000'));
      expect(rgba(getComputedStyle(part(el, 'thumb')).backgroundColor)).toEqual(argb('#C5FFFFFF'));
    });

    it('on: AccentFillColorDefault track and TextOnAccentFillColorPrimary knob, per theme', async () => {
      const el = await fixture<WinToggleSwitch>('<win-toggle-switch checked></win-toggle-switch>', 'light');
      await transitioned();
      const bounds = () => getComputedStyle(part(el, 'track'), '::after');
      expect(rgba(bounds().backgroundColor)).toEqual(argb('#FF0067C0'));
      expect(bounds().opacity).toBe('1');
      expect(getComputedStyle(part(el, 'track'), '::before').opacity).toBe('0');
      expect(rgba(getComputedStyle(part(el, 'thumb')).backgroundColor)).toEqual(argb('#FFFFFFFF'));
      el.parentElement!.dataset.winTheme = 'dark';
      await transitioned();
      expect(rgba(bounds().backgroundColor)).toEqual(argb('#FF4CC2FF'));
      expect(rgba(getComputedStyle(part(el, 'thumb')).backgroundColor)).toEqual(argb('#FF000000'));
    });

    it('disabled: ControlStrongStrokeColorDisabled stroke and TextFillColorDisabled knob/text', async () => {
      const el = await fixture<WinToggleSwitch>('<win-toggle-switch disabled header="H"></win-toggle-switch>', 'light');
      expect(rgba(getComputedStyle(part(el, 'track'), '::before').borderTopColor)).toEqual(argb('#37000000'));
      expect(rgba(getComputedStyle(part(el, 'thumb')).backgroundColor)).toEqual(argb('#5C000000'));
      expect(rgba(getComputedStyle(part(el, 'header')).color)).toEqual(argb('#5C000000'));
    });
  });
});
