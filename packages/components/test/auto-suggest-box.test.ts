import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinAutoSuggestBox, WinAutoSuggestBoxItem } from '../src/index.js';
import { axNode, cleanup, fixture, internals, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(cleanup);

const FRUIT = ['Apple', 'Apricot', 'Avocado'];
const FIND = 'query-icon="&#xE721;"';

const rect = (el: Element) => el.getBoundingClientRect();
const isOpen = (el: WinAutoSuggestBox) => getComputedStyle(part(el, 'popup')).display !== 'none';
const selected = (el: WinAutoSuggestBox) => el.items.find((i) => i.selected)?.value ?? null;

/** Wait for the box and its suggestions, also when they come from a mutation observer. */
async function ready(el: WinAutoSuggestBox): Promise<void> {
  await Promise.resolve();
  await el.updateComplete;
  await settle(el.parentElement!);
  await settle(el.shadowRoot!);
  await nextFrame();
}

/** A box with room below it (or above), so the side the list opens to does not depend on the window. */
async function box(attrs = '', content = '', place: 'top' | 'bottom' = 'top', theme?: 'light' | 'dark'): Promise<WinAutoSuggestBox> {
  const el = await fixture<WinAutoSuggestBox>(
    `<win-auto-suggest-box ${attrs} style="position: fixed; left: 20px; width: 300px; ${place}: 40px">${content}</win-auto-suggest-box>`,
    theme,
  );
  await ready(el);
  return el;
}

/** The same, focused and open. */
async function opened(attrs = '', source: readonly unknown[] = FRUIT, place: 'top' | 'bottom' = 'top', theme?: 'light' | 'dark'): Promise<WinAutoSuggestBox> {
  const el = await box(attrs, '', place, theme);
  el.focus();
  el.itemsSource = source;
  await ready(el);
  expect(isOpen(el)).toBe(true);
  return el;
}

async function press(el: WinAutoSuggestBox, keys: string): Promise<void> {
  await userEvent.keyboard(keys);
  await ready(el);
}

/** The details of an event, in order. */
function details<T>(el: Element, type: string): T[] {
  const all: T[] = [];
  el.addEventListener(type, (e) => all.push((e as CustomEvent<T>).detail));
  return all;
}

describe('win-auto-suggest-box', () => {
  describe('the box', () => {
    it('matches WinUI metrics: the query button fills 30 by 22, 4 from the edge, and takes 34 of the text', async () => {
      const el = await box(`value="Windows" ${FIND}`);
      const b = rect(el);
      expect([b.width, b.height]).toEqual([300, 32]);
      const visual = rect(shadow(el, '.query-visual'));
      expect([visual.left - b.left, visual.top - b.top, visual.width, visual.height]).toEqual([265, 5, 30, 22]);
      expect(getComputedStyle(shadow(el, '.query-visual')).fontSize).toBe('12px');
      expect(rect(part(el, 'input')).right - b.left).toBe(261);
      expect(part(el, 'clear-button').offsetWidth).toBe(0);
      el.focus();
      await ready(el);
      const clear = rect(shadow(el, '.clear-visual'));
      expect([clear.left - b.left, clear.width]).toEqual([231, 30]);
      expect(rect(part(el, 'input')).right - b.left).toBe(229);
    });

    it('has no query button without an icon', async () => {
      const el = await box('value="Windows"');
      expect(part(el, 'query-button').offsetWidth).toBe(0);
      expect(rect(part(el, 'input')).right - rect(el).left).toBe(295);
      el.queryIcon = '\uE721';
      await ready(el);
      expect(part(el, 'query-button').offsetWidth).toBe(34);
      const slotted = await box('', '<span slot="query-icon">?</span>');
      expect(part(slotted, 'query-button').offsetWidth).toBe(34);
      expect(slotted.items).toEqual([]);
    });

    it('draws the query icon in the primary text color, and in the secondary one while focused', async () => {
      const el = await box(FIND, '', 'top', 'light');
      const color = () => rgba(getComputedStyle(shadow(el, '.query-visual')).color);
      expect(color()).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary', 'color')));
      el.focus();
      await vi.waitFor(() => expect(color()).toEqual(rgba(tokenValue(el, '--win-text-fill-color-secondary', 'color'))));
      el.blur();
      el.disabled = true;
      await ready(el);
      await vi.waitFor(() => expect(getComputedStyle(part(el, 'query-button')).opacity).toBe('0'));
    });

    it('is a combobox that controls a list, with the browser suggestions off', async () => {
      const el = await box(`header="Fruit" ${FIND}`);
      const input = el.input!;
      expect(input.getAttribute('role')).toBe('combobox');
      expect(input.getAttribute('aria-autocomplete')).toBe('list');
      expect(input.getAttribute('aria-expanded')).toBe('false');
      expect(input.getAttribute('autocomplete')).toBe('off');
      expect(input.getAttribute('enterkeyhint')).toBe('search');
      expect(el.shadowRoot!.getElementById(input.getAttribute('aria-controls')!)).toBe(part(el, 'listbox'));
      expect(part(el, 'listbox').getAttribute('role')).toBe('listbox');
      expect(part(el, 'listbox').getAttribute('aria-label')).toBe('Fruit');
      expect(part(el, 'query-button').getAttribute('aria-label')).toBe('Search');
      el.queryLabel = 'Find fruit';
      el.autocomplete = 'street-address';
      await ready(el);
      expect(part(el, 'query-button').getAttribute('aria-label')).toBe('Find fruit');
      expect(input.getAttribute('autocomplete')).toBe('street-address');
      if (isChromium) {
        const ax = await axNode(input);
        expect(ax.role).toBe('combobox');
        expect(ax.name).toBe('Fruit');
        expect(ax.props.expanded).toBe(false);
      }
    });

    it('submits and resets with its form', async () => {
      const form = await fixture<HTMLFormElement>('<form><win-auto-suggest-box name="q" value="plum"></win-auto-suggest-box></form>');
      const el = form.querySelector('win-auto-suggest-box')!;
      expect(new FormData(form).get('q')).toBe('plum');
      el.value = 'pear';
      await ready(el);
      expect(new FormData(form).get('q')).toBe('pear');
      form.reset();
      await ready(el);
      expect(el.value).toBe('plum');
      expect(el.input!.value).toBe('plum');
    });
  });

  describe('the list', () => {
    it('matches WinUI metrics: over the bottom edge by 1, as wide as the box, rows of 40', async () => {
      const el = await opened(FIND);
      const b = rect(part(el, 'base'));
      const p = rect(part(el, 'popup'));
      expect([p.left, p.top, p.width, p.height]).toEqual([b.left, b.bottom - 1, 300, 126]);
      const [first] = el.items;
      expect([rect(first).left, rect(first).top, rect(first).width, rect(first).height]).toEqual([b.left, p.top + 3, 300, 40]);
      const fill = rect(shadow(first, '.fill'));
      expect([fill.left - p.left, fill.width, fill.height]).toEqual([4, 292, 36]);
      expect(rect(shadow(first, '.content')).left - p.left).toBe(16);
      expect(internals(el).states.has('list-below')).toBe(true);
      const s = getComputedStyle(part(el, 'base'));
      expect(s.borderBottomLeftRadius).toBe('0px');
      expect(s.borderTopLeftRadius).not.toBe('0px');
      expect(getComputedStyle(part(el, 'popup')).borderTopLeftRadius).toBe('0px');
    });

    it('opens over the box when there is more room, with the first suggestion next to the box', async () => {
      const el = await opened('', FRUIT, 'bottom');
      const b = rect(part(el, 'base'));
      const p = rect(part(el, 'popup'));
      expect(p.bottom).toBe(b.top + 1);
      expect(rect(el.items[0]).bottom).toBe(p.bottom - 3);
      expect(rect(el.items[2]).top).toBe(p.top + 3);
      expect(internals(el).states.has('list-above')).toBe(true);
      expect(getComputedStyle(part(el, 'base')).borderTopLeftRadius).toBe('0px');
      // Up moves away from the box.
      await press(el, '{ArrowUp}');
      expect(selected(el)).toBe('Apple');
      await press(el, '{ArrowUp}');
      expect(selected(el)).toBe('Apricot');
      await press(el, '{ArrowDown}{ArrowDown}');
      expect(selected(el)).toBe(null);
    });

    it('is at most 374 high, and scrolls to the selected suggestion', async () => {
      const many = Array.from({ length: 40 }, (_, i) => `Item ${i + 1}`);
      const el = await opened('', many);
      const list = part(el, 'listbox');
      const room = document.documentElement.clientHeight - rect(part(el, 'base')).bottom - 6;
      expect(rect(list).height).toBeCloseTo(Math.min(374, room), 0);
      await press(el, '{ArrowUp}');
      expect(selected(el)).toBe('Item 40');
      expect(rect(el.items[39]).bottom).toBeLessThanOrEqual(rect(list).bottom + 1);
      // Past the end: none, and the list shows its start again.
      await press(el, '{ArrowDown}');
      expect(selected(el)).toBe(null);
      expect(list.scrollTop).toBe(0);
    });

    it('marks the selected suggestion with the accent line, and tells assistive technology', async () => {
      const el = await opened('', FRUIT, 'top', 'light');
      expect(el.input!.getAttribute('aria-expanded')).toBe('true');
      await press(el, '{ArrowDown}');
      const [first, second] = el.items;
      const line = shadow(first, '.indicator');
      expect([rect(line).width, rect(line).height]).toEqual([3, 16]);
      expect(rect(line).left).toBe(rect(shadow(first, '.fill')).left);
      expect(rgba(getComputedStyle(line).backgroundColor)).toEqual(rgba(tokenValue(el, '--win-accent-fill-color-default')));
      expect(shadow(second, '.indicator').offsetWidth).toBe(0);
      expect(internals(first).role).toBe('option');
      expect(internals(first).ariaSelected).toBe('true');
      expect(internals(second).ariaSelected).toBe('false');
      const input = el.input!;
      if ('ariaActiveDescendantElement' in input) expect(input.ariaActiveDescendantElement).toBe(first);
      await press(el, '{Escape}');
      if ('ariaActiveDescendantElement' in input) expect(input.ariaActiveDescendantElement).toBe(null);
    });

    it('takes its suggestions from children too, without the hidden ones', async () => {
      const el = await box(
        '',
        `<win-auto-suggest-box-item>Apple</win-auto-suggest-box-item>
         <win-auto-suggest-box-item value="Pear"><b>A</b> pear</win-auto-suggest-box-item>
         <win-auto-suggest-box-item hidden>Plum</win-auto-suggest-box-item>`,
      );
      expect(el.items.map((i) => i.value)).toEqual(['Apple', 'Pear']);
      el.focus();
      await press(el, 'p');
      expect(isOpen(el)).toBe(true);
      expect(rect(part(el, 'popup')).height).toBe(86);
      (el.children[0] as HTMLElement).hidden = true;
      (el.children[2] as HTMLElement).hidden = false;
      await ready(el);
      expect(el.items.map((i) => i.value)).toEqual(['Pear', 'Plum']);
      await press(el, '{ArrowDown}');
      expect(el.value).toBe('Pear');
      el.replaceChildren();
      await ready(el);
      expect(isOpen(el)).toBe(false);
    });

    it('reads the text of objects from textMemberPath', async () => {
      const people = [{ name: { first: 'Ada' } }, { name: { first: 'Grace' } }, { name: null }];
      const el = await opened('text-member-path="name.first"', people);
      expect(el.items.map((i) => i.value)).toEqual(['Ada', 'Grace', '']);
      const chosen = details<{ suggestion: unknown; item: WinAutoSuggestBoxItem }>(el, 'suggestionchosen');
      await press(el, '{ArrowDown}{ArrowDown}');
      expect(chosen.map((d) => d.suggestion)).toEqual([people[0], people[1]]);
      expect(chosen[1].item).toBe(el.items[1]);
      expect(el.value).toBe('Grace');
    });
  });

  describe('opening and closing', () => {
    it('opens while typing, and closes when the suggestions run out', async () => {
      const el = await box();
      el.itemsSource = FRUIT;
      await ready(el);
      expect(isOpen(el)).toBe(false);
      const onOpen = vi.fn();
      const onClose = vi.fn();
      el.addEventListener('open', onOpen);
      el.addEventListener('close', onClose);
      el.focus();
      await ready(el);
      expect(isOpen(el)).toBe(false);
      await press(el, 'a');
      expect(isOpen(el)).toBe(true);
      expect(el.open).toBe(true);
      el.itemsSource = [];
      await ready(el);
      expect(isOpen(el)).toBe(false);
      el.itemsSource = ['Apple'];
      await ready(el);
      expect(isOpen(el)).toBe(true);
      expect(onOpen).toHaveBeenCalledTimes(2);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('opens on focus when there is text', async () => {
      const el = await box('value="a"');
      el.itemsSource = FRUIT;
      await ready(el);
      el.focus();
      await ready(el);
      expect(isOpen(el)).toBe(true);
      el.blur();
      await ready(el);
      expect(isOpen(el)).toBe(false);
    });

    it('opens and closes through the property, which moves focus to the box', async () => {
      const el = await box();
      el.open = true;
      await ready(el);
      expect(el.open).toBe(false);
      el.itemsSource = FRUIT;
      await ready(el);
      el.open = true;
      await ready(el);
      expect(isOpen(el)).toBe(true);
      expect(el.matches(':focus-within')).toBe(true);
      el.open = false;
      await ready(el);
      expect(isOpen(el)).toBe(false);
    });

    it('closes on a press outside, when disabled and when removed', async () => {
      const el = await opened();
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      await ready(el);
      expect(isOpen(el)).toBe(false);
      await press(el, 'a');
      expect(isOpen(el)).toBe(true);
      el.disabled = true;
      await ready(el);
      expect(isOpen(el)).toBe(false);
      el.disabled = false;
      await ready(el);
      el.open = true;
      await ready(el);
      const parent = el.parentElement!;
      el.remove();
      expect(el.open).toBe(false);
      parent.append(el);
      await ready(el);
      expect(isOpen(el)).toBe(false);
    });

    it('does not open for suggestions that arrive after Enter or Escape', async () => {
      const el = await opened();
      await press(el, '{Escape}');
      el.itemsSource = ['Late'];
      await ready(el);
      expect(isOpen(el)).toBe(false);
      await press(el, 'a');
      expect(isOpen(el)).toBe(true);
      await press(el, '{Enter}');
      el.itemsSource = ['Later'];
      await ready(el);
      expect(isOpen(el)).toBe(false);
    });

    it('does not open for a change in its header', async () => {
      const el = await box('', '<span slot="header">City</span>');
      el.itemsSource = FRUIT;
      el.focus();
      await ready(el);
      el.open = false;
      await ready(el);
      el.querySelector('span')!.innerHTML = '<b>Town</b>';
      await ready(el);
      expect(isOpen(el)).toBe(false);
    });

    it('follows the box when the page scrolls, and closes when the box leaves the view', async () => {
      const page = await fixture<HTMLDivElement>(
        '<div style="padding-top: 100px; height: 4000px"><win-auto-suggest-box></win-auto-suggest-box></div>',
      );
      const el = page.querySelector('win-auto-suggest-box')!;
      el.focus();
      el.itemsSource = FRUIT;
      await ready(el);
      const before = rect(part(el, 'base')).top;
      window.scrollBy(0, 30);
      await vi.waitFor(() => expect(rect(part(el, 'base')).top).toBe(before - 30));
      await vi.waitFor(() => expect(rect(part(el, 'popup')).top).toBeCloseTo(rect(part(el, 'base')).bottom - 1, 0));
      window.scrollBy(0, 2000);
      await vi.waitFor(() => expect(isOpen(el)).toBe(false));
      window.scrollTo(0, 0);
    });
  });

  describe('keyboard', () => {
    it('moves through the suggestions and back to what was typed', async () => {
      const el = await opened();
      await press(el, 'ap');
      const texts: string[] = [];
      for (let i = 0; i < 5; i++) {
        await press(el, '{ArrowDown}');
        texts.push(el.input!.value);
      }
      expect(texts).toEqual(['Apple', 'Apricot', 'Avocado', 'ap', 'Apple']);
      expect(el.input!.selectionStart).toBe(5);
      await press(el, '{ArrowUp}');
      expect(el.value).toBe('ap');
      await press(el, '{ArrowUp}');
      expect(el.value).toBe('Avocado');
    });

    it('stays on a single suggestion', async () => {
      const el = await opened('', ['Apple']);
      await press(el, '{ArrowDown}');
      expect(el.value).toBe('Apple');
      await press(el, '{ArrowDown}');
      expect(el.value).toBe('Apple');
      expect(selected(el)).toBe('Apple');
    });

    it('leaves the arrow keys alone while closed', async () => {
      const el = await box('value="a"');
      el.focus();
      const onKey = vi.fn((e: Event) => e.defaultPrevented);
      el.addEventListener('keydown', onKey);
      await press(el, '{ArrowDown}');
      expect(onKey).toHaveReturnedWith(false);
      expect(el.value).toBe('a');
    });

    it('Escape brings back the typed text, and only then belongs to the page', async () => {
      const el = await opened();
      await press(el, 'av{ArrowDown}');
      expect(el.value).toBe('Apple');
      const onKey = vi.fn((e: Event) => e.defaultPrevented);
      el.addEventListener('keydown', onKey);
      await press(el, '{Escape}');
      expect(el.value).toBe('av');
      expect(isOpen(el)).toBe(false);
      await press(el, '{Escape}');
      expect(onKey.mock.results.map((r) => r.value)).toEqual([true, false]);
      expect(el.value).toBe('av');
    });

    it('Tab brings back the typed text too, and moves on', async () => {
      const root = await fixture<HTMLDivElement>(
        `<div style="position: fixed; top: 10px"><win-auto-suggest-box ${FIND}></win-auto-suggest-box><button>Next</button></div>`,
      );
      const el = root.querySelector('win-auto-suggest-box')!;
      el.focus();
      el.itemsSource = FRUIT;
      await ready(el);
      await press(el, 'av{ArrowDown}');
      await userEvent.tab();
      await ready(el);
      expect(el.value).toBe('av');
      expect(isOpen(el)).toBe(false);
      // Neither the list nor the buttons are tab stops.
      expect(document.activeElement).toBe(root.querySelector('button'));
    });

    it('Enter submits the text, or the selected suggestion', async () => {
      const el = await opened();
      const submitted = details<{ queryText: string; chosenSuggestion: unknown; item: unknown }>(el, 'querysubmitted');
      await press(el, 'av{Enter}');
      expect(submitted).toEqual([{ queryText: 'av', chosenSuggestion: null, item: null }]);
      expect(isOpen(el)).toBe(false);
      el.open = true;
      await ready(el);
      await press(el, '{ArrowDown}{ArrowDown}');
      const item = el.items[1];
      await press(el, '{Enter}');
      expect(submitted[1].queryText).toBe('Apricot');
      expect(submitted[1].chosenSuggestion).toBe('Apricot');
      expect(submitted[1].item).toBe(item);
      expect(selected(el)).toBe(null);
    });

    it('leaves the keys of an input method alone', async () => {
      const el = await opened();
      const onSubmit = vi.fn();
      el.addEventListener('querysubmitted', onSubmit);
      for (const key of ['ArrowDown', 'Enter', 'Escape'])
        el.input!.dispatchEvent(new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true }));
      await ready(el);
      expect(onSubmit).not.toHaveBeenCalled();
      expect(selected(el)).toBe(null);
      expect(isOpen(el)).toBe(true);
    });
  });

  describe('pointer', () => {
    it('a click on a suggestion chooses and submits it, and keeps focus in the box', async () => {
      const el = await opened();
      const order: string[] = [];
      for (const type of ['suggestionchosen', 'change', 'querysubmitted', 'close']) el.addEventListener(type, () => order.push(type));
      const submitted = details<{ queryText: string; chosenSuggestion: unknown }>(el, 'querysubmitted');
      await userEvent.click(el.items[2]);
      await ready(el);
      expect(order).toEqual(['suggestionchosen', 'change', 'querysubmitted', 'close']);
      expect(submitted[0].queryText).toBe('Avocado');
      expect(submitted[0].chosenSuggestion).toBe('Avocado');
      expect(el.value).toBe('Avocado');
      expect(isOpen(el)).toBe(false);
      expect(el.shadowRoot!.activeElement).toBe(el.input);
    });

    it('the query button submits the text without a suggestion', async () => {
      const el = await opened(FIND);
      const submitted = details<{ queryText: string; chosenSuggestion: unknown }>(el, 'querysubmitted');
      await press(el, '{ArrowDown}');
      await userEvent.click(part(el, 'query-button'));
      await ready(el);
      expect(submitted).toEqual([{ queryText: 'Apple', chosenSuggestion: null, item: null }]);
      expect(isOpen(el)).toBe(false);
    });

    it('leaves the text alone with updateTextOnSelect off', async () => {
      const el = await opened();
      el.updateTextOnSelect = false;
      const chosen = details<{ suggestion: unknown }>(el, 'suggestionchosen');
      await press(el, 'av{ArrowDown}');
      expect(el.value).toBe('av');
      expect(chosen[0].suggestion).toBe('Apple');
      await userEvent.click(el.items[1]);
      await ready(el);
      expect(el.value).toBe('av');
    });
  });

  describe('events', () => {
    it('raises textchanged 150 ms after the last change, with the reason', async () => {
      const el = await opened();
      const changes = details<{ reason: string; text: string }>(el, 'textchanged');
      // In the page and not by keyboard: on a busy machine two key presses can be 150 ms apart.
      const input = el.shadowRoot!.querySelector('input')!;
      for (const text of ['a', 'av']) {
        input.value = text;
        input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      }
      await vi.waitFor(() => expect(changes).toEqual([{ reason: 'user-input', text: 'av' }]));
      // Timed in the page: the key press itself can take longer than that to come back.
      const times: number[] = [];
      const time = () => times.push(performance.now());
      el.addEventListener('keydown', time, { once: true, capture: true });
      el.addEventListener('textchanged', time, { once: true });
      await userEvent.keyboard('{ArrowDown}');
      await vi.waitFor(() => expect(changes[1]).toEqual({ reason: 'suggestion-chosen', text: 'Apple' }));
      expect(times[1] - times[0]).toBeGreaterThan(140);
      await userEvent.keyboard('{Escape}');
      await vi.waitFor(() => expect(changes[2]).toEqual({ reason: 'programmatic', text: 'av' }));
      // Not for a script, which knows what it did.
      el.value = 'plum';
      await wait(250);
      expect(changes.length).toBe(3);
    });

    it('raises input for a suggestion, and change once per committed text', async () => {
      const el = await opened();
      const onInput = vi.fn();
      const onChange = vi.fn();
      el.addEventListener('input', onInput);
      el.addEventListener('change', onChange);
      await press(el, '{ArrowDown}');
      expect(onInput).toHaveBeenCalledTimes(1);
      expect(onChange).not.toHaveBeenCalled();
      await press(el, '{Enter}');
      expect(onChange).toHaveBeenCalledTimes(1);
      el.blur();
      await ready(el);
      expect(onChange).toHaveBeenCalledTimes(1);
      el.focus();
      await press(el, 's');
      el.blur();
      await ready(el);
      expect(onChange).toHaveBeenCalledTimes(2);
      // Cleared by a script after a search: nothing the user changed.
      el.focus();
      await press(el, 'x{Enter}');
      el.value = '';
      el.blur();
      await ready(el);
      expect(onChange).toHaveBeenCalledTimes(3);
    });

    it('the delete button clears the text as the user', async () => {
      const el = await opened('value="apple"');
      const changes = details<{ reason: string; text: string }>(el, 'textchanged');
      await userEvent.click(part(el, 'clear-button'));
      await ready(el);
      expect(el.value).toBe('');
      await vi.waitFor(() => expect(changes).toEqual([{ reason: 'user-input', text: '' }]));
    });
  });
});
