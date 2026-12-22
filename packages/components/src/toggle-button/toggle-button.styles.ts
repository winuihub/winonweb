import { css } from 'lit';
import { buttonStyles } from '../button/button.styles.js';

/**
 * WinUI DefaultToggleButtonStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * Unchecked and Indeterminate use the Button brushes (ToggleButton{Background|Foreground|
 * BorderBrush}[PointerOver|Pressed|Disabled] resolve to the same keys), so the standard
 * button rules apply as they are. Checked is the accent button:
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
  :host([checked]:not([indeterminate])) {
    --_bg: var(--win-accent-fill-color-default);
    --_fg: var(--win-text-on-accent-fill-color-primary);
    --_border-top: var(--win-accent-control-elevation-border-color);
    --_border-side: var(--win-accent-control-elevation-border-color);
    --_border-bottom: var(--win-accent-control-elevation-border-color-bottom);
    --_clip: border-box;
  }
  :host([checked]:not([indeterminate]):hover:not(:disabled)) {
    --_bg: var(--win-accent-fill-color-secondary);
  }
  :host([checked]:not([indeterminate]):active:not(:disabled)),
  :host([checked]:not([indeterminate]):state(pressed):not(:disabled)) {
    --_bg: var(--win-accent-fill-color-tertiary);
    --_fg: var(--win-text-on-accent-fill-color-secondary);
    --_border-top: var(--win-control-fill-color-transparent);
    --_border-side: var(--win-control-fill-color-transparent);
    --_border-bottom: var(--win-control-fill-color-transparent);
  }
  :host([checked]:not([indeterminate]):disabled) {
    --_bg: var(--win-accent-fill-color-disabled);
    --_fg: var(--win-text-on-accent-fill-color-disabled);
    --_border-top: var(--win-control-fill-color-transparent);
    --_border-side: var(--win-control-fill-color-transparent);
    --_border-bottom: var(--win-control-fill-color-transparent);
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

export const toggleButtonStyles = [buttonStyles, toggleButtonCheckedStyles];
