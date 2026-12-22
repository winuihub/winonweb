import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinTextBox } from '../src/index.js';
import { argb, axNode, cleanup, fixture, isChromium, part, rgba, settle, tokenValue, wait } from './helpers.js';

afterEach(cleanup);

const inner = (el: WinTextBox) => el.input!;

describe('win-text-box', () => {
  it('matches WinUI metrics: 32px box, 10,5,6,6 padding (5px bottom on a 20px line), CornerRadius 4, min width 64', async () => {
    const el = await fixture<WinTextBox>('<win-text-box style="width: 200px"></win-text-box>');
    const base = part(el, 'base');
    const s = getComputedStyle(base);
    expect(base.getBoundingClientRect().height).toBe(32);
    expect(getComputedStyle(inner(el)).padding).toBe('5px 6px 5px 10px');
    // CornerRadius 4 on the centre of the border: 4.5 outside.
    expect(s.borderTopLeftRadius).toBe('4.5px');
    expect(s.borderTopWidth).toBe('1px');
    expect(s.backgroundClip).toBe('padding-box');
    const narrow = await fixture<WinTextBox>('<win-text-box style="width: 10px"></win-text-box>');
    expect(narrow.getBoundingClientRect().width).toBe(64);
  });

  it('puts the box 27px below the header top (19 + 8 in WinUI) and names the input with it', async () => {
    const el = await fixture<WinTextBox>('<win-text-box header="Enter your name:"></win-text-box>', 'light');
    const header = part(el, 'header');
    expect(header.localName).toBe('label');
    expect(part(el, 'base').getBoundingClientRect().top - header.getBoundingClientRect().top).toBe(27);
    expect(rgba(getComputedStyle(header).color)).toEqual(argb('#FF000000'));
    if (isChromium) {
      const ax = await axNode(inner(el));
      expect(ax.role).toBe('textbox');
      expect(ax.name).toBe('Enter your name:');
    }
    const plain = await fixture<WinTextBox>('<win-text-box></win-text-box>');
    expect(part(plain, 'header').hidden).toBe(true);
  });

  it('is described by its tooltip, and by its description first', async () => {
    const root = await fixture<HTMLDivElement>(
      '<div><win-text-box id="tb" description="As on your card"></win-text-box><win-tooltip for="tb">Four digits</win-tooltip></div>',
    );
    const box = root.querySelector('win-text-box') as WinTextBox;
    await settle(root);
    const ids = inner(box).getAttribute('aria-describedby')!.split(' ');
    expect(ids).toEqual(['description', 'host-description']);
    expect(box.shadowRoot!.getElementById(ids[1])!.textContent).toBe('Four digits');
  });

  it('takes its name from label, aria-label or a <label for>', async () => {
    const a = await fixture<WinTextBox>('<win-text-box label="Search"></win-text-box>');
    expect(inner(a).getAttribute('aria-label')).toBe('Search');
    const root = await fixture<HTMLDivElement>('<div><label for="tb">City</label><win-text-box id="tb"></win-text-box></div>');
    const b = root.querySelector('win-text-box')!;
    b.requestUpdate();
    await settle(root);
    expect(inner(b).getAttribute('aria-label')).toBe('City');
  });

  it('delegates focus to the input and adds no tab stop of its own', async () => {
    const root = await fixture<HTMLDivElement>('<div><win-button>Before</win-button><win-text-box></win-text-box><win-button>After</win-button></div>');
    const [before, after] = root.querySelectorAll('win-button');
    const el = root.querySelector('win-text-box')!;
    expect(el.hasAttribute('tabindex')).toBe(false);
    el.focus();
    expect(el.shadowRoot!.activeElement).toBe(inner(el));
    before.focus();
    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(inner(el));
    await userEvent.tab();
    expect(document.activeElement).toBe(after);
  });

  it('tracks typing, fires input from the host and change on commit', async () => {
    const el = await fixture<WinTextBox>('<win-text-box></win-text-box>');
    const onInput = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    el.focus();
    await userEvent.keyboard('Ada');
    expect(el.value).toBe('Ada');
    expect(onInput).toHaveBeenCalledTimes(3);
    inner(el).blur();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('participates in forms: value, required, reset to the value attribute', async () => {
    const form = await fixture<HTMLFormElement>('<form><win-text-box name="who" value="Ada" required></win-text-box></form>');
    const el = form.querySelector('win-text-box')!;
    expect([...new FormData(form)]).toEqual([['who', 'Ada']]);
    el.value = '';
    await settle(form);
    expect(form.checkValidity()).toBe(false);
    expect(el.validity.valueMissing).toBe(true);
    form.reset();
    await settle(form);
    expect(el.value).toBe('Ada');
    expect(inner(el).value).toBe('Ada');
    expect(form.checkValidity()).toBe(true);
  });

  it('is disabled with the attribute or a disabled fieldset', async () => {
    const el = await fixture<WinTextBox>('<win-text-box disabled value="x"></win-text-box>', 'dark');
    expect(inner(el).disabled).toBe(true);
    const s = getComputedStyle(part(el, 'base'));
    expect(rgba(s.backgroundColor)).toEqual(argb('#0BFFFFFF'));
    expect(rgba(s.color)).toEqual(argb('#5DFFFFFF'));
    expect(rgba(s.borderBottomColor)).toEqual(argb('#12FFFFFF'));
    const fs = await fixture<HTMLFieldSetElement>('<fieldset disabled><win-text-box></win-text-box></fieldset>');
    expect(inner(fs.querySelector('win-text-box')!).disabled).toBe(true);
  });

  describe('colors', () => {
    it('rest: ControlFillColorDefault, faint border with a ControlStrongStrokeColorDefault bottom', async () => {
      const light = await fixture<WinTextBox>('<win-text-box></win-text-box>', 'light');
      const dark = await fixture<WinTextBox>('<win-text-box></win-text-box>', 'dark');
      const l = getComputedStyle(part(light, 'base'));
      const d = getComputedStyle(part(dark, 'base'));
      expect(rgba(l.backgroundColor)).toEqual(argb('#B3FFFFFF'));
      expect(rgba(l.borderTopColor)).toEqual(argb('#0F000000'));
      expect(rgba(l.borderBottomColor)).toEqual(argb('#72000000'));
      expect(rgba(d.borderBottomColor)).toEqual(argb('#8BFFFFFF'));
      expect(rgba(l.color)).toEqual(argb('#E4000000'));
    });

    it('focused: input-active fill and a 2px accent bottom edge, box still 32px', async () => {
      const el = await fixture<WinTextBox>('<win-text-box placeholder="Name"></win-text-box>', 'light');
      el.focus();
      await wait(50);
      const base = part(el, 'base');
      const s = getComputedStyle(base);
      expect(rgba(s.backgroundColor)).toEqual(argb('#FFFFFFFF'));
      // A flat strip under a transparent border, so that it does not run up the corners.
      expect(rgba(s.borderBottomColor)[3]).toBe(0);
      expect(s.backgroundImage).toContain('rgb(0, 103, 192)');
      expect(s.backgroundSize.split(',')[0]).toBe('100% 2px');
      expect(s.backgroundClip.split(',')[0]).toBe('border-box');
      expect(s.borderBottomLeftRadius).toBe('4.5px');
      expect(base.getBoundingClientRect().height).toBe(32);
      expect(rgba(getComputedStyle(part(el, 'placeholder')).color)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-secondary', 'color')));
    });
  });

  describe('clear button', () => {
    it('shows only while focused and not empty, and its fill sits 4px inside the right border', async () => {
      const el = await fixture<WinTextBox>('<win-text-box value="Hello" style="width: 200px"></win-text-box>');
      const clear = part(el, 'clear-button');
      expect(getComputedStyle(clear).display).toBe('none');
      el.focus();
      await settle(el.parentElement!);
      expect(getComputedStyle(clear).display).not.toBe('none');
      const visual = clear.querySelector<HTMLElement>('.clear-visual')!.getBoundingClientRect();
      const box = part(el, 'base').getBoundingClientRect();
      expect([visual.width, visual.height]).toEqual([24, 22]);
      expect(box.right - visual.right).toBe(5);
      expect(visual.top - box.top).toBe(5);
    });

    it('clears the text, keeps focus, and fires input and change', async () => {
      const el = await fixture<WinTextBox>('<win-text-box value="Hello"></win-text-box>');
      const onInput = vi.fn();
      const onChange = vi.fn();
      el.addEventListener('input', onInput);
      el.addEventListener('change', onChange);
      el.focus();
      await settle(el.parentElement!);
      await userEvent.click(part(el, 'clear-button'));
      await settle(el.parentElement!);
      expect(el.value).toBe('');
      expect(inner(el).value).toBe('');
      expect(el.shadowRoot!.activeElement).toBe(inner(el));
      expect(onInput).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(part(el, 'clear-button').hidden).toBe(true);
    });

    it('is never shown for passwords or read-only boxes', async () => {
      const pw = await fixture<WinTextBox>('<win-text-box type="password" value="secret"></win-text-box>');
      const ro = await fixture<WinTextBox>('<win-text-box readonly value="fixed"></win-text-box>');
      pw.focus();
      expect(part(pw, 'clear-button').hidden).toBe(true);
      ro.focus();
      expect(part(ro, 'clear-button').hidden).toBe(true);
    });
  });
});
