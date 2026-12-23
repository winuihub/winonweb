import { css, unsafeCSS, type CSSResult } from 'lit';

/**
 * Host defaults every control shares: the WinUI body font and primary text color from
 * the tokens, border-box sizing, and `[hidden]` support.
 *
 * The host is the focusable element. Page-level focus styles (for example the tokens
 * package's base.css, which outlines every `:focus-visible`) would otherwise draw a
 * second ring around the host, so the host outline is suppressed here and each control
 * draws WinUI's focus visual itself (see `focusRingStyles`). `!important` is what lets
 * a shadow-tree rule win over a page rule on the host element.
 */
export const hostStyles = css`
  :host {
    box-sizing: border-box;
    font: var(--win-type-body);
    color: var(--win-text-fill-color-primary);
    -webkit-tap-highlight-color: transparent;
    -webkit-user-select: none;
    user-select: none;
    cursor: default;
  }
  :host(:focus),
  :host(:focus-visible) {
    outline: none !important;
  }
  :host([hidden]) {
    display: none !important;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

/**
 * WinUI's focus visual (FrameworkElement.FocusVisual*): a 1px inner and 2px outer ring
 * drawn outside the focus target. Put `<span class="focus-ring"></span>` inside a
 * positioned element and size it to the control's focus rect; WinUI's
 * `FocusVisualMargin` minus the ring's own 3px is the inset to use.
 *
 * The two strokes must not overlap: the inner one is translucent and WinUI blends it
 * with what lies under it (Gallery: 253 over a 249 menu, 13 over a 43 dialog), so it is
 * a 1px spread shadow and the outer one an outline 1px out. The outline also survives
 * forced colors, which drop box-shadow; the UA paints it in a system color.
 *
 * Corners: the outer stroke's centre line has the control's CornerRadius plus the average
 * of its FocusVisualMargin (Gallery: Button 4 + 3, CheckBox 4 + 5, MenuFlyoutItem 4 + 0).
 * That line is 2px outside this element, so its own radius is 2px less. The default
 * suits a 3px margin; a control with another FocusVisualMargin sets its own.
 */
export const focusRingStyles = css`
  .focus-ring {
    position: absolute;
    pointer-events: none;
    border-radius: calc(var(--win-corner-radius-control) + 1px);
  }
  :host(:focus-visible) .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }
`;

/**
 * Reduced motion. The duration tokens already collapse to 0ms under
 * `prefers-reduced-motion: reduce`; this also covers literal durations and keeps the
 * controls still when a page overrides the duration tokens.
 */
export const reducedMotionStyles = css`
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      transition-duration: 0s !important;
      animation-duration: 0s !important;
    }
  }
`;

/**
 * A `transition` value built from the motion tokens: `transition(['background-color'],
 * 'faster', 'linear')`. Durations are tokens, so they follow reduced motion.
 */
export function transition(
  properties: readonly string[],
  duration: 'faster' | 'fast' | 'normal' = 'fast',
  easing: 'fast-out-slow-in' | 'slow-out-fast-in' | 'linear' = 'fast-out-slow-in',
): CSSResult {
  return unsafeCSS(
    properties.map((p) => `${p} var(--win-duration-${duration}) var(--win-easing-${easing})`).join(', '),
  );
}

/**
 * The outer corner radius of a surface with a border. WinUI centres CornerRadius (and a
 * Rectangle's RadiusX) on the stroke, so the outside is half a stroke rounder than the
 * token and the inside half a stroke tighter: 4.5 and 3.5 for ControlCornerRadius 4. CSS
 * measures `border-radius` at the outside. Fitted against the Gallery at 200% on every
 * control whose border is visible there. A radius token of 0 stays square.
 *
 * Surfaces without a border have the token's own radius.
 */
export function strokedRadius(token: 'control' | 'overlay'): CSSResult {
  const radius = `var(--win-corner-radius-${token})`;
  return unsafeCSS(`calc(${radius} + min(${radius}, var(--win-stroke-width-default) / 2))`);
}

/**
 * The border of a menu or list, as a ring outside it, and the flyout shadow (--win-elevation-flyout) of the
 * whole. A CSS shadow is not drawn under its own box, so a real border, translucent as WinUI's is, would let
 * the page show through and not the shadow. The popup needs a margin as wide as the ring, `--_border`, and
 * `border-radius: innerRadius('overlay')`.
 */
export function popupRing(border: CSSResult): CSSResult {
  return unsafeCSS(`0 0 0 var(--_border) ${border}, 0 8px 10px var(--_border) var(--win-shadow-color-flyout)`);
}

/** The corner radius inside a border: WinUI centres CornerRadius on the stroke (see `strokedRadius`). */
export function innerRadius(token: 'control' | 'overlay'): CSSResult {
  return unsafeCSS(`max(0px, var(--win-corner-radius-${token}) - var(--win-stroke-width-default) / 2)`);
}

/**
 * The fill of a XAML `Rectangle` with a stroke. A Shape's fill runs to the stroke's
 * centerline, so half of the stroke composites over the fill (measured in the Gallery
 * at 200%: the inner stroke pixel is the stroke over the fill). Neither
 * `background-clip` value does that: padding-box leaves a light seam inside rounded
 * corners, border-box doubles the overlap. A single-color gradient layer inset by half
 * the stroke does. Use as the `background` shorthand of an element with a 1px border.
 */
export function halfStrokeFill(color: string): CSSResult {
  return unsafeCSS(
    `linear-gradient(${color}, ${color}) center / calc(100% - var(--win-stroke-width-default)) ` +
      `calc(100% - var(--win-stroke-width-default)) no-repeat border-box border-box`,
  );
}

/**
 * `halfStrokeFill` for a XAML `Ellipse` (an element with `border-radius: 50%`).
 *
 * The rectangular layer relies on the rounded border-box clip, and Chromium (Edge 2x,
 * measured) skips that clip for an inset image on a 12px circle: the radio dot drew
 * with square corners. A radial gradient is round by itself. Its edge sits half a pixel
 * inside the inset layer's, under the stroke, so it reads the same.
 */
export function halfStrokeFillEllipse(color: string): CSSResult {
  return unsafeCSS(
    `radial-gradient(closest-side, ${color} calc(100% - 0.5px), transparent 100%) center / ` +
      `calc(100% - var(--win-stroke-width-default)) calc(100% - var(--win-stroke-width-default)) ` +
      `no-repeat border-box border-box`,
  );
}

/** Everything a control starts from. */
export const baseStyles = [hostStyles, focusRingStyles, reducedMotionStyles];
