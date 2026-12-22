import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinPasswordBox } from '../src/index.js';
import { argb, axNode, cleanup, fixture, isChromium, part, rgba, settle } from './helpers.js';

afterEach(cleanup);

const inner = (el: WinPasswordBox) => el.input!;
const reveal = (el: WinPasswordBox) => part(el, 'reveal-button');
const shown = (el: WinPasswordBox) => !reveal(el).hidden && getComputedStyle(reveal(el)).display !== 'none';

async function typeInto(el: WinPasswordBox, text: string): Promise<void> {
  el.focus();
  await userEvent.keyboard(text);
  await settle(el.parentElement!);
}

function press(button: HTMLElement, type: 'pointerdown' | 'pointerup'): void {
  button.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, button: 0, pointerId: 1, isPrimary: true }));
}

describe('win-password-box', () => {
  it('is the TextBox box: 32px, 10,5,6,6 padding, header 27px above the box, masked input', async () => {
    const el = await fixture<WinPasswordBox>('<win-password-box header="Password" style="width: 250px"></win-password-box>', 'light');
    const base = part(el, 'base');
    expect(base.getBoundingClientRect().height).toBe(32);
    expect(getComputedStyle(inner(el)).padding).toBe('5px 6px 5px 10px');
    expect(base.getBoundingClientRect().top - part(el, 'header').getBoundingClientRect().top).toBe(27);
    expect(inner(el).type).toBe('password');
    expect(inner(el).getAttribute('spellcheck')).toBe('false');
    expect(el.shadowRoot!.querySelector('[part="clear-button"]')!.hasAttribute('hidden')).toBe(true);
    if (isChromium) {
      const ax = await axNode(inner(el));
      expect(ax.name).toBe('Password');
    }
  });

  it('offers the reveal button after typing into an empty box, inset like the delete button', async () => {
    const el = await fixture<WinPasswordBox>('<win-password-box style="width: 250px"></win-password-box>', 'light');
    expect(shown(el)).toBe(false);
    await typeInto(el, 'hunter2');
    expect(el.value).toBe('hunter2');
    expect(shown(el)).toBe(true);
    const visual = reveal(el).querySelector<HTMLElement>('.inner-button-visual')!;
    const v = visual.getBoundingClientRect();
    const box = part(el, 'base').getBoundingClientRect();
    expect([v.width, v.height]).toEqual([24, 22]);
    expect(box.right - v.right).toBe(5);
    expect(visual.textContent).toBe('\uF78D');
    expect(getComputedStyle(visual).fontSize).toBe('12px');
    expect(rgba(getComputedStyle(visual).color)).toEqual(argb('#9E000000'));
    expect(reveal(el).getAttribute('aria-label')).toBe('Show password');
    expect(reveal(el).tabIndex).toBe(-1);
  });

  it('never offers it for a password set by code, or one already there when focus arrives', async () => {
    const el = await fixture<WinPasswordBox>('<win-password-box value="secret" style="width: 250px"></win-password-box>');
    el.focus();
    await settle(el.parentElement!);
    expect(shown(el)).toBe(false);
    await userEvent.keyboard('{End}X');
    await settle(el.parentElement!);
    expect(el.value).toBe('secretX');
    expect(shown(el)).toBe(false);

    const typed = await fixture<WinPasswordBox>('<win-password-box style="width: 250px"></win-password-box>');
    await typeInto(typed, 'abc');
    expect(shown(typed)).toBe(true);
    inner(typed).blur();
    typed.focus();
    await settle(typed.parentElement!);
    expect(shown(typed)).toBe(false);
    // Emptied and retyped: offered again.
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}d');
    await settle(typed.parentElement!);
    expect(typed.value).toBe('d');
    expect(shown(typed)).toBe(true);
    typed.value = 'from code';
    await settle(typed.parentElement!);
    expect(shown(typed)).toBe(false);
  });

  it('peek: shows the password only while the button is held, keeping focus and the caret', async () => {
    const el = await fixture<WinPasswordBox>('<win-password-box style="width: 250px"></win-password-box>');
    await typeInto(el, 'abcd');
    inner(el).setSelectionRange(2, 2);
    press(reveal(el), 'pointerdown');
    await settle(el.parentElement!);
    expect(inner(el).type).toBe('text');
    expect(el.passwordRevealed).toBe(true);
    expect(reveal(el).classList.contains('pressed')).toBe(true);
    expect(reveal(el).getAttribute('aria-pressed')).toBe('true');
    expect(el.shadowRoot!.activeElement).toBe(inner(el));
    expect(inner(el).selectionStart).toBe(2);
    press(reveal(el), 'pointerup');
    await settle(el.parentElement!);
    expect(inner(el).type).toBe('password');
    expect(el.passwordRevealed).toBe(false);
    expect(inner(el).selectionStart).toBe(2);
  });

  it('a click with no pointer behind it (assistive tech) toggles the reveal until the text changes', async () => {
    const el = await fixture<WinPasswordBox>('<win-password-box style="width: 250px"></win-password-box>');
    await typeInto(el, 'abc');
    reveal(el).click();
    await settle(el.parentElement!);
    expect(inner(el).type).toBe('text');
    await userEvent.keyboard('d');
    await settle(el.parentElement!);
    expect(el.value).toBe('abcd');
    expect(inner(el).type).toBe('password');
  });

  it('reveal-mode: visible shows plain text, hidden never offers the button', async () => {
    const visible = await fixture<WinPasswordBox>('<win-password-box reveal-mode="visible" value="Ada Lovelace"></win-password-box>');
    expect(inner(visible).type).toBe('text');
    expect(visible.passwordRevealed).toBe(true);
    const hidden = await fixture<WinPasswordBox>('<win-password-box reveal-mode="hidden" style="width: 250px"></win-password-box>');
    await typeInto(hidden, 'abc');
    expect(shown(hidden)).toBe(false);
    press(reveal(hidden), 'pointerdown');
    await settle(hidden.parentElement!);
    expect(inner(hidden).type).toBe('password');
  });

  it('needs more than 5em of width for the button', async () => {
    const narrow = await fixture<WinPasswordBox>('<win-password-box style="width: 70px"></win-password-box>');
    await typeInto(narrow, 'abc');
    expect(shown(narrow)).toBe(false);
    const wide = await fixture<WinPasswordBox>('<win-password-box style="width: 71px"></win-password-box>');
    await typeInto(wide, 'abc');
    expect(shown(wide)).toBe(true);
  });

  it('masks with WinUI dots: the mask font loads in the document and draws 8.591px per character', async () => {
    const el = await fixture<WinPasswordBox>('<win-password-box value="abc" style="width: 250px"></win-password-box>');
    expect(getComputedStyle(inner(el)).fontFamily).toMatch(/^"?win-password-mask"?,/);
    const loaded = await document.fonts.load('14px win-password-mask', '\u2022\u25CF');
    expect(loaded.length).toBe(1);
    const probe = document.createElement('span');
    probe.style.cssText = 'font: 14px win-password-mask, monospace; position: absolute; white-space: pre';
    probe.textContent = '\u2022\u25CF\u2022\u25CF';
    document.body.append(probe);
    // Advance 1257/2048 em: 8.5928 at 14px.
    expect(probe.getBoundingClientRect().width).toBeCloseTo(4 * 8.5928, 1);
    probe.remove();
    el.revealMode = 'visible';
    await settle(el);
    expect(getComputedStyle(inner(el)).fontFamily).not.toContain('win-password-mask');
  });

  it('participates in forms and fires input and change', async () => {
    const form = await fixture<HTMLFormElement>('<form><win-password-box name="pw" value="old" required></win-password-box></form>');
    const el = form.querySelector('win-password-box')!;
    expect([...new FormData(form)]).toEqual([['pw', 'old']]);
    const onInput = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    el.focus();
    inner(el).select();
    await userEvent.keyboard('{Backspace}');
    await settle(form);
    expect(form.checkValidity()).toBe(false);
    await userEvent.keyboard('new');
    inner(el).blur();
    expect(onInput).toHaveBeenCalledTimes(4);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect([...new FormData(form)]).toEqual([['pw', 'new']]);
    form.reset();
    await settle(form);
    expect(el.value).toBe('old');
    expect(inner(el).value).toBe('old');
  });

  it('is disabled with the attribute or a disabled fieldset', async () => {
    const el = await fixture<WinPasswordBox>('<win-password-box disabled value="x"></win-password-box>', 'dark');
    expect(inner(el).disabled).toBe(true);
    expect(rgba(getComputedStyle(part(el, 'base')).backgroundColor)).toEqual(argb('#0BFFFFFF'));
    const fs = await fixture<HTMLFieldSetElement>('<fieldset disabled><win-password-box></win-password-box></fieldset>');
    expect(inner(fs.querySelector('win-password-box')!).disabled).toBe(true);
  });
});
