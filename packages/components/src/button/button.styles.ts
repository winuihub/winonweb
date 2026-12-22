import { css } from 'lit';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultButtonStyle / AccentButtonStyle / SubtleButtonStyle (generic.xaml,
 * WinAppSDK WinUI 2.3.9). Each state sets the brushes the XAML VisualState sets:
 *
 *   ButtonBackground[PointerOver|Pressed|Disabled]  -> ControlFillColor{Default|Secondary|Tertiary|Disabled}
 *   ButtonForeground[...]                           -> TextFillColor{Primary|Primary|Secondary|Disabled}
 *   ButtonBorderBrush[...]                          -> ControlElevationBorder, ..., ControlStrokeColorDefault (pressed, disabled)
 *   AccentButtonBackground[...]                     -> AccentFillColor{Default|Secondary|Tertiary|Disabled}
 *   AccentButtonForeground[...]                     -> TextOnAccentFillColor{Primary|Primary|Secondary|Disabled}
 *   AccentButtonBorderBrush[...]                    -> AccentControlElevationBorder, ..., ControlFillColorTransparent (pressed, disabled)
 *   SubtleButtonBackground/BorderBrush[...]         -> SubtleFillColor{Transparent|Secondary|Tertiary|Transparent}
 *
 * Border edges: WinUI paints the elevation border with a 3px gradient brush; at 1px
 * thickness that is one edge in a second color, so the tokens split it per edge.
 *
 * BackgroundSizing: standard and subtle buttons use InnerBorderEdge (the fill stops at
 * the inside of the border: `background-clip: padding-box`), the accent button uses
 * OuterBorderEdge (the fill runs under its translucent border: `border-box`).
 *
 * BrushTransition Duration="0:0:0.083" animates the background only.
 *
 * `buttonBoxStyles` is the surface alone (box, padding, focus visual, icon and label),
 * painted from the `--_bg`, `--_fg`, `--_border-*` and `--_clip` variables. Other
 * ButtonBase controls (HyperlinkButton, ToggleButton) reuse it with their own brushes.
 */
export const buttonBoxStyles = css`
  :host {
    display: inline-block;
    vertical-align: middle;

    --_bg: var(--win-control-fill-color-default);
    --_fg: var(--win-text-fill-color-primary);
    --_border-top: var(--win-control-elevation-border-color-top);
    --_border-side: var(--win-control-elevation-border-color);
    --_border-bottom: var(--win-control-elevation-border-color-bottom);
    --_clip: padding-box;
  }

  .base {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--win-space-8);
    width: 100%;
    height: 100%;
    min-height: var(--win-control-min-height);
    padding: var(--win-button-padding);
    border: var(--win-stroke-width-default) solid;
    border-color: var(--_border-top) var(--_border-side) var(--_border-bottom);
    border-radius: ${strokedRadius('control')};
    background-color: var(--_bg);
    background-clip: var(--_clip);
    color: var(--_fg);
    font-size: var(--win-control-font-size);
    transition: background-color var(--win-duration-faster) var(--win-easing-linear);
  }

  /* The focus visual sits directly outside the button: FocusVisualMargin="-3". */
  .focus-ring {
    inset: calc(-1 * var(--win-stroke-width-default));
  }

  /* WinUI's 5,6 padding around a ~19px font line becomes the token's 5,5 around the
     body type's 20px line box: same 32px height, same ink position. */
  .label {
    min-width: 0;
  }
  .label:empty,
  .icon[hidden] {
    display: none;
  }

  .icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: var(--win-control-icon-size);
    line-height: 1;
  }
  ::slotted([slot='icon']) {
    width: var(--win-control-icon-size);
    height: var(--win-control-icon-size);
    font-size: var(--win-control-icon-size);
    line-height: 1;
    flex: none;
  }
`;

const buttonStateStyles = css`
  /* --- Standard -------------------------------------------------------------- */

  :host(:hover:not(:disabled)) {
    --_bg: var(--win-control-fill-color-secondary);
  }
  :host(:active:not(:disabled)),
  :host(:state(pressed):not(:disabled)) {
    --_bg: var(--win-control-fill-color-tertiary);
    --_fg: var(--win-text-fill-color-secondary);
    --_border-top: var(--win-control-stroke-color-default);
    --_border-side: var(--win-control-stroke-color-default);
    --_border-bottom: var(--win-control-stroke-color-default);
  }
  :host(:disabled) {
    --_bg: var(--win-control-fill-color-disabled);
    --_fg: var(--win-text-fill-color-disabled);
    --_border-top: var(--win-control-stroke-color-default);
    --_border-side: var(--win-control-stroke-color-default);
    --_border-bottom: var(--win-control-stroke-color-default);
  }

  /* --- Accent ---------------------------------------------------------------- */

  :host([appearance='accent']) {
    --_bg: var(--win-accent-fill-color-default);
    --_fg: var(--win-text-on-accent-fill-color-primary);
    --_border-top: var(--win-accent-control-elevation-border-color);
    --_border-side: var(--win-accent-control-elevation-border-color);
    --_border-bottom: var(--win-accent-control-elevation-border-color-bottom);
    --_clip: border-box;
  }
  :host([appearance='accent']:hover:not(:disabled)) {
    --_bg: var(--win-accent-fill-color-secondary);
  }
  :host([appearance='accent']:active:not(:disabled)),
  :host([appearance='accent']:state(pressed):not(:disabled)) {
    --_bg: var(--win-accent-fill-color-tertiary);
    --_fg: var(--win-text-on-accent-fill-color-secondary);
    --_border-top: var(--win-control-fill-color-transparent);
    --_border-side: var(--win-control-fill-color-transparent);
    --_border-bottom: var(--win-control-fill-color-transparent);
  }
  :host([appearance='accent']:disabled) {
    --_bg: var(--win-accent-fill-color-disabled);
    --_fg: var(--win-text-on-accent-fill-color-disabled);
    --_border-top: var(--win-control-fill-color-transparent);
    --_border-side: var(--win-control-fill-color-transparent);
    --_border-bottom: var(--win-control-fill-color-transparent);
  }

  /* --- Subtle: border and fill are the same brush in every state -------------- */

  :host([appearance='subtle']) {
    --_bg: var(--win-subtle-fill-color-transparent);
    --_border-top: var(--_bg);
    --_border-side: var(--_bg);
    --_border-bottom: var(--_bg);
  }
  :host([appearance='subtle']:hover:not(:disabled)) {
    --_bg: var(--win-subtle-fill-color-secondary);
  }
  :host([appearance='subtle']:active:not(:disabled)),
  :host([appearance='subtle']:state(pressed):not(:disabled)) {
    --_bg: var(--win-subtle-fill-color-tertiary);
    --_fg: var(--win-text-fill-color-secondary);
    --_border-top: var(--_bg);
    --_border-side: var(--_bg);
    --_border-bottom: var(--_bg);
  }
  :host([appearance='subtle']:disabled) {
    --_bg: var(--win-subtle-fill-color-transparent);
    --_border-top: var(--_bg);
    --_border-side: var(--_bg);
    --_border-bottom: var(--_bg);
  }

  /*
   * High contrast. WinUI's HighContrast dictionary inverts the button on hover and
   * press (Background HighlightText, Foreground/Border Highlight), which forced-colors
   * auto adjustment cannot express, so the button paints system colors itself.
   */
  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
    :host([appearance='subtle']) .base {
      --_border-top: transparent;
      --_border-side: transparent;
      --_border-bottom: transparent;
    }
    :host(:hover:not(:disabled)) .base {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host(:active:not(:disabled)) .base,
    :host(:state(pressed):not(:disabled)) .base {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_border-top: HighlightText;
      --_border-side: HighlightText;
      --_border-bottom: HighlightText;
    }
    :host([appearance='accent']) .base {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host([appearance='accent']:hover:not(:disabled)) .base {
      --_bg: ButtonText;
      --_fg: ButtonFace;
    }
    :host([appearance='accent']:active:not(:disabled)) .base,
    :host([appearance='accent']:state(pressed):not(:disabled)) .base {
      --_bg: ButtonFace;
      --_fg: Highlight;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host(:disabled) .base,
    :host([appearance]:disabled) .base {
      --_bg: ButtonFace;
      --_fg: GrayText;
      --_border-top: GrayText;
      --_border-side: GrayText;
      --_border-bottom: GrayText;
    }
  }
`;

export const buttonStyles = [buttonBoxStyles, buttonStateStyles];
