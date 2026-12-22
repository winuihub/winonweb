import { actualTheme, applyTheme, onThemeChange, savedTheme, THEME_KEY, themeScript } from '@winonweb/tokens/theme';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fixture, wait } from './helpers.js';

const root = document.documentElement;
const system = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const other = () => (system() === 'dark' ? 'light' : 'dark');

/** The theme helper of @winonweb/tokens, which needs a browser. */
describe('@winonweb/tokens/theme', () => {
  const clean = () => {
    localStorage.clear();
    delete root.dataset.winTheme;
  };
  beforeEach(clean);
  afterEach(() => (clean(), cleanup()));

  it('follows the system until there is a choice', () => {
    expect(savedTheme()).toBe('system');
    expect(actualTheme()).toBe(system());
  });

  it('sets and remembers a choice, and forgets it for the system', () => {
    applyTheme('dark');
    expect(root.dataset.winTheme).toBe('dark');
    expect([savedTheme(), actualTheme(), localStorage.getItem(THEME_KEY)]).toEqual(['dark', 'dark', 'dark']);
    applyTheme('light', { key: 'mine' });
    expect([savedTheme({ key: 'mine' }), savedTheme()]).toEqual(['light', 'dark']);
    applyTheme('system');
    expect(root.hasAttribute('data-win-theme')).toBe(false);
    expect([savedTheme(), localStorage.getItem(THEME_KEY)]).toEqual(['system', null]);
  });

  it('takes nothing else for a theme', () => {
    localStorage.setItem(THEME_KEY, 'blue');
    expect(savedTheme()).toBe('system');
    applyTheme('blue' as 'dark');
    expect(root.hasAttribute('data-win-theme')).toBe(false);
  });

  it('knows the theme of a part of the page', async () => {
    const part = await fixture('<div data-win-theme="dark"><p>Text</p></div>');
    applyTheme('light');
    expect(actualTheme(part.querySelector('p')!)).toBe('dark');
    expect(actualTheme(part.parentElement!)).toBe('light');
  });

  it('says when the theme changes, and only then', async () => {
    const listener = vi.fn();
    const stop = onThemeChange(listener);
    applyTheme(system()); // chosen, and the same as before
    await wait(20);
    expect(listener).not.toHaveBeenCalled();
    applyTheme(other());
    await wait(20);
    root.removeAttribute('data-win-theme'); // not by applyTheme
    await wait(20);
    expect(listener.mock.calls).toEqual([[other()], [system()]]);
    stop();
    applyTheme(other());
    await wait(20);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('gives a script for the head that does the same', () => {
    const run = (code: string) => {
      const script = document.createElement('script');
      script.textContent = code;
      document.head.append(script);
      script.remove();
    };
    run(themeScript());
    expect(root.hasAttribute('data-win-theme')).toBe(false);
    localStorage.setItem(THEME_KEY, 'dark');
    run(themeScript());
    expect(root.dataset.winTheme).toBe('dark');
    localStorage.setItem('a"</script>', 'light');
    expect(themeScript({ key: 'a"</script>' })).not.toContain('</script>');
    run(themeScript({ key: 'a"</script>' }));
    expect(root.dataset.winTheme).toBe('light');
  });

  it('works without storage', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    applyTheme('dark');
    expect([root.dataset.winTheme, savedTheme()]).toEqual(['dark', 'system']);
    get.mockRestore();
    set.mockRestore();
  });
});
