export interface AccentPalette {
  light3: string;
  light2: string;
  light1: string;
  base: string;
  dark1: string;
  dark2: string;
  dark3: string;
}

/** Windows 11 default accent palette. */
export declare const DEFAULT_ACCENT: Readonly<AccentPalette>;

/** Build a Windows-style 7-step accent palette from one hex color. */
export declare function accentPalette(base: string): AccentPalette;

export interface AccentOptions {
  /** Element to apply to. Defaults to `document.documentElement`. */
  target?: HTMLElement;
  /** CSS custom property prefix. Defaults to `win`. */
  prefix?: string;
}

/** Apply an accent (hex color or full palette) to the page or a subtree. */
export declare function applyAccent(accent: string | Partial<AccentPalette>, options?: AccentOptions): Partial<AccentPalette>;

/** Remove an accent set by `applyAccent`. */
export declare function clearAccent(options?: AccentOptions): void;

/** The OS accent color via CSS `AccentColor`, or null where the browser hides it. */
export declare function systemAccentColor(): string | null;
