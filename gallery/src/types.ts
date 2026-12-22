export type Value = string | number | boolean;

/** A setting beside an example. It is named after the variable the example's markup reads. */
export type Option = { name: string; label: string } & (
  | { type: 'boolean'; value: boolean }
  | { type: 'choice'; value: string; choices: Array<string | [value: string, label: string]> }
  | { type: 'number'; value: number; min?: number; max?: number; step?: number }
  | { type: 'text'; value: string }
);

/**
 * A live example. What is shown as its code is what runs: `html` is the example's markup, `css`
 * applies to it alone, and in `js` `document` finds elements of the example only.
 */
export interface Example {
  title: string;
  html: string | ((values: Record<string, any>) => string);
  css?: string;
  js?: string;
  options?: Option[];
}

export interface Control {
  /** Its address: `#/<id>`. */
  id: string;
  name: string;
  /** Codepoint of its card's icon. */
  glyph: number;
  /** One line, for cards and search results. */
  summary: string;
  /** What it is for, at the top of its page. */
  about: string;
  /** The elements on its API page. Without any, it has none. */
  tags: string[];
  /** The groups of theme resources to list on a page about design. */
  resources?: string[];
  /** Whether to list the controls that have names to restyle by. */
  restylable?: boolean;
  /** Whether to list the icons. */
  icons?: boolean;
  /** More words to find it by. */
  keywords?: string;
  isNew?: boolean;
  examples: Example[];
}

export interface Category {
  id: string;
  name: string;
  glyph: number;
  controls: Control[];
}

/** A character of the icon font. */
export const glyph = (code: number): string => String.fromCharCode(code);
