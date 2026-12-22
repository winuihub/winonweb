import { css, unsafeCSS } from 'lit';
import { splitButtonStyles } from '../split-button/split-button.styles.js';

/** When a half shows hover and press of its own, as in split-button.styles.ts. */
const perHalf = unsafeCSS(':not(:disabled):not(:state(open)):not(:state(dismissing)):not(:state(touch))');

/**
 * WinUI ToggleSplitButton: SplitButtonStyle with its Checked states (generic.xaml, WinAppSDK
 * WinUI 2.3.9). Unchecked and disabled, checked or not, are the SplitButton's own rules.
 *
 *   Checked                both halves AccentFillColorDefault / TextOnAccentFillColorPrimary /
 *                          AccentControlElevationBorder, divider ControlStrokeColorOnAccentTertiary
 *   ...PointerOver         that half AccentFillColorSecondary
 *   ...Pressed             that half AccentFillColorTertiary / TextOnAccentFillColorSecondary; the
 *                          border stays, unlike the unchecked button's
 *   CheckedFlyoutOpen,     both halves as pressed, with a transparent border
 *   CheckedTouchPressed
 */
const checkedStyles = css`
  :host([checked]:not(:disabled)) :is(.primary, .secondary) {
    --_bg: var(--win-accent-fill-color-default);
    --_fg: var(--win-text-on-accent-fill-color-primary);
    --_border-top: var(--win-accent-control-elevation-border-color);
    --_border-side: var(--win-accent-control-elevation-border-color);
    --_border-bottom: var(--win-accent-control-elevation-border-color-bottom);
    --_divider: var(--win-control-stroke-color-on-accent-tertiary);
  }

  :host([checked]${perHalf}) :is(.primary, .secondary):hover {
    --_bg: var(--win-accent-fill-color-secondary);
    --_fg: var(--win-text-on-accent-fill-color-primary);
  }
  :host([checked]${perHalf}) :is(.primary, .secondary):active {
    --_bg: var(--win-accent-fill-color-tertiary);
    --_fg: var(--win-text-on-accent-fill-color-secondary);
    --_border-top: var(--win-accent-control-elevation-border-color);
    --_border-side: var(--win-accent-control-elevation-border-color);
    --_border-bottom: var(--win-accent-control-elevation-border-color-bottom);
  }

  :host([checked]:state(open):not(:disabled)) :is(.primary, .secondary),
  :host([checked]:state(pressed):not(:disabled)) :is(.primary, .secondary),
  :host([checked]:state(touch-pressed):not(:disabled)) :is(.primary, .secondary) {
    --_bg: var(--win-accent-fill-color-tertiary);
    --_fg: var(--win-text-on-accent-fill-color-secondary);
    --_border-top: var(--win-control-fill-color-transparent);
    --_border-side: var(--win-control-fill-color-transparent);
    --_border-bottom: var(--win-control-fill-color-transparent);
  }

  @media (forced-colors: active) {
    :host([checked]:not(:disabled)) :is(.primary, .secondary) {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
      --_divider: HighlightText;
    }
    :host([checked]${perHalf}) :is(.primary, .secondary):hover {
      --_bg: ButtonText;
      --_fg: ButtonFace;
    }
    :host([checked]${perHalf}) :is(.primary, .secondary):active,
    :host([checked]:state(open):not(:disabled)) :is(.primary, .secondary),
    :host([checked]:state(pressed):not(:disabled)) :is(.primary, .secondary),
    :host([checked]:state(touch-pressed):not(:disabled)) :is(.primary, .secondary) {
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
  }
`;

export const toggleSplitButtonStyles = [splitButtonStyles, checkedStyles];
