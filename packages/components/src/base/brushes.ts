import { unsafeCSS, type CSSResult } from 'lit';

/**
 * WinUI's lightweight styling: every brush of a control has a name, and an app may give it another
 * color for the whole app, a part of it or one control. Here the name is a custom property, WinUI's
 * key in the style of the tokens: `ButtonBackgroundPointerOver` is `--win-button-background-pointer-over`.
 *
 * As in WinUI each state has brushes of its own, so another color at rest does not change the one
 * under the pointer. High contrast does not use these names: its colors are the system's.
 *
 * `scripts/sort-manifest.mjs` lists the names of each control in custom-elements.json.
 */
export function brush(name: string, token: string): CSSResult {
  return unsafeCSS(named(name, token));
}

const named = (name: string, token: string): string => `var(--win-${name}, var(--win-${token}))`;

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
