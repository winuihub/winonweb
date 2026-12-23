import { css } from 'lit';
import { brush, hostStates, states } from '../base/brushes.js';
import { halfStrokeFillEllipse } from '../base/styles.js';

/**
 * WinUI DefaultRadioButtonStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * Layout: a 20px column for the ring, vertically centered in a 32px-tall cell at the
 * top (so the ring stays on the first line of a wrapping label), then the content with
 * Margin = Padding = 8,6,0,0. MinWidth 120, FocusVisualMargin -7,-3,-7,-3.
 *
 * Parts and brushes (rest | pointer over | pressed | disabled):
 *   Ring (OuterEllipse, 20px, 1px stroke)
 *     unchecked  Fill ControlAltFillColor{Secondary|Tertiary|Quarternary|Disabled}
 *                Stroke ControlStrongStrokeColor{Default|Default|Disabled|Disabled}
 *     checked    Fill = Stroke AccentFillColor{Default|Secondary|Tertiary|Disabled}
 *   Dot (CheckGlyph): TextOnAccentFillColorPrimary in every state, stroked with the
 *     accent elevation border (darker bottom edge). Its size animates: 12 at rest, 14 on
 *     PointerOver (250ms), 10 on Pressed (250ms), 14 when Disabled (167ms); returning to
 *     Normal has no animation, so it snaps back.
 *   Pressed dot (PressedCheckGlyph): while an unchecked option is pressed, a dot of the
 *     same fill appears and grows from 4 to 10 over 167ms.
 *
 * The ring and dot are XAML Ellipses: the fill runs to the stroke's centerline, which
 * `halfStrokeFillEllipse` reproduces.
 */
export const radioButtonStyles = css`
  :host {
    display: inline-block;
    vertical-align: middle;
    min-width: 120px;

    --_dot-stroke: var(--win-accent-control-elevation-border-color);
    --_dot-stroke-bottom: var(--win-accent-control-elevation-border-color-bottom);
  }

  .base {
    position: relative;
    display: flex;
    align-items: flex-start;
    min-height: var(--win-control-min-height);
    background-color: var(--_base-bg);
    color: var(--_fg);
  }

  /* FocusVisualMargin -7,-3,-7,-3; the ring adds 3px itself. */
  .focus-ring {
    inset: 0 calc(-1 * var(--win-space-4));
    border-radius: calc(var(--win-corner-radius-control) + 3px); /* FocusVisualMargin -7,-3 */
  }

  .ring {
    position: relative;
    flex: none;
    width: 20px;
    height: 20px;
    margin-block: calc((var(--win-control-min-height) - 20px) / 2);
    border: var(--win-stroke-width-default) solid var(--_stroke);
    border-radius: 50%;
    background: ${halfStrokeFillEllipse('var(--_fill)')};
  }

  .dot,
  .pressed-dot {
    position: absolute;
    top: 50%;
    left: 50%;
    border-radius: 50%;
    translate: -50% -50%;
    opacity: 0;
  }

  .dot {
    width: 12px;
    height: 12px;
    border: var(--win-stroke-width-default) solid;
    border-color: var(--_dot-stroke) var(--_dot-stroke) var(--_dot-stroke-bottom);
    background: ${halfStrokeFillEllipse('var(--_dot)')};
  }

  .pressed-dot {
    width: 4px;
    height: 4px;
    background: var(--_dot);
  }

  .label {
    min-width: 0;
    padding-top: 6px;
    padding-inline-start: 8px;
    /* A TextBlock's line, 18.62: see info-bar.styles.ts. WinUI draws a single line where
       a 20px one has it (capture app, lab_a_wrapped): it is centered in 20px under the padding. */
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-self: flex-start;
    min-height: 26px;
    line-height: var(--win-text-block-line-height, 1.330078);
    overflow-wrap: anywhere;
  }
  .label[hidden] {
    display: none;
  }

  /* --- States ---------------------------------------------------------------- */

  ${states(hostStates(), {
    '--_base-bg': ['radio-button-background', 'control-fill-color-transparent'],
    '--_fg': ['radio-button-foreground', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-disabled'],
    '--_dot': ['radio-button-check-glyph-fill', 'text-on-accent-fill-color-primary'],
    '--_fill': [
      'radio-button-outer-ellipse-fill',
      'control-alt-fill-color-secondary',
      'control-alt-fill-color-tertiary',
      'control-alt-fill-color-quarternary',
      'control-alt-fill-color-disabled',
    ],
    '--_stroke': [
      'radio-button-outer-ellipse-stroke',
      'control-strong-stroke-color-default',
      'control-strong-stroke-color-default',
      'control-strong-stroke-color-disabled',
      'control-strong-stroke-color-disabled',
    ],
  })}
  ${states(hostStates('[checked]'), {
    '--_fill': [
      'radio-button-outer-ellipse-checked-fill',
      'accent-fill-color-default',
      'accent-fill-color-secondary',
      'accent-fill-color-tertiary',
      'accent-fill-color-disabled',
    ],
    '--_stroke': [
      'radio-button-outer-ellipse-checked-stroke',
      'accent-fill-color-default',
      'accent-fill-color-secondary',
      'accent-fill-color-tertiary',
      'accent-fill-color-disabled',
    ],
  })}
  :host(:not([checked]):active:not(:disabled)) .pressed-dot,
  :host(:not([checked]):state(pressed):not(:disabled)) .pressed-dot {
    opacity: 1;
    width: 10px;
    height: 10px;
    transition:
      width var(--win-duration-fast) var(--win-easing-fast-out-slow-in),
      height var(--win-duration-fast) var(--win-easing-fast-out-slow-in);
  }
  :host([checked]) .dot {
    opacity: 1;
  }

  /* Dot size per CommonStates; no transition back to Normal. */
  :host(:hover:not(:disabled)) .dot {
    width: 14px;
    height: 14px;
    transition:
      width var(--win-duration-normal) var(--win-easing-fast-out-slow-in),
      height var(--win-duration-normal) var(--win-easing-fast-out-slow-in);
  }
  :host(:active:not(:disabled)) .dot,
  :host(:state(pressed):not(:disabled)) .dot {
    width: 10px;
    height: 10px;
    transition:
      width var(--win-duration-normal) var(--win-easing-fast-out-slow-in),
      height var(--win-duration-normal) var(--win-easing-fast-out-slow-in);
  }
  :host(:disabled) .dot {
    width: 14px;
    height: 14px;
    transition:
      width var(--win-duration-fast) var(--win-easing-fast-out-slow-in),
      height var(--win-duration-fast) var(--win-easing-fast-out-slow-in);
  }

  /*
   * High contrast: WinUI's HighContrast dictionary (ring ButtonText on ButtonFace;
   * checked: Highlight ring around a HighlightText fill with a Highlight dot).
   */
  @media (forced-colors: active) {
    .ring {
      forced-color-adjust: none;
      --_fill: ButtonFace;
      --_stroke: ButtonText;
      --_dot: Highlight;
      --_dot-stroke: transparent;
      --_dot-stroke-bottom: transparent;
    }
    :host(:hover:not(:disabled)) .ring {
      --_fill: HighlightText;
      --_stroke: Highlight;
      --_dot: ButtonText;
    }
    :host(:active:not(:disabled)) .ring,
    :host(:state(pressed):not(:disabled)) .ring {
      --_fill: HighlightText;
      --_stroke: HighlightText;
      --_dot: ButtonText;
    }
    :host([checked]) .ring {
      --_fill: HighlightText;
      --_stroke: Highlight;
    }
    :host([checked]:hover:not(:disabled)) .ring {
      --_fill: ButtonFace;
      --_stroke: ButtonText;
    }
    :host([checked]:active:not(:disabled)) .ring,
    :host([checked]:state(pressed):not(:disabled)) .ring {
      --_fill: ButtonFace;
      --_stroke: ButtonFace;
    }
    :host(:disabled) .ring,
    :host([checked]:disabled) .ring {
      --_fill: Canvas;
      --_stroke: GrayText;
      --_dot: GrayText;
    }
  }
`;

/**
 * WinUI RadioButtons (DefaultRadioButtonsStyle): a header (RadioButtonsHeaderForeground =
 * TextFillColorPrimary) with RadioButtonsTopHeaderMargin 0,0,0,8, then the items in a ColumnMajorUniformToLargestGridLayout: MaxColumns
 * columns of equal width (the widest item), filled top to bottom, with
 * RadioButtonsColumnSpacing 7 and RadioButtonsRowSpacing 8.
 */
export const radioGroupStyles = css`
  :host {
    display: block;
  }

  /* RadioButtonsTopHeaderMargin 0,0,0,8 under WinUI's 19px header line; the CSS line is
     20px, so 7px keeps the options where WinUI puts them (the line-box rule). */
  .header {
    margin: 0 0 calc(var(--win-space-8) - 1px);
    color: ${brush('radio-buttons-header-foreground', 'text-fill-color-primary')};
  }
  .header[hidden] {
    display: none;
  }
  /* RadioButtonsHeaderForegroundDisabled, when the group sits in a disabled <fieldset>. */
  :host(:state(disabled)) .header {
    color: ${brush('radio-buttons-header-foreground-disabled', 'text-fill-color-disabled')};
  }

  /* With an indefinite width, 1fr columns all resolve to the widest item: uniform to largest. */
  .items {
    display: grid;
    width: max-content;
    max-width: 100%;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    grid-template-rows: repeat(var(--_rows, 1), auto);
    column-gap: 7px;
    row-gap: var(--win-space-8);
  }
`;
