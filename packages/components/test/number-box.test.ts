import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinNumberBox } from '../src/index.js';
import { argb, axNode, cleanup, fixture, isChromium, outerRect, part, rgba, settle, tokenValue } from './helpers.js';

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const inner = (el: WinNumberBox) => el.input!;
const rect = (e: Element) => e.getBoundingClientRect();

async function enter(el: WinNumberBox, text: string): Promise<void> {
  el.focus();
  inner(el).select();
  await userEvent.keyboard(text.length ? text : '{Backspace}');
  await userEvent.keyboard('{Enter}');
  await settle(el.parentElement!);
}

function press(button: HTMLElement, type: 'pointerdown' | 'pointerup'): void {
  button.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, button: 0, pointerId: 1, isPrimary: true }));
}

describe('win-number-box', () => {
  it('is the TextBox box, 120px minimum with inline spin buttons (64 otherwise), header 27px above', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box header="Amount" spin-buttons="inline" style="width: 10px"></win-number-box>', 'light');
    expect(rect(el).width).toBe(120);
    for (const mode of ['hidden', 'compact']) {
      const other = await fixture<WinNumberBox>(`<win-number-box spin-buttons="${mode}" style="width: 10px"></win-number-box>`);
      expect(rect(other).width).toBe(64);
    }
    expect(rect(part(el, 'base')).height).toBe(32);
    expect(rect(part(el, 'base')).top - rect(part(el, 'header')).top).toBe(27);
    expect(getComputedStyle(inner(el)).padding).toBe('5px 6px 5px 10px');
    expect(inner(el).getAttribute('inputmode')).toBe('decimal');
  });

  describe('inline spin buttons', () => {
    it('are 32x24, 4px apart and 4px inside the box, with a 31x22 fill inside the 0,1,1,1 border', async () => {
      const el = await fixture<WinNumberBox>('<win-number-box spin-buttons="inline" value="10" style="width: 240px"></win-number-box>', 'light');
      const box = rect(part(el, 'base'));
      const up = part(el, 'spin-up');
      const down = part(el, 'spin-down');
      const u = rect(up);
      const d = rect(down);
      expect([u.width, u.height, d.width, d.height]).toEqual([32, 24, 32, 24]);
      expect(u.top - box.top).toBe(4);
      expect(box.bottom - u.bottom).toBe(4);
      expect(d.left - u.right).toBe(4);
      expect(box.right - d.right).toBe(4);
      expect(box.right - u.left).toBe(72);
      const s = getComputedStyle(up);
      expect([s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth]).toEqual(['1px', '1px', '1px', '0px']);
      expect(s.backgroundClip).toBe('padding-box');
      expect(s.fontSize).toBe('14px');
      expect(up.textContent!.trim()).toBe('\uE70E');
      expect(down.textContent!.trim()).toBe('\uE70D');
      expect(rgba(s.color)).toEqual(argb('#9E000000'));
      expect(rgba(s.backgroundColor)[3]).toBe(0);
      expect(up.getAttribute('aria-label')).toBe('Increase');
      expect(up.tabIndex).toBe(-1);
    });

    it('disable at a bound and with no value: ControlFillColorDisabled, TextFillColorDisabled glyph', async () => {
      const el = await fixture<WinNumberBox>('<win-number-box spin-buttons="inline" min="0" max="10" value="10"></win-number-box>', 'light');
      const up = part(el, 'spin-up') as HTMLButtonElement;
      const down = part(el, 'spin-down') as HTMLButtonElement;
      expect([up.disabled, down.disabled]).toEqual([true, false]);
      expect(rgba(getComputedStyle(up).backgroundColor)).toEqual(rgba(tokenValue(el, '--win-control-fill-color-disabled')));
      expect(rgba(getComputedStyle(up).color)).toEqual(argb('#5C000000'));
      el.value = NaN;
      await settle(el.parentElement!);
      expect([up.disabled, down.disabled]).toEqual([true, true]);
      el.wrap = true;
      el.value = 10;
      await settle(el.parentElement!);
      expect([up.disabled, down.disabled]).toEqual([false, false]);
    });

    it('step on press and repeat every 250ms after a 250ms delay (RepeatButton defaults)', async () => {
      const el = await fixture<WinNumberBox>('<win-number-box spin-buttons="inline" value="0"></win-number-box>');
      const onChange = vi.fn();
      el.addEventListener('change', onChange);
      el.focus();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      press(part(el, 'spin-up'), 'pointerdown');
      expect(el.value).toBe(1);
      vi.advanceTimersByTime(249);
      expect(el.value).toBe(1);
      vi.advanceTimersByTime(1);
      expect(el.value).toBe(2);
      vi.advanceTimersByTime(250);
      expect(el.value).toBe(3);
      press(part(el, 'spin-up'), 'pointerup');
      vi.advanceTimersByTime(1000);
      expect(el.value).toBe(3);
      expect(onChange).toHaveBeenCalledTimes(3);
      vi.useRealTimers();
      await settle(el.parentElement!);
      expect(inner(el).value).toBe('3');
      expect(el.shadowRoot!.activeElement).toBe(inner(el));
    });
  });

  it('commits typed text on Enter and blur, reverts on Escape, and clamps to min/max', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box value="10" min="0" max="100"></win-number-box>');
    expect(inner(el).value).toBe('10');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.focus();
    inner(el).select();
    await userEvent.keyboard('42');
    expect(el.value).toBe(10);
    await userEvent.keyboard('{Enter}');
    expect(el.value).toBe(42);
    expect(onChange).toHaveBeenCalledTimes(1);

    inner(el).select();
    await userEvent.keyboard('7{Escape}');
    await settle(el.parentElement!);
    expect(inner(el).value).toBe('42');
    expect(el.value).toBe(42);

    await enter(el, '500');
    expect(el.value).toBe(100);
    expect(inner(el).value).toBe('100');

    inner(el).select();
    await userEvent.keyboard('abc');
    inner(el).blur();
    await settle(el.parentElement!);
    expect(el.value).toBe(100);
    expect(inner(el).value).toBe('100');

    await enter(el, '');
    expect(Number.isNaN(el.value)).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('keeps invalid text with validation="none" and does not clamp', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box validation="none" max="10" value="5"></win-number-box>');
    await enter(el, '50');
    expect(el.value).toBe(50);
    await enter(el, 'abc');
    expect(el.value).toBe(50);
    expect(inner(el).value).toBe('abc');
  });

  it('steps with arrows, Page Up/Down and the wheel, wrapping when asked', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box value="5" min="0" max="20"></win-number-box>');
    el.focus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(el.value).toBe(7);
    await userEvent.keyboard('{PageUp}');
    expect(el.value).toBe(17);
    await userEvent.keyboard('{PageUp}');
    expect(el.value).toBe(20);
    await userEvent.keyboard('{PageDown}{ArrowDown}');
    expect(el.value).toBe(9);
    inner(el).dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, composed: true, cancelable: true }));
    expect(el.value).toBe(10);
    el.wrap = true;
    el.value = 20;
    await settle(el.parentElement!);
    await userEvent.keyboard('{ArrowUp}');
    expect(el.value).toBe(0);
    await userEvent.keyboard('{ArrowDown}');
    expect(el.value).toBe(20);
    await settle(el.parentElement!);
    expect(inner(el).selectionStart).toBe(2);
  });

  it('ignores the wheel unless focused', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box value="5"></win-number-box>');
    const e = new WheelEvent('wheel', { deltaY: -100, bubbles: true, composed: true, cancelable: true });
    el.dispatchEvent(e);
    expect(el.value).toBe(5);
    expect(e.defaultPrevented).toBe(false);
  });

  it('evaluates expressions as WinUI: left-associative ^, parentheses, division by zero empties', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box accepts-expression></win-number-box>');
    await enter(el, '1 + 2^2');
    expect(el.value).toBe(5);
    expect(inner(el).value).toBe('5');
    await enter(el, '(1+2)*-3');
    expect(el.value).toBe(-9);
    await enter(el, '2^3^2');
    expect(el.value).toBe(64);
    await enter(el, '10 - 4 - 3');
    expect(el.value).toBe(3);
    await enter(el, '1 +');
    expect(el.value).toBe(3);
    expect(inner(el).value).toBe('3');
    await enter(el, '(1 + 2');
    expect(el.value).toBe(3);
    await enter(el, '1/0');
    expect(Number.isNaN(el.value)).toBe(true);
    expect(inner(el).value).toBe('');
  });

  it('formats with 10 significant digits and no grouping, or with a custom formatter', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box value="0.1" step="0.2"></win-number-box>');
    el.stepUp();
    await settle(el.parentElement!);
    expect(el.value).toBeCloseTo(0.3, 12);
    expect(inner(el).value).toBe('0.3');
    el.value = 1234567.5;
    await settle(el.parentElement!);
    expect(inner(el).value).toBe('1234567.5');
    el.formatter = { format: (v) => v.toFixed(2), parse: (t) => (/^-?\d+(\.\d+)?$/.test(t.trim()) ? Number(t) : null) };
    el.value = 1.5;
    await settle(el.parentElement!);
    expect(inner(el).value).toBe('1.50');
  });

  it('shows the delete button while focused and not empty, 40 wide, before the spin buttons', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box spin-buttons="inline" value="61" style="width: 240px"></win-number-box>');
    el.focus();
    await settle(el.parentElement!);
    const visual = part(el, 'clear-button').querySelector('.clear-visual')!;
    const v = rect(visual);
    const box = rect(part(el, 'base'));
    expect([v.width, v.height]).toEqual([34, 22]);
    expect(box.right - v.right).toBe(72 + 5);
    const plain = await fixture<WinNumberBox>('<win-number-box value="61" style="width: 240px"></win-number-box>');
    plain.focus();
    await settle(plain.parentElement!);
    const pv = rect(part(plain, 'clear-button').querySelector('.clear-visual')!);
    expect([pv.width, pv.height]).toEqual([34, 22]);
    expect(rect(part(plain, 'base')).right - pv.right).toBe(5);
  });

  describe('compact', () => {
    it('shows the indicator, and on focus a popup -21/-27 from the box corner with 36x36 buttons', async () => {
      const el = await fixture<WinNumberBox>('<win-number-box spin-buttons="compact" value="10" style="width: 200px; margin: 60px"></win-number-box>');
      const indicator = part(el, 'popup-indicator');
      expect(indicator.textContent).toBe('\uEC8F');
      const box = rect(part(el, 'base'));
      expect(box.right - rect(indicator).right).toBe(8);
      const popup = part(el, 'popup');
      expect(getComputedStyle(popup).display).toBe('none');
      el.focus();
      await settle(el.parentElement!);
      expect(getComputedStyle(popup).display).toBe('flex');
      const p = outerRect(popup);
      expect(p.left - box.right).toBe(-21);
      expect(p.top - box.top).toBe(-27);
      const buttons = popup.querySelectorAll('button');
      expect([...buttons].map((b) => [rect(b).width, rect(b).height])).toEqual([[36, 36], [36, 36]]);
      expect([p.width, p.height]).toEqual([50, 90]);
      await userEvent.click(buttons[0]);
      expect(el.value).toBe(11);
      expect(el.shadowRoot!.activeElement).toBe(inner(el));
      inner(el).blur();
      await settle(el.parentElement!);
      expect(getComputedStyle(popup).display).toBe('none');
    });
  });

  it('is a spinbutton with value, min and max', async () => {
    const el = await fixture<WinNumberBox>('<win-number-box header="Quantity" value="3" min="1" max="9"></win-number-box>');
    const input = inner(el);
    expect(input.getAttribute('role')).toBe('spinbutton');
    expect(input.getAttribute('aria-valuenow')).toBe('3');
    expect(input.getAttribute('aria-valuemin')).toBe('1');
    expect(input.getAttribute('aria-valuemax')).toBe('9');
    const open = await fixture<WinNumberBox>('<win-number-box></win-number-box>');
    expect(inner(open).hasAttribute('aria-valuemin')).toBe(false);
    expect(inner(open).hasAttribute('aria-valuenow')).toBe(false);
    if (isChromium) {
      const ax = await axNode(input);
      expect(ax.role).toBe('spinbutton');
      expect(ax.name).toBe('Quantity');
    }
  });

  it('participates in forms: the number as submitted, reset to the value attribute', async () => {
    const form = await fixture<HTMLFormElement>('<form><win-number-box name="n" value="2.5"></win-number-box></form>');
    const el = form.querySelector('win-number-box')!;
    expect([...new FormData(form)]).toEqual([['n', '2.5']]);
    el.value = NaN;
    await settle(form);
    expect([...new FormData(form)]).toEqual([['n', '']]);
    form.reset();
    await settle(form);
    expect(el.value).toBe(2.5);
    expect(inner(el).value).toBe('2.5');
  });
});
