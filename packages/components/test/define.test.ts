import { afterEach, describe, expect, it, vi } from 'vitest';
import { isFree } from '../src/base/define.js';
import { WinButton } from '../src/index.js';

afterEach(() => vi.restoreAllMocks());

describe('isFree', () => {
  it('says so when a tag belongs to another library', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    class Theirs extends HTMLElement {}
    customElements.define('win-taken', Theirs);
    expect(isFree('win-taken', class extends HTMLElement {})).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toContain('<win-taken>');
  });

  it('is quiet for a new tag, and for one that has this element already', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(isFree('win-not-taken', class extends HTMLElement {})).toBe(true);
    expect(isFree('win-button', WinButton)).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });
});
