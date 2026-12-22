import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinTextBox } from '../src/index.js';
import { cleanup, fixture, part, settle, wait } from './helpers.js';

afterEach(cleanup);

/** Text controls whose button shows while they have focus: what it is, and how wide. */
const BOXES: Array<[name: string, markup: string, button: string, width: number]> = [
  ['TextBox', '<win-text-box></win-text-box>', 'clear-button', 29],
  ['TextBox with a header', '<win-text-box header="Name"></win-text-box>', 'clear-button', 29],
  ['PasswordBox', '<win-password-box></win-password-box>', 'reveal-button', 29],
  ['NumberBox', '<win-number-box></win-number-box>', 'clear-button', 39],
  ['NumberBox, inline', '<win-number-box spin-buttons="inline"></win-number-box>', 'clear-button', 40],
  ['NumberBox, compact', '<win-number-box spin-buttons="compact"></win-number-box>', 'clear-button', 40],
  ['AutoSuggestBox', '<win-auto-suggest-box></win-auto-suggest-box>', 'clear-button', 32],
  ['AutoSuggestBox with an icon', '<win-auto-suggest-box query-icon="&#xE721;"></win-auto-suggest-box>', 'clear-button', 32],
];

const width = (el: Element) => el.getBoundingClientRect().width;

describe('a text control without a width of its own', () => {
  for (const [name, markup, button, size] of BOXES) {
    it(`${name}: keeps its width on focus, and a press beside it lands`, async () => {
      // The gap is for the popup of a compact NumberBox, which opens over what is beside it.
      const row = await fixture(`<div style="display: flex; gap: 60px; width: 600px">${markup}<win-button>Next</win-button></div>`);
      const [el, next] = [...row.children] as [WinTextBox, HTMLElement];
      const clicked = vi.fn();
      next.addEventListener('click', clicked);
      const rest = width(el);
      const input = width(part(el, 'input'));

      await userEvent.click(el);
      await userEvent.keyboard('12');
      await settle(row);
      await wait(20);
      expect(width(part(el, button))).toBe(size);
      expect(width(el)).toBeCloseTo(rest, 3);
      // The text makes room for it.
      expect(width(part(el, 'input'))).toBeCloseTo(input - size, 3);

      // At the far edge, which a button that moves back leaves first.
      await userEvent.click(next, { position: { x: width(next) - 4, y: 10 } });
      expect(clicked).toHaveBeenCalledOnce();
      expect(width(el)).toBeCloseTo(rest, 3);
    });
  }

  it('also inline, and in a column that is as wide as its content', async () => {
    for (const style of ['', 'display: inline-block', 'display: inline-grid', 'width: max-content']) {
      const box = await fixture(`<div style="${style}"><win-text-box value="Annie"></win-text-box></div>`);
      const el = box.firstElementChild as WinTextBox;
      const rest = width(el);
      el.focus();
      await settle(box);
      expect(width(part(el, 'clear-button')), style).toBe(29);
      expect(width(el), style).toBeCloseTo(rest, 3);
    }
  });

  it('leaves room for the query button, which is always there', async () => {
    const plain = await fixture('<win-auto-suggest-box></win-auto-suggest-box>');
    const icon = await fixture('<win-auto-suggest-box query-icon="&#xE721;"></win-auto-suggest-box>');
    expect(width(icon) - width(plain)).toBeCloseTo(34, 3);
  });
});
