import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultExpanderStyle, ExpanderHeaderDownStyle and ExpanderHeaderUpStyle
 * (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 *   Expander       HorizontalAlignment Left, MinWidth 96 (FlyoutThemeMinWidth), CornerRadius 4
 *   Header         MinHeight 48, Padding 16,0,0,0, columns * (content, centred) and Auto;
 *                  CardBackgroundFillColorDefault, CardStrokeColorDefault 1px, the same in
 *                  rest, hover and press
 *   Chevron        a 32px box, Margin 20,0,8,0, CornerRadius 4, around a 12px icon;
 *                  SubtleFillColorTransparent / Secondary (hover) / Tertiary (pressed)
 *   Content        MinHeight 48, Padding 16, centred both ways (Control's default
 *                  alignments); CardBackgroundFillColorSecondary, CardStrokeColorDefault
 *                  1,0,1,1 (down) or 1,1,1,0 (up)
 *
 * While expanded the header keeps only the corners away from the content. Both
 * surfaces are BackgroundSizing InnerBorderEdge: the stroke sits on the page, not on
 * the fill (Gallery: 229 around a 251 header and a 244 body, on 243). The middle of the
 * stroke has the CornerRadius, so its outside is half a stroke rounder, 4.5.
 *
 * Text uses the TextBlock line height (see info-bar.styles.ts): 18.62, which the element
 * rounds up to the device pixel, so the Gallery's one-line content is 16 + 19 + 16 + 1.
 */
export const expanderStyles = css`
  :host {
    display: block;
    width: fit-content;
    min-width: 96px;
    max-width: 100%;
    isolation: isolate;
    --_min-height: var(--win-expander-min-height, 48px);
    --_stroke: var(--win-stroke-width-default);
    --_r: ${strokedRadius('control')};
    --_header-bg: ${brush('expander-header-background', 'card-background-fill-color-default')};
    --_header-fg: ${brush('expander-header-foreground', 'text-fill-color-primary')};
    --_header-border: ${brush('expander-header-border-brush', 'card-stroke-color-default')};
    --_chevron-bg: ${brush('expander-chevron-background', 'subtle-fill-color-transparent')};
    --_chevron-fg: ${brush('expander-chevron-foreground', 'text-fill-color-primary')};
    --_content-bg: ${brush('expander-content-background', 'card-background-fill-color-secondary')};
    --_content-border: ${brush('expander-content-border-brush', 'card-stroke-color-default')};
  }

  /* The header row is as tall as the header; the content takes what is left. */
  .root {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    height: 100%;
    font-size: var(--win-font-size-body);
    line-height: var(--win-text-block-line-height, 1.330078);
  }
  .root.up {
    grid-template-rows: minmax(0, 1fr) auto;
  }

  .header {
    grid-row: 1;
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    min-height: var(--_min-height);
    padding-inline-start: 16px;
    border: var(--_stroke) solid var(--_header-border);
    border-radius: var(--_r);
    background: var(--_header-bg) padding-box;
    color: var(--_header-fg);
    outline: none;
    touch-action: manipulation;
  }
  .up > .header {
    grid-row: 2;
  }
  .expanded > .header {
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  .expanded.up > .header {
    border-radius: 0 0 var(--_r) var(--_r);
  }

  .label {
    flex: 1 1 auto;
    min-width: 0;
    overflow-wrap: break-word;
  }
  /* DirectWrite's baseline: half a pixel lower than Skia's (see info-bar.styles.ts). Only
     for bare text, so that slotted controls stay on the pixel grid. */
  .label.text,
  .body.text {
    position: relative;
    top: 0.5px;
  }

  .chevron-box {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    margin-inline: 20px 8px;
    border-radius: var(--win-corner-radius-control);
    background: var(--_chevron-bg);
    color: var(--_chevron-fg);
  }
  .chevron {
    display: block;
    width: 12px;
    height: 12px;
    overflow: visible;
  }
  .chevron.points-up {
    rotate: 180deg;
  }

  /*
   * The default -3 FocusVisualMargin: the ring lies outside the header's border. It is
   * drawn over the content, as WinUI draws focus visuals above everything.
   */
  .ring {
    position: absolute;
    z-index: 1;
    inset: calc(-1 * var(--_stroke));
    border-radius: calc(var(--win-corner-radius-control) + 1px);
    pointer-events: none;
  }
  .expanded > .header > .ring {
    border-end-start-radius: 1px;
    border-end-end-radius: 1px;
  }
  .expanded.up > .header > .ring {
    border-radius: 1px 1px calc(var(--win-corner-radius-control) + 1px) calc(var(--win-corner-radius-control) + 1px);
  }
  .header:focus-visible > .ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  /* ExpanderContentClip: the content slides out from behind the header's edge. */
  .clip {
    grid-row: 2;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
    overflow: hidden;
    overflow: clip;
  }
  .up > .clip {
    grid-row: 1;
  }
  .content {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    min-height: var(--_min-height);
    padding: var(--win-expander-content-padding, 16px);
    border: var(--win-stroke-width-default) solid var(--_content-border);
    border-top-width: 0;
    border-radius: 0 0 var(--_r) var(--_r);
    background: var(--_content-bg) padding-box;
    color: var(--win-text-fill-color-primary);
    -webkit-user-select: text;
    user-select: text;
    cursor: auto;
  }
  .content[hidden] {
    display: none;
  }
  .up > .clip > .content {
    border-top-width: var(--win-stroke-width-default);
    border-bottom-width: 0;
    border-radius: var(--_r) var(--_r) 0 0;
  }
  .content.left {
    justify-content: flex-start;
  }
  .content.right {
    justify-content: flex-end;
  }
  .body {
    position: relative;
    flex: 0 1 auto;
    min-width: 0;
    overflow-wrap: break-word;
  }
  .content.stretch > .body {
    flex: 1 1 auto;
  }

  /* --- States ------------------------------------------------------------------ */

  .header:hover {
    --_header-fg: ${brush('expander-header-foreground-pointer-over', 'text-fill-color-primary')};
    --_header-border: ${brush('expander-header-border-pointer-over-brush', 'card-stroke-color-default')};
    --_chevron-bg: ${brush('expander-chevron-pointer-over-background', 'subtle-fill-color-secondary')};
    --_chevron-fg: ${brush('expander-chevron-pointer-over-foreground', 'text-fill-color-primary')};
  }
  .header.pressed {
    --_header-fg: ${brush('expander-header-foreground-pressed', 'text-fill-color-primary')};
    --_header-border: ${brush('expander-header-border-pressed-brush', 'card-stroke-color-default')};
    --_chevron-bg: ${brush('expander-chevron-pressed-background', 'subtle-fill-color-tertiary')};
    --_chevron-fg: ${brush('expander-chevron-pressed-foreground', 'text-fill-color-primary')};
  }
  :host([disabled]) .header {
    --_header-fg: ${brush('expander-header-disabled-foreground', 'text-fill-color-disabled')};
    --_header-border: ${brush('expander-header-disabled-border-brush', 'card-stroke-color-default')};
    --_chevron-bg: ${brush('expander-chevron-background', 'subtle-fill-color-transparent')};
    --_chevron-fg: ${brush('expander-header-disabled-foreground', 'text-fill-color-disabled')};
  }

  /* High contrast: the HighContrast dictionary's system colors and 2px header border. */
  @media (forced-colors: active) {
    .header,
    .content {
      forced-color-adjust: none;
    }
    .root {
      --_stroke: 2px;
      --_header-bg: ButtonFace;
      --_header-fg: ButtonText;
      --_header-border: ButtonText;
      --_chevron-bg: ButtonFace;
      --_chevron-fg: ButtonText;
      --_content-bg: Canvas;
      --_content-border: CanvasText;
    }
    .content {
      color: CanvasText;
    }
    .header:hover,
    .header.pressed {
      --_header-fg: Highlight;
      --_header-border: Highlight;
      --_chevron-bg: transparent;
      --_chevron-fg: Highlight;
    }
    :host([disabled]) .header {
      --_header-fg: GrayText;
      --_header-border: GrayText;
      --_chevron-bg: ButtonFace;
      --_chevron-fg: GrayText;
    }
  }
`;
