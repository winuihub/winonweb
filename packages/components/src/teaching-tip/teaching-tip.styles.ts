import { css } from 'lit';
import { brush, states } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultTeachingTipStyle and AlternateCloseButtonStyle (generic.xaml).
 *
 * `.popup` is the template's outer grid: MinWidth 320, MaxWidth 336, MinHeight 40,
 * MaxHeight 520, with an 8 DIP gutter on every side that the tail is drawn in, so the
 * visible body (`.surface`) is 304 to 320 wide. The Gallery lowers TeachingTipMinWidth to
 * 48; `--win-teaching-tip-min-width` does the same.
 *
 * Body: SolidBackgroundFillColorTertiary (AcrylicInAppFillColorDefault when light dismiss
 * is on), a 1px SurfaceStrokeColorDefault border, CornerRadius 8, elevation 32 (the flyout
 * shadow). As in the flyout, the border is a ring around the fill: WinUI's shadow shows
 * through its translucent border.
 *
 * Content: margin 12; icon with 12 after it; title (SemiBold) and subtitle in the font's
 * own line spacing, 28 clear of the close button; buttons 12 below, 8 apart.
 *
 * WinUI gives its content presenter a 12 top margin only when Content changes after the
 * template is applied, which is never so for Content set in XAML: the Gallery's content
 * sits directly under the subtitle. Neither does this one; give the content its own margin.
 *
 * Tail: a 45 degree point, its stroke's centre line meeting 8.5 from the body's inner
 * edge, cut off flat by the gutter's outer edge (Gallery, 200%).
 */
export const teachingTipStyles = css`
  :host {
    display: contents;
  }
  .popup {
    --_border: var(--win-stroke-width-default);
    --_gutter: 8px;
    --_fill: ${brush('teaching-tip-background-brush', 'solid-background-fill-color-tertiary')};
    --_edge: ${brush('teaching-tip-border-brush', 'surface-stroke-color-default')};
    position: fixed;
    inset: auto;
    margin: 0;
    box-sizing: border-box;
    width: max-content;
    min-width: min(var(--win-teaching-tip-min-width, 320px), 100vw);
    max-width: min(336px, 100vw);
    min-height: 40px;
    max-height: min(520px, 100vh);
    padding: calc(var(--_gutter) + var(--_border));
    overflow: visible;
    border: 0;
    background: none;
    outline: none;
    color: ${brush('teaching-tip-foreground-brush', 'text-fill-color-primary')};
    font: var(--win-type-body);
    text-align: start;
    z-index: 2147483647;
    /* The gutter is see-through: a press in it is a press on the page. */
    pointer-events: none;
  }
  .popup:not(.shown) {
    display: none;
  }
  .popup.shown {
    display: flex;
  }
  .popup[data-dismiss='light'] {
    --_fill: ${brush('teaching-tip-transient-background', 'acrylic-in-app-fill-color-default-fallback')};
  }

  .surface {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    /* WinUI centres CornerRadius on the border: 8 is 7.5 inside it and 8.5 outside. */
    border-radius: calc(var(--win-corner-radius-overlay) - var(--_border) / 2);
    background: var(--_fill);
    /* --win-elevation-flyout, spread by the border so that it is the outer box's shadow. */
    box-shadow:
      0 0 0 var(--_border) var(--_edge),
      0 8px 10px var(--_border) var(--win-shadow-color-flyout);
    pointer-events: auto;
    -webkit-user-select: text;
    user-select: text;
    cursor: auto;
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .popup[data-dismiss='light'] {
      --_fill: ${brush('teaching-tip-transient-background', 'acrylic-in-app-fill-color-default')};
    }
    .popup[data-dismiss='light'] .surface {
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }

  .hero {
    flex: none;
  }
  .hero[hidden] {
    display: none;
  }
  .hero.bottom {
    order: 1;
  }
  .hero ::slotted(*) {
    display: block;
    width: 100%;
    height: auto;
  }

  .main {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    min-height: 0;
  }
  .scroller {
    flex: 1 1 auto;
    min-width: 0;
    padding: 12px;
    overflow: hidden auto;
    overscroll-behavior: contain;
  }

  .header {
    display: flex;
    align-items: center;
  }
  .icon {
    flex: none;
    display: flex;
    margin-inline-end: 12px;
    font-family: var(--win-font-family-icons);
    font-size: 20px;
    line-height: 1;
    -webkit-user-select: none;
    user-select: none;
  }
  .icon[hidden] {
    display: none;
  }
  .titles {
    flex: 1 1 auto;
    min-width: 0;
    /* WinUI's TextBlock line: Segoe UI's own spacing, 18.62 at 14px (see info-bar). */
    line-height: var(--win-text-block-line-height, 1.330078);
    overflow-wrap: break-word;
  }
  .popup[data-close='header'] .titles {
    margin-inline-end: 28px;
  }
  .title,
  .subtitle {
    position: relative;
    /* DirectWrite's baseline, a device pixel lower at 200% (see info-bar). */
    top: 0.5px;
  }
  .title {
    color: ${brush('teaching-tip-title-foreground-brush', 'text-fill-color-primary')};
    font-weight: var(--win-font-weight-semibold);
  }
  .subtitle {
    color: ${brush('teaching-tip-subtitle-foreground-brush', 'text-fill-color-primary')};
  }
  .title:empty,
  .subtitle:empty {
    display: none;
  }

  .actions {
    /* The widest the footer gets: the widest tip less its gutters, borders and margins. */
    --_footer: calc(min(336px, 100vw) - 42px);
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .actions[hidden] {
    display: none;
  }
  /* Two star columns: equal, except that neither is narrower than its button. A button's
     text wraps at half the widest tip. */
  .cell {
    flex: 1 1 0;
    min-width: auto;
  }
  .cell > win-button {
    width: max-content;
    min-width: 100%;
    max-width: calc((var(--_footer) - 8px) / 2);
  }
  .cell:only-child > win-button {
    max-width: var(--_footer);
  }
  .actions.measure > .cell {
    flex: none;
  }

  /* 40 square with 4 of padding: the fill is the 32 square inside it. */
  .close {
    position: absolute;
    top: 0;
    inset-inline-end: 0;
    width: 40px;
    height: 40px;
    margin: 0;
    padding: 4px;
    border: 0;
    background: none;
    color: inherit;
    font-family: var(--win-font-family-icons);
    font-size: 16px;
    line-height: 1;
    cursor: default;
    outline: none;
    -webkit-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .close[hidden] {
    display: none;
  }
  .close-face {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: var(--win-stroke-width-default) solid transparent;
    border-radius: ${strokedRadius('control')};
    background: var(--_close-bg);
    color: var(--_close-fg);
  }
  ${states(['.close-face', '.close:hover .close-face', '.close:active .close-face'], {
    '--_close-bg': [
      'teaching-tip-alternate-close-button-background',
      'subtle-fill-color-transparent',
      'subtle-fill-color-secondary',
      'subtle-fill-color-tertiary',
    ],
    '--_close-fg': [
      'teaching-tip-alternate-close-button-foreground',
      'text-fill-color-primary',
      'text-fill-color-primary',
      'text-fill-color-secondary',
    ],
  })}
  /* WinUI's ring is 3 outside the 40 square, where the tip's own edge cuts it off; around
     the visible square it is whole. */
  .close:focus-visible .close-face::after {
    content: '';
    position: absolute;
    inset: calc(-1 * var(--win-stroke-width-default));
    border-radius: calc(var(--win-corner-radius-control) + 1px);
    pointer-events: none;
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  win-tooltip {
    pointer-events: auto;
  }

  .tail {
    position: absolute;
    display: none;
    overflow: hidden;
    fill: var(--_fill);
    stroke: var(--_edge);
    stroke-width: 1;
    stroke-miterlimit: 10;
  }
  .popup[data-tail] .tail {
    display: block;
  }
  .popup[data-tail='bottom'] .tail,
  .popup[data-tail='top'] .tail {
    --_along: calc(50% - 11px);
    left: var(--_along);
    width: 22px;
    height: 9px;
  }
  .popup[data-tail='bottom'] .tail {
    bottom: 0;
  }
  .popup[data-tail='top'] .tail {
    top: 0;
  }
  .popup[data-tail='left'] .tail,
  .popup[data-tail='right'] .tail {
    --_along: calc(50% - 11px);
    top: var(--_along);
    width: 9px;
    height: 22px;
  }
  .popup[data-tail='left'] .tail {
    left: 0;
  }
  .popup[data-tail='right'] .tail {
    right: 0;
  }
  .popup[data-tail-align='near'] .tail {
    --_along: 17px;
  }
  .popup[data-tail-align='far'] .tail {
    --_along: calc(100% - 39px);
  }

  .announcer {
    position: fixed;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* High contrast: SystemColorWindowColor fill, SystemColorWindowTextColor border and
     text. A real border, as forced colors drop box-shadows. */
  @media (forced-colors: active) {
    .popup {
      --_fill: Canvas !important;
      forced-color-adjust: none;
      padding: var(--_gutter);
      color: CanvasText;
    }
    .surface {
      border: var(--_border) solid CanvasText;
      border-radius: var(--win-corner-radius-overlay);
      background: Canvas;
      box-shadow: none;
      -webkit-backdrop-filter: none !important;
      backdrop-filter: none !important;
    }
    .tail {
      stroke: CanvasText;
    }
    .title,
    .subtitle {
      color: CanvasText;
    }
    .close-face {
      background: ButtonFace;
      color: ButtonText;
    }
    .close:hover .close-face,
    .close:active .close-face {
      border-color: Highlight;
      background: HighlightText;
      color: Highlight;
    }
    .close:focus-visible .close-face::after {
      outline-color: Highlight;
    }
  }
`;
