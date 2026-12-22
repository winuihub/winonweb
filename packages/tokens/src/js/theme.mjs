/**
 * Light, dark, or as the system is: the choice a WinUI app offers on its settings page, and
 * remembered for the next visit. Nothing here is needed to follow the system: the tokens do that.
 */

/** Where the choice is kept in `localStorage`, unless you give a `key` of your own. */
export const THEME_KEY = 'win-theme';

const ATTRIBUTE = 'data-win-theme';
const chosen = (value) => (value === 'light' || value === 'dark' ? value : 'system');
const systemDark = () => matchMedia('(prefers-color-scheme: dark)');

/** The remembered choice: `light`, `dark` or `system`. */
export function savedTheme({ key = THEME_KEY } = {}) {
  try {
    return chosen(localStorage.getItem(key));
  } catch {
    return 'system'; // no storage, as in some private windows and frames
  }
}

/** Set the theme of the page and remember it. `system` follows the system again. */
export function applyTheme(theme, { key = THEME_KEY } = {}) {
  const value = chosen(theme);
  if (value === 'system') document.documentElement.removeAttribute(ATTRIBUTE);
  else document.documentElement.setAttribute(ATTRIBUTE, value);
  try {
    if (value === 'system') localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // The choice lasts until the page closes.
  }
}

/** The theme in effect, `light` or `dark`: of the page, or of an element in it (WinUI ActualTheme). */
export function actualTheme(element = document.documentElement) {
  const value = chosen(element.closest(`[${ATTRIBUTE}="light"], [${ATTRIBUTE}="dark"]`)?.getAttribute(ATTRIBUTE));
  return value === 'system' ? (systemDark().matches ? 'dark' : 'light') : value;
}

/** Call `listener` with `light` or `dark` when the theme of the page changes, by whatever cause. Returns what stops it. */
export function onThemeChange(listener) {
  let last = actualTheme();
  const check = () => {
    const now = actualTheme();
    if (now !== last) listener((last = now));
  };
  const system = systemDark();
  const page = new MutationObserver(check);
  page.observe(document.documentElement, { attributes: true, attributeFilter: [ATTRIBUTE] });
  system.addEventListener('change', check);
  return () => {
    page.disconnect();
    system.removeEventListener('change', check);
  };
}

/**
 * The remembered theme as a script for the page's `<head>`. It runs before the first paint, where a
 * module would be too late and the wrong theme would flash. It needs nothing, so a server can write it.
 */
export function themeScript({ key = THEME_KEY } = {}) {
  const name = JSON.stringify(key).replaceAll('<', '\\u003c');
  return `try{let t=localStorage.getItem(${name});if(t=="light"||t=="dark")document.documentElement.setAttribute("${ATTRIBUTE}",t)}catch{}`;
}
