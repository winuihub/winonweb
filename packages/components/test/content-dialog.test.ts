import { afterEach, describe, expect, it } from 'vitest';
import type { WinContentDialog } from '../src/index.js';
import { argb, cleanup, fixture, part, rgba, settle, wait } from './helpers.js';

const INSTANT = 'style="--win-duration-fast: 0ms; --win-duration-faster: 0ms; --win-duration-normal: 0ms"';

const dialogs: WinContentDialog[] = [];
afterEach(() => {
  for (const d of dialogs.splice(0)) d.hide();
  cleanup();
});

async function make(attrs: string, content = '<p style="margin:0">Lorem ipsum dolor sit amet.</p>', theme?: 'light' | 'dark') {
  const el = await fixture<WinContentDialog>(`<win-content-dialog ${INSTANT} ${attrs}>${content}</win-content-dialog>`, theme);
  dialogs.push(el);
  return el;
}

const SAVE = 'heading="Save your work?" primary-button-text="Save" secondary-button-text="Don\'t Save" close-button-text="Cancel" default-button="primary"';

describe('win-content-dialog', () => {
  it('opens modally with show(): 320 wide, radius 8, smoke backdrop', async () => {
    const el = await make(SAVE, '<p style="margin:0">Hi</p>', 'light');
    void el.show();
    await settle();
    const dialog = part(el, 'dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(dialog.matches(':modal')).toBe(true);
    const r = dialog.getBoundingClientRect();
    expect(r.width).toBe(320);
    const s = getComputedStyle(dialog);
    // CornerRadius 8 on the centre of the border: 8.5 outside.
    expect(s.borderTopLeftRadius).toBe('8.5px');
    expect(rgba(getComputedStyle(dialog, '::backdrop').backgroundColor)).toEqual(argb('#4D000000'));
    expect(getComputedStyle(part(el, 'heading')).fontSize).toBe('20px');
    expect(getComputedStyle(part(el, 'heading')).fontWeight).toBe('600');
  });

  it('sizes the buttons as star columns: equal shares, a wider button keeps its width', async () => {
    const el = await make(SAVE);
    void el.show();
    await settle();
    const buttons = [...part(el, 'commands').querySelectorAll('win-button')].map((b) => b.getBoundingClientRect());
    const commands = part(el, 'commands').getBoundingClientRect();
    expect(buttons).toHaveLength(3);
    expect(buttons[0].left - commands.left).toBe(24);
    expect(commands.right - buttons[2].right).toBeCloseTo(24, 0);
    expect(buttons[1].left - buttons[0].right).toBeCloseTo(8, 0);
    expect(buttons[2].left - buttons[1].right).toBeCloseTo(8, 0);
    const total = buttons.reduce((sum, b) => sum + b.width, 0);
    expect(total).toBeCloseTo(320 - 2 - 48 - 16, 0);
    // The Gallery: Save 84.5, Don't Save 90.5 (its own width), Cancel 79.
    expect(buttons[1].width).toBeGreaterThan(buttons[0].width);
    expect(buttons[0].width).toBeGreaterThan(buttons[2].width);
  });

  it('puts a single button in the right half', async () => {
    const el = await make('heading="Note" close-button-text="OK"');
    void el.show();
    await settle();
    const b = part(el, 'close-button').getBoundingClientRect();
    const c = part(el, 'commands').getBoundingClientRect();
    expect(c.right - b.right).toBeCloseTo(24, 0);
    expect(b.width).toBeCloseTo((320 - 2 - 48 - 8) / 2, 0);
  });

  it('resolves with the button pressed, after primarybuttonclick, closing and closed', async () => {
    const el = await make(SAVE);
    const log: string[] = [];
    for (const type of ['primarybuttonclick', 'closing', 'closed']) {
      el.addEventListener(type, (e) => log.push(`${type}${(e as CustomEvent).detail ? ':' + (e as CustomEvent).detail.result : ''}`));
    }
    const result = el.show();
    await settle();
    part(el, 'primary-button').click();
    expect(await result).toBe('primary');
    expect(log).toEqual(['primarybuttonclick', 'closing:primary', 'closed:primary']);
    expect(el.open).toBe(false);
    expect((part(el, 'dialog') as HTMLDialogElement).open).toBe(false);
  });

  it('stays open when a button click is cancelled', async () => {
    const el = await make(SAVE);
    el.addEventListener('secondarybuttonclick', (e) => e.preventDefault(), { once: true });
    const result = el.show();
    await settle();
    part(el, 'secondary-button').click();
    await wait(20);
    expect(el.open).toBe(true);
    part(el, 'secondary-button').click();
    expect(await result).toBe('secondary');
  });

  it('closes with none on Escape, and Enter invokes the default button', async () => {
    const el = await make(SAVE);
    let result = el.show();
    await settle();
    part(el, 'dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(await result).toBe('none');

    result = el.show();
    await settle();
    part(el, 'dialog').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(await result).toBe('primary');
  });

  it('settles when the browser closes the dialog on an uncancelable Escape', async () => {
    const el = await make(SAVE);
    // A slow close, so the native close lands mid-animation.
    el.style.setProperty('--win-duration-fast', '5000ms');
    el.style.setProperty('--win-duration-faster', '5000ms');
    const dialog = part(el, 'dialog') as HTMLDialogElement;
    let result = el.show();
    await settle();
    // What Chromium does on a repeat Escape without user activation.
    dialog.dispatchEvent(new Event('cancel', { cancelable: false }));
    dialog.close();
    expect(await result).toBe('none');
    expect(el.open).toBe(false);

    // If the app cancels the close, the dialog comes back.
    el.addEventListener('closing', (e) => e.preventDefault(), { once: true });
    result = el.show();
    await settle();
    dialog.dispatchEvent(new Event('cancel', { cancelable: false }));
    dialog.close();
    await wait(20);
    expect(dialog.open).toBe(true);
    expect(dialog.matches(':modal')).toBe(true);
    el.hide();
    expect(await result).toBe('none');
  });

  it('focuses the first focusable content, else the default button', async () => {
    const withInput = await make(SAVE, '<input id="first" />');
    void withInput.show();
    await settle();
    expect(document.activeElement?.id).toBe('first');
    withInput.hide();
    await wait(20);

    const plain = await make(SAVE);
    void plain.show();
    await settle();
    expect(plain.shadowRoot!.activeElement).toBe(part(plain, 'primary-button'));
    expect(part(plain, 'primary-button').getAttribute('appearance')).toBe('accent');
  });

  it('allows one open dialog at a time', async () => {
    const a = await make(SAVE);
    const b = await make(SAVE);
    void a.show();
    await settle();
    await expect(b.show()).rejects.toThrow(/one win-content-dialog/);
  });

  it('does not invoke a disabled primary button', async () => {
    const el = await make(`${SAVE} primary-button-disabled`);
    void el.show();
    await settle();
    part(el, 'dialog').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await wait(20);
    expect(el.open).toBe(true);
  });
});
