/** What a person picks: `system` follows the system's setting. */
export type Theme = 'light' | 'dark' | 'system';
/** What a page then has. */
export type ActualTheme = 'light' | 'dark';

export interface ThemeOptions {
  /** Where the choice is kept in `localStorage`. Defaults to `win-theme`. */
  key?: string;
}

/** Where the choice is kept in `localStorage`, unless you give a `key` of your own. */
export declare const THEME_KEY: 'win-theme';

/** The remembered choice: `light`, `dark` or `system`. */
export declare function savedTheme(options?: ThemeOptions): Theme;

/** Set the theme of the page and remember it. `system` follows the system again. */
export declare function applyTheme(theme: Theme, options?: ThemeOptions): void;

/** The theme in effect: of the page, or of an element in it (WinUI ActualTheme). */
export declare function actualTheme(element?: Element): ActualTheme;

/** Call `listener` when the theme of the page changes, by whatever cause. Returns what stops it. */
export declare function onThemeChange(listener: (theme: ActualTheme) => void): () => void;

/** The remembered theme as a script for the page's `<head>`, so that the wrong one does not flash. */
export declare function themeScript(options?: ThemeOptions): string;
