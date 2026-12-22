import { css } from 'lit';
import { halfStrokeFill, strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultCheckBoxStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * Layout: RootGrid MinHeight 32 (CheckBoxHeight), MinWidth 120 (CheckBoxMinWidth);
 * column 0 is the 20x20 box (CheckBoxSize), vertically centered; column 1 is the
 * content with Margin = Padding = 8,5,0,0 (CheckBoxPadding), top-aligned, wrapping.
 *
 * NormalRectangle brushes per CombinedStates visual state:
 *   Unchecked  Fill ControlAltFillColor{Secondary|Tertiary|Quarternary|Disabled}
 *              Stroke ControlStrongStrokeColor{Default|Default|Disabled|Disabled}
 *   Checked / Indeterminate
 *              Fill = Stroke AccentFillColor{Default|Secondary|Tertiary}, disabled: Fill
 *              AccentFillColorDisabled, Stroke ControlStrongStrokeColorDisabled
 *   Glyph      TextOnAccentFillColor{Primary|Primary|Secondary|Disabled}
 *   Content    TextFillColorPrimary, disabled TextFillColorDisabled
 * (order: rest | pointer over | pressed | disabled)
 *
 * Sizes from the tokens package (CheckBoxMinWidth, CheckBoxPadding, CheckBoxGlyphSize); the
 * fallback literals are WinUI's values, kept so the element also renders without the tokens:
 *   --win-checkbox-min-width 120px, --win-checkbox-padding 5px 0 0 8px,
 *   --win-checkbox-glyph-size 12px.
 */
export const checkboxStyles = css`
  :host {
    display: inline-block;
    vertical-align: middle;
    min-width: var(--win-checkbox-min-width, 120px);

    --_fill: var(--win-control-alt-fill-color-secondary);
    --_stroke: var(--win-control-strong-stroke-color-default);
    --_glyph: var(--win-text-on-accent-fill-color-primary);
    --_fg: var(--win-text-fill-color-primary);
  }

  .base {
    position: relative;
    display: flex;
    min-height: var(--win-control-min-height);
    color: var(--_fg);
  }

  /* FocusVisualMargin -7,-3,-7,-3 (CheckBoxFocusVisualMargin); the ring adds 3px itself. */
  .focus-ring {
    inset: 0 calc(-1 * var(--win-space-4));
    border-radius: calc(var(--win-corner-radius-control) + 3px); /* FocusVisualMargin -7,-3 */
  }

  .box {
    position: relative;
    flex: none;
    align-self: center;
    width: var(--win-checkbox-size);
    height: var(--win-checkbox-size);
    border: var(--win-stroke-width-default) solid var(--_stroke);
    border-radius: ${strokedRadius('control')};
    background: ${halfStrokeFill('var(--_fill)')};
  }

  .glyph {
    position: absolute;
    inset: calc(-1 * var(--win-stroke-width-default));
    width: var(--win-checkbox-size);
    height: var(--win-checkbox-size);
    overflow: visible;
    fill: none;
    stroke: var(--_glyph);
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .check,
  .dash {
    visibility: hidden;
  }

  /* AnimatedAcceptVisualSource draws the check in, left to right, on checking only. */
  .check {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
  }
  :host([checked]:not([indeterminate])) .check {
    visibility: visible;
    stroke-dashoffset: 0;
    transition: stroke-dashoffset var(--win-duration-normal) var(--win-easing-fast-out-slow-in);
  }
  :host([indeterminate]) .dash {
    visibility: visible;
  }

  .label {
    min-width: 0;
    padding: var(--win-checkbox-padding, 5px 0 0 8px);
    /* A TextBlock's line, 18.62: see info-bar.styles.ts. WinUI draws a single line where
       a 20px one has it (capture app, lab_a_wrapped): it is centered in 20px under the padding. */
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-self: flex-start;
    min-height: 25px;
    line-height: var(--win-text-block-line-height, 1.330078);
    overflow-wrap: anywhere;
  }
  .label[hidden] {
    display: none;
  }

  /* --- Unchecked ------------------------------------------------------------- */

  :host(:hover:not(:disabled)) {
    --_fill: var(--win-control-alt-fill-color-tertiary);
  }
  :host(:active:not(:disabled)),
  :host(:state(pressed):not(:disabled)) {
    --_fill: var(--win-control-alt-fill-color-quarternary);
    --_stroke: var(--win-control-strong-stroke-color-disabled);
  }
  :host(:disabled) {
    --_fill: var(--win-control-alt-fill-color-disabled);
    --_stroke: var(--win-control-strong-stroke-color-disabled);
    --_fg: var(--win-text-fill-color-disabled);
  }

  /* --- Checked and indeterminate --------------------------------------------- */

  :host([checked]),
  :host([indeterminate]) {
    --_fill: var(--win-accent-fill-color-default);
    --_stroke: var(--_fill);
  }
  :host([checked]:hover:not(:disabled)),
  :host([indeterminate]:hover:not(:disabled)) {
    --_fill: var(--win-accent-fill-color-secondary);
  }
  :host([checked]:active:not(:disabled)),
  :host([checked]:state(pressed):not(:disabled)),
  :host([indeterminate]:active:not(:disabled)),
  :host([indeterminate]:state(pressed):not(:disabled)) {
    --_fill: var(--win-accent-fill-color-tertiary);
    --_stroke: var(--_fill);
    --_glyph: var(--win-text-on-accent-fill-color-secondary);
  }
  :host([checked]:disabled),
  :host([indeterminate]:disabled) {
    --_fill: var(--win-accent-fill-color-disabled);
    --_stroke: var(--win-control-strong-stroke-color-disabled);
    --_glyph: var(--win-text-on-accent-fill-color-disabled);
  }

  /*
   * High contrast: WinUI's HighContrast brushes fill a checked box with Highlight and
   * draw the glyph in HighlightText. Only the box opts out of forced colors; the
   * label keeps the UA's mapping.
   */
  @media (forced-colors: active) {
    .box {
      forced-color-adjust: none;
      --_fill: ButtonFace;
      --_stroke: ButtonText;
    }
    :host(:hover:not(:disabled)) .box {
      --_fill: HighlightText;
      --_stroke: Highlight;
    }
    :host(:active:not(:disabled)) .box,
    :host(:state(pressed):not(:disabled)) .box {
      --_fill: Highlight;
      --_stroke: Highlight;
    }
    :host([checked]) .box,
    :host([indeterminate]) .box {
      --_fill: Highlight;
      --_stroke: Highlight;
      --_glyph: HighlightText;
    }
    :host([checked]:hover:not(:disabled)) .box,
    :host([indeterminate]:hover:not(:disabled)) .box {
      --_fill: ButtonText;
      --_stroke: Highlight;
      --_glyph: ButtonFace;
    }
    :host([checked]:active:not(:disabled)) .box,
    :host([checked]:state(pressed):not(:disabled)) .box,
    :host([indeterminate]:active:not(:disabled)) .box,
    :host([indeterminate]:state(pressed):not(:disabled)) .box {
      --_fill: ButtonFace;
      --_stroke: Highlight;
      --_glyph: ButtonText;
    }
    :host(:disabled) .box {
      --_fill: Canvas;
      --_stroke: GrayText;
      --_glyph: GrayText;
    }
    :host([checked]:disabled) .box,
    :host([indeterminate]:disabled) .box {
      --_fill: GrayText;
      --_stroke: GrayText;
      --_glyph: Canvas;
    }
  }
`;
