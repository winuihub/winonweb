import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinComboBox, WinComboBoxItem } from '../src/index.js';
import { argb, axNode, cleanup, fixture, internals, isChromium, outerRect, part, rgba, ringColor, settle, shadow, wait } from './helpers.js';

afterEach(cleanup);

const FONTS = `<win-combo-box-item>Arial</win-combo-box-item>
  <win-combo-box-item>Comic Sans MS</win-combo-box-item>
  <win-combo-box-item selected>Courier New</win-combo-box-item>
  <win-combo-box-item>Segoe UI</win-combo-box-item>
  <win-combo-box-item>Times New Roman</win-combo-box-item>`;

const rect = (el: Element) => el.getBoundingClientRect();
const items = (el: WinComboBox) => el.items;
const isOpen = (el: WinComboBox) => getComputedStyle(part(el, 'listbox')).display !== 'none';

/** Open with a click and wait for the drop-down. */
async function openByClick(el: WinComboBox): Promise<void> {
  await userEvent.click(part(el, 'base'));
  await settle(el.parentElement!);
  await vi.waitFor(() => expect(isOpen(el)).toBe(true));
}

describe('win-combo-box', () => {
  it('is a combobox named by its header, showing the selected item', async () => {
    const el = await fixture<WinComboBox>(`<win-combo-box header="Font">${FONTS}</win-combo-box>`);
    const base = part(el, 'base');
    expect(base.getAttribute('role')).toBe('combobox');
    expect(base.getAttribute('aria-expanded')).toBe('false');
    expect(el.value).toBe('Courier New');
    expect(el.selectedIndex).toBe(2);
    expect(shadow(el, '.content .value').textContent).toBe('Courier New');
    expect(internals(items(el)[2]).role).toBe('option');
    expect(internals(items(el)[2]).ariaSelected).toBe('true');
    if (isChromium) {
      const ax = await axNode(base);
      expect(ax.role).toBe('combobox');
      expect(ax.name).toBe('Font');
      expect(ax.value).toBe('Courier New');
    }
  });

  it('matches WinUI geometry: 32px box, text 12px in, 12px chevron 14px from the right, 8px under the header', async () => {
    const el = await fixture<WinComboBox>(`<win-combo-box header="Font" style="width: 200px">${FONTS}</win-combo-box>`);
    const base = rect(part(el, 'base'));
    expect([base.width, base.height]).toEqual([200, 32]);
    const text = rect(shadow(el, '.content .value'));
    expect(text.left - base.left).toBe(12);
    expect(text.top - base.top).toBe(5.5);
    const chevron = rect(part(el, 'chevron'));
    expect([chevron.width, chevron.height]).toEqual([12, 12]);
    expect(base.right - chevron.right).toBe(14);
    expect(chevron.top + 6).toBe(base.top + 16);
    // 20px line + 8px margin; the header's glyphs are drawn half a DIP higher, as WinUI's are.
    expect(base.top - rect(part(el, 'header')).top).toBe(28.5);
    expect(getComputedStyle(part(el, 'base')).borderTopLeftRadius).toBe('4.5px');
  });

  it('is as wide as its widest item, like <select>', async () => {
    const el = await fixture<WinComboBox>(`<div style="display: flex; gap: 8px">
      <win-combo-box>${FONTS}</win-combo-box>
      <win-combo-box><win-combo-box-item>Times New Roman</win-combo-box-item></win-combo-box>
    </div>`);
    const [a, b] = el.querySelectorAll('win-combo-box');
    expect(rect(part(a, 'base')).width).toBeCloseTo(rect(part(b, 'base')).width, 2);
  });

  it('keeps the padding before its text in right-to-left text', async () => {
    const root = await fixture(`<div dir="rtl"><win-combo-box>${FONTS}</win-combo-box></div>`);
    const s = getComputedStyle(shadow(root.querySelector('win-combo-box')!, '.content'));
    expect([s.paddingRight, s.paddingLeft]).toEqual(['11px', '0px']);
  });

  describe('colors', () => {
    it('rest: Button fill and elevation border, secondary placeholder and chevron', async () => {
      const el = await fixture<WinComboBox>(
        `<win-combo-box placeholder="Pick a font">${FONTS.replace(' selected', '')}</win-combo-box>`,
        'light',
      );
      const base = getComputedStyle(part(el, 'base'));
      expect(rgba(base.backgroundColor)).toEqual(argb('#B3FFFFFF'));
      expect(rgba(base.borderTopColor)).toEqual(argb('#0F000000'));
      expect(rgba(base.borderBottomColor)).toEqual(argb('#29000000'));
      expect(rgba(getComputedStyle(shadow(el, '.placeholder')).color)).toEqual(argb('#9E000000'));
      expect(rgba(getComputedStyle(part(el, 'chevron')).color)).toEqual(argb('#9E000000'));
      expect(part(el, 'chevron').textContent).toBe('\uE70D');
    });

    it('disabled: disabled fill, flat border, disabled text; not focusable, does not open', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box disabled header="Font">${FONTS}</win-combo-box>`, 'light');
      const base = getComputedStyle(part(el, 'base'));
      expect(rgba(base.backgroundColor)).toEqual(argb('#4DF9F9F9'));
      expect(rgba(base.borderBottomColor)).toEqual(argb('#0F000000'));
      expect(rgba(base.color)).toEqual(argb('#5C000000'));
      expect(rgba(getComputedStyle(part(el, 'header')).color)).toEqual(argb('#5C000000'));
      expect(part(el, 'base').hasAttribute('tabindex')).toBe(false);
      part(el, 'base').click();
      await settle(el.parentElement!);
      expect(el.open).toBe(false);
    });

    it('keyboard focus: a 2px FocusStrokeColorOuter ring 4px out, and the accent pill', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box>${FONTS}</win-combo-box>`, 'light');
      await userEvent.keyboard('{Tab}');
      expect(el.matches(':focus-within')).toBe(true);
      const ring = shadow(el, '.focus-ring');
      const base = rect(part(el, 'base'));
      const r = rect(ring);
      expect([base.left - r.left, r.bottom - base.bottom]).toEqual([4, 4]);
      const style = getComputedStyle(ring);
      expect(style.visibility).toBe('visible');
      expect(style.borderTopWidth).toBe('2px');
      expect(rgba(style.borderTopColor)).toEqual(argb('#E4000000'));
      const pill = shadow(el, '.pill');
      expect(getComputedStyle(pill).opacity).toBe('1');
      expect([rect(pill).width, rect(pill).height, rect(pill).left - base.left]).toEqual([3, 16, 1]);
    });
  });

  describe('selection and forms', () => {
    it('submits the selected value, resets to the selected attribute, and validates required', async () => {
      const form = await fixture<HTMLFormElement>(`<form>
        <win-combo-box name="font" required>
          <win-combo-box-item value="a">Arial</win-combo-box-item>
          <win-combo-box-item value="c" selected>Courier New</win-combo-box-item>
        </win-combo-box></form>`);
      const el = form.querySelector('win-combo-box')!;
      expect([...new FormData(form)]).toEqual([['font', 'c']]);
      el.value = 'a';
      expect(el.selectedIndex).toBe(0);
      expect([...new FormData(form)]).toEqual([['font', 'a']]);
      form.reset();
      expect(el.value).toBe('c');
      el.selectedIndex = -1;
      expect(el.validity.valueMissing).toBe(true);
      expect(el.checkValidity()).toBe(false);
    });

    it('applies a value set before its items exist', async () => {
      const el = await fixture<WinComboBox>('<win-combo-box></win-combo-box>');
      el.value = 'Segoe UI';
      expect(el.value).toBe('');
      el.innerHTML = FONTS.replace(' selected', '');
      await vi.waitFor(() => expect(el.value).toBe('Segoe UI'));
      await settle(el.parentElement!);
      expect(shadow(el, '.content .value').textContent).toBe('Segoe UI');
    });

    it('waits for the item of an index, too', async () => {
      const el = await fixture<WinComboBox>('<win-combo-box></win-combo-box>');
      el.selectedIndex = 1;
      expect(el.selectedIndex).toBe(-1);
      el.innerHTML = FONTS.replace(' selected', '');
      await vi.waitFor(() => expect(el.selectedIndex).toBe(1));
    });

    it('starts with the value or selected-index attribute, and resets to it', async () => {
      const items = '<win-combo-box-item value="a">A</win-combo-box-item><win-combo-box-item value="b">B</win-combo-box-item>';
      const form = await fixture<HTMLFormElement>(`<form>
        <win-combo-box name="v" value="b">${items}</win-combo-box>
        <win-combo-box name="i" selected-index="1">${items}</win-combo-box>
        <win-combo-box name="s" value="b">${items.replace('"a"', '"a" selected')}</win-combo-box>
      </form>`);
      const entries = () => [...new FormData(form)].map(String);
      expect(entries()).toEqual(['v,b', 'i,b', 's,a']);
      for (const el of form.querySelectorAll('win-combo-box')) el.value = el.value === 'a' ? 'b' : 'a';
      expect(entries()).toEqual(['v,a', 'i,a', 's,b']);
      form.reset();
      expect(entries()).toEqual(['v,b', 'i,b', 's,a']);
      const [v] = form.querySelectorAll('win-combo-box');
      v.setAttribute('value', 'a');
      expect(v.value).toBe('a');
    });

    it('starts with the attribute when made by script, before its items and the page', async () => {
      const root = await fixture<HTMLElement>('<div></div>');
      const el = document.createElement('win-combo-box');
      el.setAttribute('value', 'b');
      for (const value of ['a', 'b']) {
        const item = document.createElement('win-combo-box-item');
        item.setAttribute('value', value);
        el.append(item);
      }
      root.append(el);
      await settle(root);
      expect(el.value).toBe('b');
    });

    it('changes the selection with the arrows, Home/End and typing while closed', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box>${FONTS}</win-combo-box>`);
      const onChange = vi.fn();
      el.addEventListener('change', onChange);
      el.focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(el.value).toBe('Segoe UI');
      await userEvent.keyboard('{ArrowUp}{ArrowUp}');
      expect(el.value).toBe('Comic Sans MS');
      await userEvent.keyboard('{End}');
      expect(el.value).toBe('Times New Roman');
      await userEvent.keyboard('{Home}');
      expect(el.value).toBe('Arial');
      await userEvent.keyboard('{Home}'); // no change, no event
      await userEvent.keyboard('c');
      expect(el.value).toBe('Comic Sans MS');
      await userEvent.keyboard('c');
      expect(el.value).toBe('Courier New');
      expect(onChange).toHaveBeenCalledTimes(7);
      expect(el.open).toBe(false);
    });

    it('skips disabled items', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box>
        <win-combo-box-item selected>One</win-combo-box-item>
        <win-combo-box-item disabled>Two</win-combo-box-item>
        <win-combo-box-item>Three</win-combo-box-item></win-combo-box>`);
      el.focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(el.value).toBe('Three');
      expect(items(el)[1].hasAttribute('tabindex')).toBe(false);
    });
  });

  describe('drop-down', () => {
    it('opens over the box with the selected item lined up on it', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box style="width: 200px; margin: 220px 0 0 40px">${FONTS}</win-combo-box>`);
      await openByClick(el);
      expect(part(el, 'base').getAttribute('aria-expanded')).toBe('true');
      const box = rect(part(el, 'base'));
      const list = outerRect(part(el, 'listbox'));
      const selected = items(el)[2];
      const s = rect(selected);
      expect(s.top + s.height / 2).toBeCloseTo(box.top + box.height / 2, 0);
      expect(list.left).toBe(box.left);
      expect(list.width).toBe(200);
      expect(document.activeElement).toBe(selected);
    });

    it('matches WinUI geometry: CornerRadius 8, 4px padding, 33px items on a 37px pitch inset 5px, 3x16 pill', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box style="width: 200px; margin-top: 220px">${FONTS}</win-combo-box>`);
      await openByClick(el);
      const list = outerRect(part(el, 'listbox'));
      const [first, second, third] = items(el).map(rect);
      // CornerRadius 8 on the centre of the border: 7.5 inside.
      expect(getComputedStyle(part(el, 'listbox')).borderTopLeftRadius).toBe('7.5px');
      expect(first.top - list.top).toBe(1 + 4 + 2);
      expect([first.left - list.left, first.width, first.height]).toEqual([6, 188, 33]);
      expect(second.top - first.top).toBe(37);
      const pill = rect(shadow(items(el)[2], '.pill'));
      expect([pill.width, pill.height, pill.left - third.left]).toEqual([3, 16, 1]);
      expect(pill.top + 8).toBeCloseTo(third.top + third.height / 2, 5);
      expect(getComputedStyle(shadow(items(el)[0], '.pill')).opacity).toBe('0');
      const text = rect(shadow(items(el)[0], '.label'));
      expect(text.left - first.left).toBe(12);
    });

    it('colors: SubtleFillColorSecondary selected item on the flyout acrylic', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box style="margin-top: 220px">${FONTS}</win-combo-box>`, 'light');
      // Opened from the keyboard with the pointer parked away: a pointer over the list
      // (left there by a click) would put the item under it in its hover state.
      await userEvent.click(document.body, { position: { x: 5, y: 5 } });
      el.focus();
      await userEvent.keyboard('{Enter}');
      await vi.waitFor(() => expect(isOpen(el)).toBe(true));
      const list = getComputedStyle(part(el, 'listbox'));
      expect(ringColor(part(el, 'listbox'))).toEqual(argb('#0F000000'));
      const bg = rgba(list.backgroundColor);
      expect([argb('#D9FCFCFC'), argb('#FFF9F9F9')]).toContainEqual(bg);
      expect(rgba(getComputedStyle(items(el)[2]).backgroundColor)).toEqual(argb('#09000000'));
      expect(rgba(getComputedStyle(items(el)[0]).backgroundColor)).toEqual(argb('#00FFFFFF'));
    });

    it('chooses with a click, closes and hands focus back', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box style="margin-top: 220px">${FONTS}</win-combo-box>`);
      const onChange = vi.fn();
      el.addEventListener('change', onChange);
      await openByClick(el);
      await userEvent.click(items(el)[3]);
      await settle(el.parentElement!);
      expect(el.value).toBe('Segoe UI');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(el.open).toBe(false);
      expect(isOpen(el)).toBe(false);
      expect(el.matches(':focus-within')).toBe(true);
      expect(document.activeElement).toBe(el);
    });

    it('keyboard: Alt+Down opens, arrows move focus, Enter chooses, Escape cancels', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box style="margin-top: 220px">${FONTS}</win-combo-box>`);
      const onChange = vi.fn();
      el.addEventListener('change', onChange);
      el.focus();
      await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await vi.waitFor(() => expect(document.activeElement).toBe(items(el)[2]));
      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(items(el)[3]);
      expect(el.value).toBe('Courier New');
      await userEvent.keyboard('{Escape}');
      await settle(el.parentElement!);
      expect(el.open).toBe(false);
      expect(el.value).toBe('Courier New');
      expect(onChange).not.toHaveBeenCalled();

      await userEvent.keyboard('{Enter}');
      await vi.waitFor(() => expect(document.activeElement).toBe(items(el)[2]));
      await userEvent.keyboard('{End}{Enter}');
      await settle(el.parentElement!);
      expect(el.value).toBe('Times New Roman');
      expect(el.open).toBe(false);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(el);
    });

    it('with nothing selected, the first item looks selected and has the focus; the value waits for a choice', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box style="margin-top: 220px">${FONTS.replace(' selected', '')}</win-combo-box>`);
      const onChange = vi.fn();
      el.addEventListener('change', onChange);
      await openByClick(el);
      await vi.waitFor(() => expect(document.activeElement).toBe(items(el)[0]));
      expect(items(el)[0].selected).toBe(true);
      expect(el.selectedIndex).toBe(-1);
      expect(el.value).toBe('');
      await userEvent.keyboard('{Escape}');
      await settle(el.parentElement!);
      expect(el.selectedIndex).toBe(-1);
      expect(items(el)[0].selected).toBe(false);
      expect(onChange).not.toHaveBeenCalled();
      await openByClick(el);
      await vi.waitFor(() => expect(document.activeElement).toBe(items(el)[0]));
      await userEvent.keyboard('{Enter}');
      await settle(el.parentElement!);
      expect(el.value).toBe('Arial');
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('the item the keys move to looks selected, and the choice again after Escape', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box style="margin-top: 220px">${FONTS}</win-combo-box>`);
      el.focus();
      await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await vi.waitFor(() => expect(document.activeElement).toBe(items(el)[2]));
      await userEvent.keyboard('{ArrowDown}');
      expect(items(el).map((i) => i.selected)).toEqual([false, false, false, true, false]);
      expect(el.selectedIndex).toBe(2);
      await userEvent.keyboard('{Escape}');
      await settle(el.parentElement!);
      expect(items(el).map((i) => i.selected)).toEqual([false, false, true, false, false]);
    });

    it('closes on an outside click and when focus leaves', async () => {
      const el = await fixture<WinComboBox>(
        `<div style="padding-top: 220px"><win-combo-box>${FONTS}</win-combo-box><button>next</button></div>`,
      );
      const box = el.querySelector('win-combo-box')!;
      await openByClick(box);
      await userEvent.click(document.body, { position: { x: 5, y: 5 } });
      await settle(el);
      expect(box.open).toBe(false);
      await openByClick(box);
      el.querySelector('button')!.focus();
      await settle(el);
      expect(box.open).toBe(false);
    });

    it('fires open and close', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box style="margin-top: 220px">${FONTS}</win-combo-box>`);
      const events: string[] = [];
      el.addEventListener('open', () => events.push('open'));
      el.addEventListener('close', () => events.push('close'));
      el.open = true;
      await settle(el.parentElement!);
      el.open = false;
      await settle(el.parentElement!);
      expect(events).toEqual(['open', 'close']);
    });
  });

  it('picks up items added later and label changes', async () => {
    const el = await fixture<WinComboBox>('<win-combo-box></win-combo-box>');
    const item = document.createElement('win-combo-box-item') as WinComboBoxItem;
    item.textContent = 'Late';
    item.setAttribute('selected', '');
    el.append(item);
    await wait(0);
    await settle(el.parentElement!);
    expect(el.value).toBe('Late');
    item.textContent = 'Renamed';
    await wait(0);
    await settle(el.parentElement!);
    expect(shadow(el, '.content .value').textContent).toBe('Renamed');
  });
});
