import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinComboBox } from '../src/index.js';
import { argb, axNode, cleanup, fixture, isChromium, outerRect, part, rgba, settle, shadow } from './helpers.js';

afterEach(cleanup);

const COLORS = ['Blue', 'Green', 'Red', 'Yellow', 'Orange', 'Purple', 'Teal', 'Pink']
  .map((c) => `<win-combo-box-item>${c}</win-combo-box-item>`)
  .join('');

const rect = (el: Element) => el.getBoundingClientRect();
const input = (el: WinComboBox) => part(el, 'input') as HTMLInputElement;
const isOpen = (el: WinComboBox) => getComputedStyle(part(el, 'listbox')).display !== 'none';

/** A box with the colors, and the events it fired. */
async function colors(attrs = 'selected-index="1"', theme?: 'light' | 'dark') {
  const el = await fixture<WinComboBox>(`<win-combo-box editable header="Color" style="width: 200px" ${attrs}>${COLORS}</win-combo-box>`, theme);
  const events: string[] = [];
  for (const type of ['input', 'change', 'open', 'close']) el.addEventListener(type, () => events.push(type));
  el.addEventListener('textsubmitted', (e) => events.push(`textsubmitted:${(e as CustomEvent).detail.text}`));
  return { el, events };
}

async function focusText(el: WinComboBox): Promise<void> {
  await userEvent.click(input(el));
  await settle(el.parentElement!);
}

describe('win-combo-box editable', () => {
  it('is a text box with the combobox role, named by its header', async () => {
    const { el } = await colors();
    const box = input(el);
    expect(part(el, 'base').hasAttribute('role')).toBe(false);
    expect(part(el, 'base').hasAttribute('tabindex')).toBe(false);
    expect(box.getAttribute('role')).toBe('combobox');
    expect(box.getAttribute('aria-autocomplete')).toBe('both');
    expect(box.getAttribute('aria-expanded')).toBe('false');
    expect(box.value).toBe('Green');
    if (isChromium) {
      const ax = await axNode(box);
      expect(ax.role).toBe('combobox');
      expect(ax.name).toBe('Color');
      expect(ax.value).toBe('Green');
    }
  });

  it('looks like a combo box until it has focus, then like a focused text box with its text selected', async () => {
    const { el } = await colors('selected-index="1"', 'light');
    expect(getComputedStyle(input(el)).opacity).toBe('0');
    expect(rgba(getComputedStyle(part(el, 'base')).backgroundColor)).toEqual(argb('#B3FFFFFF'));
    await userEvent.keyboard('{Tab}');
    await settle(el.parentElement!);
    const box = input(el);
    expect(el.shadowRoot!.activeElement).toBe(box);
    await vi.waitFor(() => expect(getComputedStyle(box).opacity).toBe('1'));
    expect([box.selectionStart, box.selectionEnd]).toEqual([0, 5]);
    const base = getComputedStyle(part(el, 'base'));
    expect(rgba(base.backgroundColor)).toEqual(argb('#FFFFFFFF'));
    expect(getComputedStyle(shadow(el, '.focus-ring')).visibility).toBe('hidden');
    // Text 12 DIP in, as the content presenter's: ComboBoxEditableTextPadding 11,5,38,6 inside the border.
    expect(getComputedStyle(box).paddingLeft).toBe('11px');
    expect(getComputedStyle(box).paddingRight).toBe('38px');
  });

  it('completes the typing from the first item that starts with it, and selects that item', async () => {
    const { el, events } = await colors('placeholder="Pick a color"');
    await focusText(el);
    await userEvent.keyboard('gr');
    const box = input(el);
    expect(box.value).toBe('Green');
    expect([box.selectionStart, box.selectionEnd]).toEqual([2, 5]);
    expect(el.value).toBe('Green');
    expect(el.selectedIndex).toBe(1);
    expect(events).toEqual(['input']);
    await userEvent.keyboard('{Enter}');
    expect(events).toEqual(['input', 'change']);
    expect(box.value).toBe('Green');
  });

  it('does not complete again after a deletion: only an item with that very text is found', async () => {
    const { el } = await colors('placeholder="Pick a color"');
    await focusText(el);
    await userEvent.keyboard('gr');
    await userEvent.keyboard('{Backspace}');
    // The completion took the item's case, as WinUI's does.
    expect(input(el).value).toBe('Gr');
    await userEvent.keyboard('{Backspace}{Backspace}red');
    expect(input(el).value).toBe('Red');
    await userEvent.keyboard('{Backspace}{Backspace}');
    expect(input(el).value).toBe('R');
  });

  it('makes text that matches no item the value, after textsubmitted', async () => {
    const { el, events } = await colors();
    const form = document.createElement('form');
    el.setAttribute('name', 'color');
    el.replaceWith(form);
    form.append(el);
    await settle(form);
    await focusText(el);
    await userEvent.keyboard('Mauve{Enter}');
    expect(events).toEqual(['textsubmitted:Mauve', 'input', 'change']);
    expect(el.value).toBe('Mauve');
    expect(el.text).toBe('Mauve');
    expect(el.selectedIndex).toBe(-1);
    expect(el.selectedItem).toBe(null);
    expect(new FormData(form).get('color')).toBe('Mauve');
    // The same text again is not submitted again.
    await userEvent.keyboard('{Enter}');
    expect(events.filter((e) => e.startsWith('textsubmitted'))).toHaveLength(1);
  });

  it('textsubmitted can be handled: preventDefault leaves the choice to the page', async () => {
    const { el, events } = await colors();
    el.addEventListener('textsubmitted', (e) => {
      e.preventDefault();
      const item = document.createElement('win-combo-box-item');
      item.textContent = (e as CustomEvent).detail.text;
      el.append(item);
      el.selectedIndex = el.items.length - 1;
    });
    await focusText(el);
    await userEvent.keyboard('Mauve{Enter}');
    expect(el.selectedItem?.label).toBe('Mauve');
    expect(el.value).toBe('Mauve');
    expect(events).toContain('change');
  });

  it('Escape goes back to the last choice', async () => {
    const { el, events } = await colors();
    await focusText(el);
    await userEvent.keyboard('re');
    expect(el.value).toBe('Red');
    await userEvent.keyboard('{Escape}');
    expect(el.value).toBe('Green');
    expect(input(el).value).toBe('Green');
    expect(events).toEqual(['input', 'input']);
  });

  it('commits when it loses focus', async () => {
    const { el, events } = await colors();
    const after = document.createElement('button');
    el.after(after);
    await focusText(el);
    await userEvent.keyboard('Teal');
    await userEvent.keyboard('{Tab}');
    await settle(el.parentElement!);
    expect(document.activeElement).toBe(after);
    expect(el.value).toBe('Teal');
    expect(events).toEqual(['input', 'change']);
    expect(getComputedStyle(input(el)).opacity).toBe('0');
    expect(shadow(el, '.content .value').textContent).toBe('Teal');
  });

  describe('list', () => {
    it('Down opens it right below the box, as wide, the corners where they meet square; the focus stays', async () => {
      const { el, events } = await colors();
      await focusText(el);
      await userEvent.keyboard('{ArrowDown}');
      await settle(el.parentElement!);
      await vi.waitFor(() => expect(isOpen(el)).toBe(true));
      expect(events).toEqual(['open']);
      const base = rect(part(el, 'base'));
      const list = outerRect(part(el, 'listbox'));
      expect(list.top).toBe(base.bottom);
      expect([list.left, list.width]).toEqual([base.left, base.width]);
      const list_ = getComputedStyle(part(el, 'listbox'));
      expect([list_.borderTopLeftRadius, list_.borderBottomLeftRadius]).toEqual(['0px', '7.5px']);
      expect(getComputedStyle(part(el, 'base')).borderBottomLeftRadius).toBe('0px');
      expect(el.shadowRoot!.activeElement).toBe(input(el));
      expect(input(el).getAttribute('aria-expanded')).toBe('true');
      // The selected item shows as such; WinUI's list for an editable box shows all 8.
      expect(el.items[1].selected).toBe(true);
      // Half the border where the box covers it (a whole pixel on a 1x screen).
      const top = parseFloat(list_.borderTopWidth);
      expect(top).toBeLessThanOrEqual(1);
      expect(list.height).toBe(top + 4 + 8 * 37 + 4 + 1);
    });

    it('the arrows select the next item and put its text in the box; Enter closes and commits', async () => {
      const { el, events } = await colors();
      await focusText(el);
      await userEvent.keyboard('{ArrowDown}');
      await settle(el.parentElement!);
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      expect(input(el).value).toBe('Yellow');
      expect(el.value).toBe('Yellow');
      expect(el.items[3].selected).toBe(true);
      if (isChromium && 'ariaActiveDescendantElement' in input(el)) {
        expect((input(el) as unknown as { ariaActiveDescendantElement: Element }).ariaActiveDescendantElement).toBe(el.items[3]);
      }
      await userEvent.keyboard('{Enter}');
      await settle(el.parentElement!);
      expect(el.open).toBe(false);
      expect(events).toEqual(['open', 'input', 'input', 'change', 'close']);
    });

    it('Escape closes it and reverts', async () => {
      const { el } = await colors();
      await focusText(el);
      await userEvent.keyboard('{ArrowDown}');
      await settle(el.parentElement!);
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('Blue');
      await userEvent.keyboard('{Escape}');
      await settle(el.parentElement!);
      expect(el.open).toBe(false);
      expect(el.value).toBe('Green');
      expect(input(el).value).toBe('Green');
    });

    it('the glyph opens and closes it, and a click on an item chooses it, the focus staying in the box', async () => {
      const { el, events } = await colors();
      await userEvent.click(part(el, 'overlay'));
      await settle(el.parentElement!);
      await vi.waitFor(() => expect(isOpen(el)).toBe(true));
      expect(el.shadowRoot!.activeElement).toBe(input(el));
      await userEvent.click(el.items[4]);
      await settle(el.parentElement!);
      expect(el.open).toBe(false);
      expect(el.value).toBe('Orange');
      expect(input(el).value).toBe('Orange');
      expect(el.shadowRoot!.activeElement).toBe(input(el));
      expect(events).toEqual(['open', 'input', 'change', 'close']);
      await userEvent.click(part(el, 'overlay'));
      await settle(el.parentElement!);
      expect(el.open).toBe(true);
      await userEvent.click(part(el, 'overlay'));
      await settle(el.parentElement!);
      expect(el.open).toBe(false);
    });

    it('shows up to 15 items (ComboBoxPopupMaxNumberOfItems)', async () => {
      const many = Array.from({ length: 20 }, (_, i) => `<win-combo-box-item>Item ${i}</win-combo-box-item>`).join('');
      const el = await fixture<WinComboBox>(`<win-combo-box editable style="width: 200px">${many}</win-combo-box>`);
      el.open = true;
      await settle(el.parentElement!);
      await vi.waitFor(() => expect(isOpen(el)).toBe(true));
      const top = parseFloat(getComputedStyle(part(el, 'listbox')).borderTopWidth);
      expect(outerRect(part(el, 'listbox')).height).toBe(top + 4 + 15 * 37 + 4 + 1);
    });
  });

  describe('value', () => {
    it('a value that is no item is shown as typed text, and counts for required', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box editable required>${COLORS}</win-combo-box>`);
      expect(el.matches(':invalid')).toBe(true);
      el.value = 'Mauve';
      await settle(el.parentElement!);
      expect(el.value).toBe('Mauve');
      expect(el.selectedIndex).toBe(-1);
      expect(shadow(el, '.content .value').textContent).toBe('Mauve');
      expect(input(el).value).toBe('Mauve');
      expect(el.matches(':invalid')).toBe(false);
      el.value = 'Red';
      await settle(el.parentElement!);
      expect(el.selectedIndex).toBe(2);
    });

    it('text selects the item with that text, whatever its case', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box editable>${COLORS}</win-combo-box>`);
      el.text = 'teal';
      expect(el.selectedIndex).toBe(6);
      expect(el.text).toBe('Teal');
      el.text = 'Mauve';
      expect(el.selectedIndex).toBe(-1);
      expect(el.value).toBe('Mauve');
    });

    it('without editable, typed values are gone', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box editable>${COLORS}</win-combo-box>`);
      el.value = 'Mauve';
      el.editable = false;
      await settle(el.parentElement!);
      expect(el.value).toBe('');
      expect(part(el, 'base').getAttribute('role')).toBe('combobox');
    });

    it('disabled: the text box is disabled and the glyph does nothing', async () => {
      const el = await fixture<WinComboBox>(`<win-combo-box editable disabled>${COLORS}</win-combo-box>`);
      expect(input(el).disabled).toBe(true);
      part(el, 'overlay').dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
      await settle(el.parentElement!);
      expect(el.open).toBe(false);
    });
  });
});
