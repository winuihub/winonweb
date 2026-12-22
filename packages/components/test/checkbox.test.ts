import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinCheckbox } from '../src/index.js';
import { argb, axNode, cleanup, fill, fixture, internals, isChromium, part, rgba, settle, shadow, wait } from './helpers.js';

afterEach(cleanup);

describe('win-checkbox', () => {
  it('renders a 20px box, the label and the checkbox role', async () => {
    const el = await fixture<WinCheckbox>('<win-checkbox>Accept</win-checkbox>');
    const box = part(el, 'control').getBoundingClientRect();
    expect([box.width, box.height]).toEqual([20, 20]);
    expect(el.getBoundingClientRect().height).toBe(32);
    expect(el.getBoundingClientRect().width).toBeGreaterThanOrEqual(120);
    expect(getComputedStyle(part(el, 'label')).padding).toBe('5px 0px 0px 8px');
    expect(internals(el).role).toBe('checkbox');
    expect(internals(el).ariaChecked).toBe('false');
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('checkbox');
      expect(ax.name).toBe('Accept');
      expect(ax.props.checked).toBe('false');
    }
  });

  it('sets a wrapped label in TextBlock lines (18.62), the first where a single line is', async () => {
    const el = await fixture<WinCheckbox>(
      '<win-checkbox style="width: 220px">A label that is long enough to need three lines of text in the two hundred pixels it has here</win-checkbox>',
    );
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = [...new Set([...range.getClientRects()].map((r) => Math.round(r.top)))];
    expect(tops.length).toBe(3);
    expect((tops[2] - tops[0]) / 2).toBeLessThan(19.1);
    // Capture app, lab_a_wrapped: 61 high at 2x; the text's height is rounded up to a device pixel.
    const high = 5 + Math.ceil(3 * 18.62 * devicePixelRatio - 0.01) / devicePixelRatio;
    await vi.waitFor(() => expect(el.getBoundingClientRect().height).toBeCloseTo(high, 1));
    const { height, top } = el.getBoundingClientRect();
    const box = part(el, 'control').getBoundingClientRect();
    expect(Math.abs(box.top + 10 - (top + height / 2))).toBeLessThanOrEqual(0.5);
  });

  it('reports checked and mixed states', async () => {
    const el = await fixture<WinCheckbox>('<win-checkbox checked>A</win-checkbox>');
    expect(internals(el).ariaChecked).toBe('true');
    el.indeterminate = true;
    await el.updateComplete;
    expect(internals(el).ariaChecked).toBe('mixed');
    if (isChromium) expect((await axNode(el)).props.checked).toBe('mixed');
  });

  it('draws the check only when checked and the dash only when indeterminate', async () => {
    const el = await fixture<WinCheckbox>('<win-checkbox>A</win-checkbox>');
    const check = shadow(el, '.check');
    const dash = shadow(el, '.dash');
    expect(getComputedStyle(check).visibility).toBe('hidden');
    el.checked = true;
    await el.updateComplete;
    expect(getComputedStyle(check).visibility).toBe('visible');
    expect(getComputedStyle(dash).visibility).toBe('hidden');
    el.indeterminate = true;
    await el.updateComplete;
    expect(getComputedStyle(check).visibility).toBe('hidden');
    expect(getComputedStyle(dash).visibility).toBe('visible');
  });

  it('toggles on click, and on Space release; Enter does nothing', async () => {
    const el = await fixture<WinCheckbox>('<win-checkbox>A</win-checkbox>');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.click();
    expect(el.checked).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);

    el.focus();
    await userEvent.keyboard('[Space>]');
    expect(el.checked).toBe(true);
    expect(internals(el).states.has('pressed')).toBe(true);
    await userEvent.keyboard('[/Space]');
    expect(el.checked).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(2);

    await userEvent.keyboard('{Enter}');
    expect(el.checked).toBe(false);
  });

  it('goes from indeterminate to unchecked, and cycles with three-state (ToggleButton.OnToggle)', async () => {
    const el = await fixture<WinCheckbox>('<win-checkbox indeterminate>A</win-checkbox>');
    el.click();
    expect([el.checked, el.indeterminate]).toEqual([false, false]);

    el.threeState = true;
    el.click();
    expect([el.checked, el.indeterminate]).toEqual([true, false]);
    el.click();
    expect([el.checked, el.indeterminate]).toEqual([false, true]);
    el.click();
    expect([el.checked, el.indeterminate]).toEqual([false, false]);
  });

  it('participates in forms: value, reset, disabled, required', async () => {
    const form = await fixture<HTMLFormElement>(`
      <form>
        <win-checkbox name="a" checked>A</win-checkbox>
        <win-checkbox name="b" value="yes">B</win-checkbox>
        <win-checkbox name="c" checked disabled>C</win-checkbox>
      </form>`);
    const [a, b] = form.querySelectorAll<WinCheckbox>('win-checkbox');
    const data = () => [...new FormData(form)].map(([k, v]) => `${k}=${v}`);
    expect(data()).toEqual(['a=on']);
    b.click();
    await settle(form);
    expect(data()).toEqual(['a=on', 'b=yes']);
    a.click();
    await settle(form);
    expect(data()).toEqual(['b=yes']);
    form.reset();
    await settle(form);
    expect([a.checked, b.checked]).toEqual([true, false]);
    expect(data()).toEqual(['a=on']);

    b.required = true;
    await settle(form);
    expect(b.checkValidity()).toBe(false);
    expect(b.validity.valueMissing).toBe(true);
    expect(form.checkValidity()).toBe(false);
    b.checked = true;
    await settle(form);
    expect(form.checkValidity()).toBe(true);
  });

  it('toggles when its <label for> is clicked', async () => {
    const wrap = await fixture<HTMLDivElement>('<div><label for="cb">Outside label</label><win-checkbox id="cb"></win-checkbox></div>');
    const el = wrap.querySelector<WinCheckbox>('win-checkbox')!;
    wrap.querySelector('label')!.click();
    expect(el.checked).toBe(true);
  });

  describe('brushes', () => {
    it('unchecked: ControlAltFillColorSecondary fill, ControlStrongStrokeColorDefault stroke', async () => {
      const light = await fixture<WinCheckbox>('<win-checkbox>L</win-checkbox>', 'light');
      const dark = await fixture<WinCheckbox>('<win-checkbox>D</win-checkbox>', 'dark');
      const l = getComputedStyle(part(light, 'control'));
      const d = getComputedStyle(part(dark, 'control'));
      expect(fill(part(light, 'control'))).toEqual(argb('#06000000'));
      expect(fill(part(dark, 'control'))).toEqual(argb('#19000000'));
      expect(rgba(l.borderTopColor)).toEqual(argb('#72000000'));
      expect(rgba(d.borderTopColor)).toEqual(argb('#8BFFFFFF'));
      expect(l.borderTopLeftRadius).toBe('4.5px'); // RadiusX 4 on the centre of the stroke
    });

    it('checked: AccentFillColorDefault, TextOnAccentFillColorPrimary glyph, per theme', async () => {
      const el = await fixture<WinCheckbox>('<win-checkbox checked>L</win-checkbox>', 'light');
      const box = () => fill(part(el, 'control'));
      const glyph = () => rgba(getComputedStyle(part(el, 'glyph')).stroke);
      expect(box()).toEqual(argb('#FF0067C0'));
      expect(glyph()).toEqual(argb('#FFFFFFFF'));
      el.parentElement!.dataset.winTheme = 'dark';
      expect(box()).toEqual(argb('#FF4CC2FF'));
      expect(glyph()).toEqual(argb('#FF000000'));
    });

    it('checked pressed: AccentFillColorTertiary, TextOnAccentFillColorSecondary glyph', async () => {
      const el = await fixture<WinCheckbox>('<win-checkbox checked>L</win-checkbox>', 'light');
      el.focus();
      await userEvent.keyboard('[Space>]');
      expect(fill(part(el, 'control'))).toEqual(rgba('rgb(0 103 192 / 0.8)'));
      expect(rgba(getComputedStyle(part(el, 'glyph')).stroke)).toEqual(argb('#B3FFFFFF'));
      await userEvent.keyboard('[/Space]');
    });

    it('unchecked hover and disabled states', async () => {
      const el = await fixture<WinCheckbox>('<win-checkbox>L</win-checkbox>', 'light');
      await userEvent.hover(el);
      expect(fill(part(el, 'control'))).toEqual(argb('#0F000000'));
      await userEvent.unhover(el);
      el.disabled = true;
      await el.updateComplete;
      const s = getComputedStyle(part(el, 'control'));
      expect(fill(part(el, 'control'))[3]).toBe(0);
      expect(rgba(s.borderTopColor)).toEqual(argb('#37000000'));
      expect(rgba(getComputedStyle(part(el, 'label')).color)).toEqual(argb('#5C000000'));
    });

    it('checked disabled: AccentFillColorDisabled fill, ControlStrongStrokeColorDisabled stroke', async () => {
      const el = await fixture<WinCheckbox>('<win-checkbox checked disabled>L</win-checkbox>', 'dark');
      const s = getComputedStyle(part(el, 'control'));
      expect(fill(part(el, 'control'))).toEqual(argb('#28FFFFFF'));
      expect(rgba(s.borderTopColor)).toEqual(argb('#28FFFFFF'));
      expect(rgba(getComputedStyle(part(el, 'glyph')).stroke)).toEqual(argb('#87FFFFFF'));
    });
  });

  it('draws its focus visual 7px wider and 3px taller than the control', async () => {
    const wrap = await fixture<HTMLDivElement>('<div><input><win-checkbox>Focus me</win-checkbox></div>');
    const el = wrap.querySelector<WinCheckbox>('win-checkbox')!;
    wrap.querySelector('input')!.focus();
    await userEvent.tab();
    await wait(0);
    const ring = shadow(el, '.focus-ring').getBoundingClientRect();
    const host = el.getBoundingClientRect();
    expect(host.left - ring.left).toBe(4);
    expect(ring.right - host.right).toBe(4);
    const s = getComputedStyle(shadow(el, '.focus-ring'));
    expect([s.outlineStyle, s.outlineWidth, s.outlineOffset]).toEqual(['solid', '2px', '1px']);
    expect(s.boxShadow).toContain('0px 0px 0px 1px');
  });
});
