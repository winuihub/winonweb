import { css } from 'lit';
import { brush, brushes, CONTROL_ELEVATION } from '../base/brushes.js';
import { buttonBoxStyles } from '../button/button.styles.js';

/**
 * WinUI DefaultDropDownButtonStyle (generic.xaml, WinAppSDK WinUI 2.3.9): the Button
 * surface with a second, Auto-width column for a 12x12 chevron 8 DIP after the content.
 *
 *   RootGrid columns *, Auto          -> .content (centred) and .chevron
 *   ChevronIcon Margin 8,0,0,0, 12x12 -> margin-inline-start 8, a 12px box
 *   DropDownButtonForegroundSecondary -> TextFillColorSecondary at rest,
 *                                        TextFillColorTertiary over and pressed
 *
 * The surface brushes are the Button's (ButtonBackground..., ButtonForeground...,
 * ButtonBorderBrush...), painted through `buttonBoxStyles`' variables.
 *
 * While the menu is open the button shows its rest state: WinUI's light-dismiss layer
 * takes the pointer, so the button never sees it over the menu (or over itself). Here
 * the menu is a child of the button, so `:hover` and `:active` would otherwise match
 * whenever the pointer is over the menu.
 */
export const dropDownButtonStyles = css`
  :host {
    ${brushes('button', '', 'control-fill-color-default', 'text-fill-color-primary', CONTROL_ELEVATION)}
    --_chevron: ${brush('drop-down-button-foreground-secondary', 'text-fill-color-secondary')};
  }

  /*
   * WinUI's content row is as tall as its tallest child: 19 for a TextBlock line, 20 for
   * a FontIcon (Gallery: 32 and 33 tall). So the padding is ButtonPadding's own 5 / 6,
   * and the label's 20px text line counts as 19 (its last DIP overlaps the bottom
   * padding, leaving the text where Button draws it); element content such as an icon
   * gets that DIP back and counts at its full height. The chevron carries its own 8 DIP
   * margin, so the surface's gap is not used.
   */
  .base {
    outline: none;
  }
  .base:focus-visible > .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  .base {
    gap: 0;
    padding-bottom: 6px;
  }
  .label {
    margin-bottom: -1px;
  }
  .label ::slotted(*) {
    margin-bottom: 1px;
  }

  .content {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--win-space-8);
  }

  .chevron {
    flex: none;
    display: block;
    width: 12px;
    height: 12px;
    margin-inline-start: var(--win-space-8);
    color: var(--_chevron);
    overflow: visible;
  }

  /* --- States ------------------------------------------------------------------ */

  :host(:hover:not(:disabled):not(:state(open)):not(:state(dismissing))) {
    ${brushes('button', 'pointer-over', 'control-fill-color-secondary', 'text-fill-color-primary', CONTROL_ELEVATION)}
    --_chevron: ${brush('drop-down-button-foreground-secondary-pointer-over', 'text-fill-color-tertiary')};
  }
  :host(:active:not(:disabled):not(:state(open)):not(:state(dismissing))),
  :host(:state(pressed):not(:disabled)) {
    ${brushes('button', 'pressed', 'control-fill-color-tertiary', 'text-fill-color-secondary', 'control-stroke-color-default')}
    --_chevron: ${brush('drop-down-button-foreground-secondary-pressed', 'text-fill-color-tertiary')};
  }
  :host(:disabled) {
    ${brushes('button', 'disabled', 'control-fill-color-disabled', 'text-fill-color-disabled', 'control-stroke-color-default')}
    --_chevron: var(--_fg);
  }

  /* High contrast: the Button's system colors; the chevron follows the text. */
  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_chevron: ButtonText;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
    :host(:hover:not(:disabled):not(:state(open)):not(:state(dismissing))) .base {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_chevron: Highlight;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host(:active:not(:disabled):not(:state(open)):not(:state(dismissing))) .base,
    :host(:state(pressed):not(:disabled)) .base {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_chevron: Highlight;
      --_border-top: HighlightText;
      --_border-side: HighlightText;
      --_border-bottom: HighlightText;
    }
    :host(:disabled) .base {
      --_bg: ButtonFace;
      --_fg: GrayText;
      --_chevron: GrayText;
      --_border-top: GrayText;
      --_border-side: GrayText;
      --_border-bottom: GrayText;
    }
  }
`;

export const dropDownButtonAllStyles = [buttonBoxStyles, dropDownButtonStyles];
