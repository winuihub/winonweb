import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * WinUI DefaultFlyoutPresenterStyle: a Border (BackgroundSizing InnerBorderEdge) around a
 * ScrollViewer whose ContentPresenter has the Padding as its margin.
 *
 * Border 1 (HC 2) SurfaceStrokeColorFlyout (FlyoutBorderThemeBrush), CornerRadius 8
 * (OverlayCornerRadius), Padding 16,15,16,17 (FlyoutContentPadding), MinWidth 96, MaxWidth
 * 456, MinHeight 40, MaxHeight 758 (FlyoutTheme*), AcrylicInAppFillColorDefault: the
 * Gallery draws it inside the window, blurring the page under it. Scrolls both ways when
 * the content is larger. The shadow is the flyout elevation, measured on the Gallery.
 *
 * `.popup` is the presenter's outer box: placed, focused, and transparent but for a border
 * wide padding. `.surface` inside it is the filled interior, and draws the border as a
 * ring around itself. WinUI's shadow shows through its translucent border, and CSS never
 * draws a box's shadow under that box's own border.
 *
 * NavigationView's child menus share these styles.
 */
export const flyoutSurfaceStyles = css`
  .popup {
    --_border: var(--win-stroke-width-default);
    position: fixed;
    inset: auto;
    margin: 0;
    box-sizing: border-box;
    min-width: 96px;
    max-width: min(456px, 100vw);
    min-height: 40px;
    max-height: min(758px, 100vh);
    padding: var(--_border);
    overflow: visible;
    border: 0;
    background: none;
    outline: none;
    z-index: 2147483647;
  }
  .surface {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    box-sizing: border-box;
    padding: 15px 16px 17px;
    overflow: auto;
    overscroll-behavior: contain;
    /* WinUI centres CornerRadius on the border: 8 is 7.5 inside it and 8.5 outside. */
    border-radius: calc(var(--win-corner-radius-overlay) - var(--_border) / 2);
    background: ${brush('flyout-presenter-background', 'acrylic-in-app-fill-color-default-fallback')};
    /* --win-elevation-flyout, spread by the border so that it is the outer box's shadow. */
    box-shadow:
      0 0 0 var(--_border) ${brush('flyout-border-theme-brush', 'surface-stroke-color-flyout')},
      0 8px 10px var(--_border) var(--win-shadow-color-flyout);
    color: var(--win-text-fill-color-primary);
    font: var(--win-type-body);
    text-align: start;
  }
  /* PopupThemeTransition, its values from Windows' theme animations (TAS_SHOWPOPUP and
     TAS_HIDEPOPUP): slide 50 DIP away from the anchor (FlyoutBase's entrance offset) over
     367ms while fading in from 83 to 166ms; fade out over 83ms. The fade is the
     surface's, not the popup's: an ancestor's opacity would switch off the acrylic. */
  .popup:not(.open) {
    display: none;
    pointer-events: none;
    transition-property: display, overlay;
    transition-duration: var(--win-duration-faster);
    transition-behavior: allow-discrete;
  }
  .popup:not(.open) .surface {
    opacity: 0;
    transition: opacity var(--win-duration-faster) var(--win-easing-linear);
  }
  .popup.open {
    display: flex;
    animation: win-flyout-slide 367ms cubic-bezier(0.1, 0.9, 0.2, 1);
  }
  .popup.open .surface {
    animation: win-flyout-fade 83ms linear 83ms backwards;
  }
  .popup[data-side='top'] {
    --_from: 0 50px;
  }
  .popup[data-side='bottom'] {
    --_from: 0 -50px;
  }
  .popup[data-side='left'] {
    --_from: 50px 0;
  }
  .popup[data-side='right'] {
    --_from: -50px 0;
  }
  @keyframes win-flyout-slide {
    from {
      translate: var(--_from);
    }
  }
  @keyframes win-flyout-fade {
    from {
      opacity: 0;
    }
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .surface {
      background-color: ${brush('flyout-presenter-background', 'acrylic-in-app-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .popup.open,
    .popup.open .surface {
      animation: none;
    }
  }

  /* High contrast: FlyoutBorderThemeThickness 2, SystemColorWindowColor fill. A real
     border on the popup, as forced colors drop box-shadows. */
  @media (forced-colors: active) {
    .popup {
      forced-color-adjust: none;
      padding: 0;
      border: 2px solid CanvasText;
      border-radius: var(--win-corner-radius-overlay);
      background: Canvas;
    }
    .surface {
      background: Canvas;
      box-shadow: none;
      color: CanvasText;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
`;

export const flyoutStyles = [
  css`
    :host {
      display: contents;
    }
  `,
  flyoutSurfaceStyles,
];
