import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultToolTipStyle (generic.xaml):
 *
 *   Foreground       ToolTipForeground   -> TextFillColorPrimary
 *   Background       ToolTipBackground   -> AcrylicInAppFillColorDefault (fallback #F9F9F9 / #2C2C2C)
 *   BorderBrush      ToolTipBorderBrush  -> SurfaceStrokeColorFlyout, 1px, BackgroundSizing InnerBorderEdge
 *   FontSize 12 (ContentControlThemeFontFamily; 12px selects the Small optical size)
 *   Padding 9,6,9,8   MaxWidth 320   CornerRadius 4 (ControlCornerRadius)
 *   TextWrapping Wrap; OpenStates Opened/Closed run FadeIn/FadeOutThemeAnimation.
 *
 * Measured in the Gallery at 200%: "Simple ToolTip" is 99.5 x 32 DIP including the
 * border, a 16px line inside 6 + 8 padding, centred over its owner 12 DIP above it when
 * opened from the keyboard.
 *
 * The host stays out of layout (`display: contents`): the surface is a manual popover in
 * the top layer, positioned by script.
 */
export const tooltipStyles = css`
  :host {
    display: contents;
  }

  .base {
    position: fixed;
    inset: auto;
    margin: 0;
    box-sizing: border-box;
    max-width: min(320px, 100vw);
    width: max-content;
    padding: 6px 9px 8px;
    border: var(--win-stroke-width-default) solid ${brush('tool-tip-border-brush', 'surface-stroke-color-flyout')};
    border-radius: ${strokedRadius('control')};
    background: ${brush('tool-tip-background-brush', 'acrylic-in-app-fill-color-default-fallback')} padding-box;
    box-shadow: var(--win-elevation-tooltip);
    color: ${brush('tool-tip-foreground-brush', 'text-fill-color-primary')};
    font: var(--win-font-weight-regular) var(--win-font-size-caption) / var(--win-line-height-caption)
      var(--win-font-family-caption);
    overflow-wrap: anywhere;
    white-space: normal;
    z-index: 2147483647;
    -webkit-user-select: none;
    user-select: none;
  }
  .base:not(:popover-open):not(.open) {
    display: none;
  }

  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .base {
      background-color: ${brush('tool-tip-background-brush', 'acrylic-in-app-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }

  /* High contrast: SystemColorWindowColor / SystemColorWindowTextColor. */
  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
      background: Canvas;
      border-color: CanvasText;
      color: CanvasText;
      box-shadow: none;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
`;
