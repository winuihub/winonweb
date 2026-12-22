import { css } from 'lit';
import { ACCENT_CONTROL_ELEVATION, brushes, CONTROL_ELEVATION } from '../base/brushes.js';
import { buttonBoxStyles, buttonForcedColors, standardButtonStates } from '../button/button.styles.js';

/**
 * WinUI DefaultToggleButtonStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * Unchecked and Indeterminate look as Button does, each with brushes of its own
 * (ToggleButton{Background|Foreground|BorderBrush}[Indeterminate][PointerOver|Pressed|
 * Disabled]). Checked is the accent button:
 *
 *   Checked              AccentFillColorDefault   / TextOnAccentFillColorPrimary   / AccentControlElevationBorder
 *   CheckedPointerOver   AccentFillColorSecondary / TextOnAccentFillColorPrimary   / AccentControlElevationBorder
 *   CheckedPressed       AccentFillColorTertiary  / TextOnAccentFillColorSecondary / ControlFillColorTransparent
 *   CheckedDisabled      AccentFillColorDisabled  / TextOnAccentFillColorDisabled  / ControlFillColorTransparent
 *
 * ToggleButtonCheckedStateBackgroundSizing switches Checked, CheckedPointerOver and
 * CheckedPressed to OuterBorderEdge (`border-box`); CheckedDisabled keeps
 * InnerBorderEdge, so its grey fill sits 1px inside a transparent border (Gallery: the
 * outer pixel shows the page).
 */
const toggleButtonCheckedStyles = css`
  :host([indeterminate]) {
    ${brushes('toggle-button', 'indeterminate', 'control-fill-color-default', 'text-fill-color-primary', CONTROL_ELEVATION)}
  }
  :host([indeterminate]:hover:not(:disabled)) {
    ${brushes('toggle-button', 'indeterminate-pointer-over', 'control-fill-color-secondary', 'text-fill-color-primary', CONTROL_ELEVATION)}
  }
  :host([indeterminate]:active:not(:disabled)),
  :host([indeterminate]:state(pressed):not(:disabled)) {
    ${brushes('toggle-button', 'indeterminate-pressed', 'control-fill-color-tertiary', 'text-fill-color-secondary', 'control-stroke-color-default')}
  }
  :host([indeterminate]:disabled) {
    ${brushes('toggle-button', 'indeterminate-disabled', 'control-fill-color-disabled', 'text-fill-color-disabled', 'control-stroke-color-default')}
  }

  :host([checked]:not([indeterminate])) {
    ${brushes('toggle-button', 'checked', 'accent-fill-color-default', 'text-on-accent-fill-color-primary', ACCENT_CONTROL_ELEVATION)}
    --_clip: border-box;
  }
  :host([checked]:not([indeterminate]):hover:not(:disabled)) {
    ${brushes('toggle-button', 'checked-pointer-over', 'accent-fill-color-secondary', 'text-on-accent-fill-color-primary', ACCENT_CONTROL_ELEVATION)}
  }
  :host([checked]:not([indeterminate]):active:not(:disabled)),
  :host([checked]:not([indeterminate]):state(pressed):not(:disabled)) {
    ${brushes('toggle-button', 'checked-pressed', 'accent-fill-color-tertiary', 'text-on-accent-fill-color-secondary', 'control-fill-color-transparent')}
  }
  :host([checked]:not([indeterminate]):disabled) {
    ${brushes('toggle-button', 'checked-disabled', 'accent-fill-color-disabled', 'text-on-accent-fill-color-disabled', 'control-fill-color-transparent')}
    --_clip: padding-box;
  }

  /* High contrast: unchecked comes from the button rules; checked inverts like WinUI's HC dictionary. */
  @media (forced-colors: active) {
    :host([indeterminate]:hover:not(:disabled)) .base,
    :host([indeterminate]:active:not(:disabled)) .base,
    :host([indeterminate]:state(pressed):not(:disabled)) .base {
      --_bg: ButtonFace;
      --_fg: Highlight;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host([checked]:not([indeterminate])) .base {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_border-top: HighlightText;
      --_border-side: HighlightText;
      --_border-bottom: HighlightText;
    }
    :host([checked]:not([indeterminate]):hover:not(:disabled)) .base {
      --_bg: ButtonText;
      --_fg: ButtonFace;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
    :host([checked]:not([indeterminate]):active:not(:disabled)) .base,
    :host([checked]:not([indeterminate]):state(pressed):not(:disabled)) .base {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_border-top: HighlightText;
      --_border-side: HighlightText;
      --_border-bottom: HighlightText;
    }
    :host([checked]:not([indeterminate]):disabled) .base {
      --_bg: ButtonFace;
      --_fg: GrayText;
      --_border-top: GrayText;
      --_border-side: GrayText;
      --_border-bottom: GrayText;
    }
  }
`;

export const toggleButtonStyles = [
  buttonBoxStyles,
  standardButtonStates('toggle-button'),
  buttonForcedColors,
  toggleButtonCheckedStyles,
];
