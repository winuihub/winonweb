import { css } from 'lit';
import { brushes } from '../base/brushes.js';
import { buttonBoxStyles } from '../button/button.styles.js';

/**
 * WinUI DefaultHyperlinkButtonStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * The box is Button's (ButtonPadding, 1px border, ControlCornerRadius, 32px tall), but
 * the border is always transparent and BackgroundSizing is OuterBorderEdge, so the
 * hover/press fill covers the full box including the border:
 *
 *   HyperlinkButtonForeground[PointerOver|Pressed|Disabled] -> AccentTextFillColor{Primary|Secondary|Tertiary|Disabled}
 *   HyperlinkButtonBackground[PointerOver|Pressed|Disabled] -> SubtleFillColor{Transparent|Secondary|Tertiary|Disabled}
 *   HyperlinkButtonBorderBrush[...]                         -> SubtleFillColorTransparent
 *
 * No underline: the Fluent HyperlinkButton is told apart from text by its accent color.
 */
const hyperlinkButtonStateStyles = css`
  :host {
    cursor: pointer;
    ${brushes('hyperlink-button', '', 'subtle-fill-color-transparent', 'accent-text-fill-color-primary', 'subtle-fill-color-transparent')}
    --_clip: border-box;
  }
  :host(:hover:not(:disabled)) {
    ${brushes('hyperlink-button', 'pointer-over', 'subtle-fill-color-secondary', 'accent-text-fill-color-secondary', 'subtle-fill-color-transparent')}
  }
  :host(:active:not(:disabled)),
  :host(:state(pressed):not(:disabled)) {
    ${brushes('hyperlink-button', 'pressed', 'subtle-fill-color-tertiary', 'accent-text-fill-color-tertiary', 'subtle-fill-color-transparent')}
  }
  :host(:disabled) {
    cursor: default;
    ${brushes('hyperlink-button', 'disabled', 'subtle-fill-color-disabled', 'accent-text-fill-color-disabled', 'subtle-fill-color-transparent')}
  }

  .link {
    display: none;
  }

  /* High contrast: HyperlinkButton's HighContrast brushes are the system link colors. */
  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
      --_bg: Canvas;
      --_fg: LinkText;
      --_border-top: transparent;
      --_border-side: transparent;
      --_border-bottom: transparent;
    }
    :host(:hover:not(:disabled)) .base {
      --_fg: CanvasText;
    }
    :host(:active:not(:disabled)) .base,
    :host(:state(pressed):not(:disabled)) .base {
      --_fg: Highlight;
    }
    :host(:disabled) .base {
      --_fg: GrayText;
    }
  }
`;

export const hyperlinkButtonStyles = [buttonBoxStyles, hyperlinkButtonStateStyles];
