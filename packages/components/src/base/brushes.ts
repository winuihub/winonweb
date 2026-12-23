import { unsafeCSS, type CSSResult } from 'lit';

/**
 * WinUI's lightweight styling: every brush of a control has a name, and an app may give it another
 * color for the whole app, a part of it or one control. Here the name is a custom property, WinUI's
 * key in the style of the tokens: `ButtonBackgroundPointerOver` is `--win-button-background-pointer-over`.
 *
 * As in WinUI each state has brushes of its own, so another color at rest does not change the one
 * under the pointer. High contrast does not use these names: its colors are the system's, and
 * `systemColorsOnly` sees to that for every control.
 *
 * `scripts/sort-manifest.mjs` lists the names of each control in custom-elements.json.
 */
export function brush(name: string, token: string): CSSResult {
  return unsafeCSS(named(name, token));
}

const named = (name: string, token: string): string => `var(--win-${name}, var(--win-${token}))`;

/** `var(--win-name, fallback)`. The tokens that are colors, as `--win-control-fill-color-default`, are no names. */
const NAMES = /var\((--win-[\w-]*(?:background|foreground|brush|highlight-color|fill|stroke|chevron|separator|top-overlay)(?!-color-)[\w-]*),/g;

/**
 * Takes the names that `css` uses away in high contrast, whoever set them and wherever: an important rule
 * of a control wins over all of the page's. What is left are the tokens, which are the system's colors there.
 */
export function systemColorsOnly(css: string): CSSResult | undefined {
  const names = new Set([...css.matchAll(NAMES)].map((match) => match[1]));
  if (!names.size) return undefined;
  return unsafeCSS(`@media (forced-colors: active) {\n  :host {\n    ${[...names].map((name) => `${name}: initial !important;`).join('\n    ')}\n  }\n}`);
}

/** The colors of a border, from the top: one, or one for each edge of WinUI's gradient. */
export type BorderBrush = string | readonly [top: string, sides: string, bottom: string];

/** ControlElevationBorderBrush */
export const CONTROL_ELEVATION: BorderBrush = [
  'control-elevation-border-color-top',
  'control-elevation-border-color',
  'control-elevation-border-color-bottom',
];
/** AccentControlElevationBorderBrush */
export const ACCENT_CONTROL_ELEVATION: BorderBrush = [
  'accent-control-elevation-border-color',
  'accent-control-elevation-border-color',
  'accent-control-elevation-border-color-bottom',
];

/** The value of `border-color` for a border of one brush. */
export function edges(name: string, border: BorderBrush): CSSResult {
  const [top, sides, bottom] = typeof border === 'string' ? [border, border, border] : border;
  return unsafeCSS(`${named(name, top)} ${named(name, sides)} ${named(name, bottom)}`);
}

/**
 * A brush in the four states: WinUI's name for it at rest, and its token at rest, under the pointer,
 * pressed and disabled. One token is for all four. Leave out ('') a state in which WinUI does not
 * change the brush: it stays the one at rest, by that name. Where the state is not at the end of
 * WinUI's name, `*` is its place: `expander-chevron*-background`.
 */
export type StateBrush = readonly [name: string, rest: BorderBrush, pointerOver?: BorderBrush, pressed?: BorderBrush, disabled?: BorderBrush];
const STATES = ['', '-pointer-over', '-pressed', '-disabled'];

/**
 * Rules that set variables in the four states: `selectors` has one for each, and `variables` what each
 * variable is. `--_border` stands for `--_border-top`, `--_border-side` and `--_border-bottom`.
 */
export function states(selectors: readonly string[], variables: Record<string, StateBrush>): CSSResult {
  const rules = selectors.map((selector, i) => {
    const inState = (name: string): string => (name.includes('*') ? name.replace('*', STATES[i]!) : name + STATES[i]);
    const lines = Object.entries(variables).flatMap(([variable, [name, ...tokens]]) => {
      const token = tokens.length === 1 ? tokens[0] : tokens[i];
      if (!token) return [];
      if (variable !== '--_border') return `${variable}: ${named(inState(name), token as string)};`;
      const colors = typeof token === 'string' ? [token, token, token] : token;
      return ['top', 'side', 'bottom'].map((side, n) => `--_border-${side}: ${named(inState(name), colors[n]!)};`);
    });
    return lines.length ? `${selector} {\n    ${lines.join('\n    ')}\n  }` : '';
  });
  return unsafeCSS(rules.filter(Boolean).join('\n  '));
}

/** The four states of a control that is focusable itself; `on` narrows them, as `[checked]` does. */
export const hostStates = (on = ''): readonly string[] => [
  `:host${on && `(${on})`}`,
  `:host(${on}:hover:not(:disabled))`,
  `:host(${on}:active:not(:disabled)), :host(${on}:state(pressed):not(:disabled))`,
  `:host(${on}:disabled)`,
];

/**
 * All that a button paints in one state: `brushes('button', 'pressed', ...)` has the names
 * ButtonBackgroundPressed, ButtonForegroundPressed and ButtonBorderBrushPressed.
 */
export function brushes(control: string, state: string, background: string, foreground: string, border: BorderBrush): CSSResult {
  const name = (brush: string) => `${control}-${brush}${state && `-${state}`}`;
  const [top, sides, bottom] = typeof border === 'string' ? [border, border, border] : border;
  return unsafeCSS(`
    --_bg: ${named(name('background'), background)};
    --_fg: ${named(name('foreground'), foreground)};
    --_border-top: ${named(name('border-brush'), top)};
    --_border-side: ${named(name('border-brush'), sides)};
    --_border-bottom: ${named(name('border-brush'), bottom)};`);
}
