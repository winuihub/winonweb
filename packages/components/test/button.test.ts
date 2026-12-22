import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinButton } from '../src/index.js';
import { argb, axNode, cleanup, fixture, internals, isChromium, part, rgba, settle, tokenValue, transitioned, wait } from './helpers.js';

afterEach(cleanup);

describe('win-button', () => {
  it('an explicit height is the height of the surface, with the label in its middle', async () => {
    const el = await fixture('<win-button style="height: 60px">Tall</win-button>');
    const [base, label] = [part(el, 'base'), part(el, 'label')].map((e) => e.getBoundingClientRect());
    expect(base.height).toBe(60);
    expect(Math.abs(label.top + label.height / 2 - (base.top + 30))).toBeLessThanOrEqual(1);
  });

  it('renders its label, parts and the button role', async () => {
    const el = await fixture<WinButton>('<win-button>Save</win-button>');
    expect(el.shadowRoot!.querySelector('slot:not([name])')).toBeTruthy();
    expect(part(el, 'base')).toBeTruthy();
    expect(part(el, 'label')).toBeTruthy();
    expect(part(el, 'icon').hidden).toBe(true);
    expect(internals(el).role).toBe('button');
    expect(el.getAttribute('role')).toBeNull();
    expect(el.tabIndex).toBe(0);
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('button');
      expect(ax.name).toBe('Save');
    }
  });

  it('shows the icon part only when the icon slot is used', async () => {
    const el = await fixture<WinButton>('<win-button><span slot="icon">*</span>Mail</win-button>');
    expect(part(el, 'icon').hidden).toBe(false);
    expect(getComputedStyle(part(el, 'base')).columnGap).toBe('8px');
  });

  it('matches WinUI metrics: 32px tall, 5/11/6/11 padding, CornerRadius 4', async () => {
    const el = await fixture<WinButton>('<win-button>Button</win-button>');
    const base = getComputedStyle(part(el, 'base'));
    expect(el.getBoundingClientRect().height).toBe(32);
    expect(base.padding).toBe('5px 11px');
    // CornerRadius 4 on the centre of the border: 4.5 outside.
    expect(base.borderTopLeftRadius).toBe('4.5px');
    expect(base.borderTopWidth).toBe('1px');
  });

  it('activates on Space and Enter key release, like ButtonBase', async () => {
    const el = await fixture<WinButton>('<win-button>Go</win-button>');
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    el.focus();
    expect(document.activeElement).toBe(el);

    await userEvent.keyboard('[Space>]');
    expect(onClick).not.toHaveBeenCalled();
    expect(internals(el).states.has('pressed')).toBe(true);
    await userEvent.keyboard('[/Space]');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(internals(el).states.has('pressed')).toBe(false);

    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('is skipped by Tab and inert when disabled', async () => {
    const el = await fixture<HTMLDivElement>(
      '<div><win-button id="a">A</win-button><win-button id="b" disabled>B</win-button><win-button id="c">C</win-button></div>',
    );
    const [a, b, c] = el.querySelectorAll<WinButton>('win-button');
    const onClick = vi.fn();
    b.addEventListener('click', onClick);
    a.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(c);
    expect(b.matches(':disabled')).toBe(true);
    expect(internals(b).ariaDisabled).toBe('true');
    b.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('is disabled by a disabled fieldset', async () => {
    const fs = await fixture<HTMLFieldSetElement>('<fieldset disabled><win-button>In set</win-button></fieldset>');
    const el = fs.querySelector('win-button')!;
    expect(el.matches(':disabled')).toBe(true);
    expect(el.hasAttribute('tabindex')).toBe(false);
    fs.disabled = false;
    await settle(fs);
    expect(el.matches(':disabled')).toBe(false);
    expect(el.tabIndex).toBe(0);
  });

  it('submits its form with name=value, and resets it', async () => {
    const form = await fixture<HTMLFormElement>(`
      <form>
        <win-checkbox name="opt" checked>Option</win-checkbox>
        <win-button type="submit" name="action" value="save">Save</win-button>
        <win-button type="reset">Reset</win-button>
        <win-button>Plain</win-button>
      </form>`);
    const [submit, reset, plain] = form.querySelectorAll<WinButton>('win-button');
    const submitted: string[][] = [];
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitted.push([...new FormData(form)].map(([k, v]) => `${k}=${v}`));
    });

    // Submit and reset are default actions: they run once the click has propagated.
    submit.click();
    await vi.waitFor(() => expect(submitted).toEqual([['opt=on', 'action=save']]));
    // The button only contributes its value while it is the one submitting.
    expect([...new FormData(form)].map(([k]) => k)).toEqual(['opt']);

    plain.click();
    await wait(50);
    expect(submitted).toHaveLength(1);

    const box = form.querySelector('win-checkbox')!;
    box.checked = false;
    reset.click();
    await vi.waitFor(() => expect(box.checked).toBe(true));
  });

  it('does not submit when a click listener cancels, as for <button>', async () => {
    const form = await fixture<HTMLFormElement>('<form><win-button type="submit">Save</win-button></form>');
    const submit = form.querySelector('win-button')!;
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    form.addEventListener('submit', onSubmit);
    // A listener added after the control's own (as frameworks do) and one on an ancestor.
    submit.addEventListener('click', (e) => e.preventDefault(), { once: true });
    submit.click();
    form.addEventListener('click', (e) => e.preventDefault(), { once: true });
    submit.click();
    await wait(50);
    expect(onSubmit).not.toHaveBeenCalled();
    submit.click();
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  describe('colors come from the tokens and follow the theme', () => {
    it('standard: ControlFillColorDefault fill, TextFillColorPrimary text, elevation border', async () => {
      const light = await fixture<WinButton>('<win-button>Light</win-button>', 'light');
      const dark = await fixture<WinButton>('<win-button>Dark</win-button>', 'dark');
      const l = getComputedStyle(part(light, 'base'));
      const d = getComputedStyle(part(dark, 'base'));

      expect(rgba(l.backgroundColor)).toEqual(argb('#B3FFFFFF'));
      expect(rgba(d.backgroundColor)).toEqual(argb('#0FFFFFFF'));
      expect(rgba(l.color)).toEqual(argb('#E4000000'));
      expect(rgba(d.color)).toEqual(argb('#FFFFFFFF'));
      expect(rgba(l.backgroundColor)).toEqual(rgba(tokenValue(light, '--win-control-fill-color-default')));
      expect(l.backgroundClip).toBe('padding-box');

      // Light: darker bottom edge (ControlStrokeColorSecondary). Dark: lighter top edge.
      expect(rgba(l.borderTopColor)).toEqual(argb('#0F000000'));
      expect(rgba(l.borderBottomColor)).toEqual(argb('#29000000'));
      expect(rgba(d.borderTopColor)).toEqual(argb('#18FFFFFF'));
      expect(rgba(d.borderBottomColor)).toEqual(argb('#12FFFFFF'));
      expect(rgba(d.borderLeftColor)).toEqual(argb('#12FFFFFF'));
    });

    it('switches when data-win-theme changes', async () => {
      const el = await fixture<WinButton>('<win-button>Flip</win-button>', 'light');
      const before = getComputedStyle(part(el, 'base')).backgroundColor;
      el.parentElement!.dataset.winTheme = 'dark';
      await transitioned(); // BrushTransition: the background animates over 83ms
      const after = getComputedStyle(part(el, 'base')).backgroundColor;
      expect(rgba(before)).not.toEqual(rgba(after));
      expect(rgba(after)).toEqual(argb('#0FFFFFFF'));
    });

    it('accent: AccentFillColorDefault under an OuterBorderEdge border, darker bottom edge', async () => {
      const light = await fixture<WinButton>('<win-button appearance="accent">A</win-button>', 'light');
      const dark = await fixture<WinButton>('<win-button appearance="accent">A</win-button>', 'dark');
      const l = getComputedStyle(part(light, 'base'));
      const d = getComputedStyle(part(dark, 'base'));
      expect(rgba(l.backgroundColor)).toEqual(argb('#FF0067C0'));
      expect(rgba(d.backgroundColor)).toEqual(argb('#FF4CC2FF'));
      expect(rgba(l.color)).toEqual(argb('#FFFFFFFF'));
      expect(rgba(d.color)).toEqual(argb('#FF000000'));
      expect(l.backgroundClip).toBe('border-box');
      expect(rgba(l.borderTopColor)).toEqual(argb('#14FFFFFF'));
      expect(rgba(l.borderBottomColor)).toEqual(argb('#66000000'));
      expect(rgba(d.borderBottomColor)).toEqual(argb('#23000000'));
    });

    it('pressed: tertiary fill, TextFillColorSecondary text, flat ControlStrokeColorDefault border', async () => {
      const el = await fixture<WinButton>('<win-button>Press</win-button>', 'light');
      el.focus();
      await userEvent.keyboard('[Space>]');
      await transitioned();
      const s = getComputedStyle(part(el, 'base'));
      expect(rgba(s.backgroundColor)).toEqual(argb('#4DF9F9F9'));
      expect(rgba(s.color)).toEqual(argb('#9E000000'));
      expect(rgba(s.borderBottomColor)).toEqual(argb('#0F000000'));
      await userEvent.keyboard('[/Space]');
    });

    it('accent pressed: TextOnAccentFillColorSecondary text, transparent border', async () => {
      const el = await fixture<WinButton>('<win-button appearance="accent">Press</win-button>', 'light');
      el.focus();
      await userEvent.keyboard('[Space>]');
      await transitioned();
      const s = getComputedStyle(part(el, 'base'));
      expect(rgba(s.color)).toEqual(argb('#B3FFFFFF'));
      expect(rgba(s.backgroundColor)).toEqual(rgba('rgb(0 103 192 / 0.8)'));
      expect(rgba(s.borderBottomColor)[3]).toBe(0);
      await userEvent.keyboard('[/Space]');
    });

    it('hover: ControlFillColorSecondary', async () => {
      const el = await fixture<WinButton>('<win-button>Hover</win-button>', 'light');
      await userEvent.hover(el);
      const s = getComputedStyle(part(el, 'base'));
      expect(s.transitionDuration).toContain('0.083s');
      await transitioned();
      expect(rgba(getComputedStyle(part(el, 'base')).backgroundColor)).toEqual(argb('#80F9F9F9'));
      await userEvent.unhover(el);
    });

    it('disabled: ControlFillColorDisabled and TextFillColorDisabled', async () => {
      const el = await fixture<WinButton>('<win-button disabled>Off</win-button>', 'dark');
      const s = getComputedStyle(part(el, 'base'));
      expect(rgba(s.backgroundColor)).toEqual(argb('#0BFFFFFF'));
      expect(rgba(s.color)).toEqual(argb('#5DFFFFFF'));
    });

    it('subtle: transparent at rest, SubtleFillColorSecondary on hover', async () => {
      const el = await fixture<WinButton>('<win-button appearance="subtle">Subtle</win-button>', 'light');
      expect(rgba(getComputedStyle(part(el, 'base')).backgroundColor)[3]).toBe(0);
      await userEvent.hover(el);
      await transitioned();
      const s = getComputedStyle(part(el, 'base'));
      expect(rgba(s.backgroundColor)).toEqual(argb('#09000000'));
      expect(rgba(s.borderTopColor)).toEqual(argb('#09000000'));
      await userEvent.unhover(el);
    });
  });

  it('remembers its custom states through a garbage collection (WebKit forgets an unreferenced set)', async () => {
    const root = await fixture(`<div>${'<win-button>B</win-button>'.repeat(50)}</div>`);
    const buttons = [...root.querySelectorAll('win-button')];
    for (const b of buttons) (b as unknown as { setState(n: string, on: boolean): void }).setState('probe', true);
    for (let round = 0; round < 40; round++) {
      Array.from({ length: 2000 }, (_, k) => new Array(1000).fill(k));
      await wait(5);
    }
    const remembered = buttons.filter((b) => (internals(b).states as unknown as Set<string>).has('probe'));
    expect(remembered).toHaveLength(50);
  }, 20_000);

  it('shows the WinUI focus visual on keyboard focus only', async () => {
    const el = await fixture<HTMLDivElement>('<div><input id="before"><win-button>Focus</win-button></div>', 'light');
    const btn = el.querySelector('win-button')!;
    el.querySelector('input')!.focus();
    await userEvent.tab();
    expect(btn.matches(':focus-visible')).toBe(true);
    const ring = btn.shadowRoot!.querySelector('.focus-ring')!;
    // Outer stroke: a 2px FocusStrokeColorOuter outline 1px out. Inner stroke: a 1px
    // FocusStrokeColorInner shadow under it, not overlapping it.
    const s = getComputedStyle(ring);
    expect(s.boxShadow).toContain('0px 0px 0px 1px');
    expect(s.boxShadow).not.toContain('3px');
    expect([s.outlineStyle, s.outlineWidth, s.outlineOffset]).toEqual(['solid', '2px', '1px']);
    expect(rgba(s.outlineColor)).toEqual(rgba(tokenValue(btn, '--win-focus-stroke-color-outer', 'color')));
    expect(getComputedStyle(btn).outlineStyle).toBe('none');
  });
});
