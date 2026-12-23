import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultContentDialogStyle (generic.xaml):
 *
 *   BackgroundElement   Background SolidBackgroundFillColorBase, BorderBrush
 *                       SurfaceStrokeColorDefault 1px, CornerRadius 8 (OverlayCornerRadius),
 *                       MinWidth 320, MaxWidth 548, MinHeight 184, MaxHeight 756, centred
 *   LayoutRoot          SmokeFillColorDefault behind the dialog
 *   Top area            LayerFillColorAlt, Padding 24, bottom separator CardStrokeColorDefault 1px
 *     Title             FontSize 20, SemiBold, Margin 0,0,0,12, MaxLines 2, wraps
 *     Content           FontSize 14 (ControlContentThemeFontSize), wraps
 *   CommandSpace        Padding 24, columns  * | 8 | * | 8 | *  holding Primary, Secondary
 *                       and Close; one button alone sits in the right-hand half
 *
 * Measured in the Gallery at 200%: 320 x 221 DIP for a title, a line of text and a
 * check box; 139 DIP above the separator, 80 below it; buttons 84.5 / 90.5 / 79 wide.
 *
 * Text uses the font's own line spacing, as the template's TextBlocks do: Segoe UI's
 * 2724/2048 = 1.330078em, so the 20px title is 26.6 DIP tall and a 14px line 18.62. (WinUI
 * then rounds each TextBlock's height up to a device pixel: 27 and 18.75 at 200%.)
 */
export const contentDialogStyles = css`
  :host {
    display: contents;
  }

  .dialog {
    box-sizing: border-box;
    margin: auto;
    padding: 0;
    width: fit-content;
    min-width: min(320px, 100vw);
    max-width: min(548px, 100vw);
    min-height: min(184px, 100vh);
    max-height: min(756px, 100vh);
    border: var(--win-stroke-width-default) solid ${brush('content-dialog-border-brush', 'surface-stroke-color-default')};
    border-radius: ${strokedRadius('overlay')};
    background: ${brush('content-dialog-background', 'solid-background-fill-color-base')} padding-box;
    color: ${brush('content-dialog-foreground', 'text-fill-color-primary')};
    box-shadow: var(--win-elevation-dialog);
    overflow: hidden;
    font: var(--win-type-body);
    outline: none;
    transform-origin: 50% 50%;
  }
  .dialog:not([open]) {
    display: none;
  }
  .dialog[open] {
    display: flex;
    flex-direction: column;
  }
  .dialog::backdrop {
    background: var(--win-content-dialog-smoke-fill, var(--win-smoke-fill-color-default, rgb(0 0 0 / 0.3)));
  }
  /* FullDialogSizing: the dialog stretches to its maximum height. */
  :host([full-size]) .dialog {
    height: min(756px, 100vh);
  }

  .body {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    padding: 24px;
    border-bottom: var(--win-stroke-width-default) solid ${brush('content-dialog-separator-border-brush', 'card-stroke-color-default')};
    /* InnerBorderEdge: the separator composites over the dialog's base colour (#E5E5E5 in light). */
    background: ${brush('content-dialog-top-overlay', 'layer-fill-color-alt')} padding-box;
  }
  .body.last {
    border-bottom: 0;
  }

  /*
   * DirectWrite puts the title TextBlock's baseline on the device pixel at or below the font's
   * ascent (Segoe UI: 15.11 at 14px), Skia on the nearest one, so WinUI's ink sits one
   * device pixel lower at 200%. Half a CSS pixel of offset reproduces the round-up at
   * 100%, 150% and 200% without moving layout.
   */
  .sizer {
    height: 0;
    visibility: hidden;
  }

  .heading {
    position: relative;
    top: 0.5px;
    margin: 0 0 12px;
    font-family: var(--win-font-family-display);
    font-size: var(--win-font-size-subtitle);
    font-weight: var(--win-font-weight-semibold);
    line-height: var(--win-text-block-line-height, 1.330078);
    overflow-wrap: break-word;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    -webkit-user-select: text;
    user-select: text;
  }
  .heading[hidden] {
    display: none;
  }

  .content {
    font-family: var(--win-font-family-text);
    font-size: var(--win-font-size-body);
    line-height: var(--win-text-block-line-height, 1.330078);
    overflow-wrap: break-word;
    -webkit-user-select: text;
    user-select: text;
  }

  .commands {
    flex: none;
    display: grid;
    column-gap: 8px;
    grid-template-columns: minmax(max-content, 1fr) minmax(max-content, 1fr) minmax(max-content, 1fr);
    padding: 24px;
  }
  .commands.count-2 {
    grid-template-columns: minmax(max-content, 1fr) minmax(max-content, 1fr);
  }
  .commands.count-1 {
    grid-template-columns: minmax(0, 1fr) minmax(max-content, 1fr);
  }
  .commands.count-1 > win-button {
    grid-column: 2;
  }
  .commands[hidden] {
    display: none;
  }
  .commands > win-button {
    width: 100%;
    min-width: 0;
  }

  @media (forced-colors: active) {
    .dialog {
      border-color: CanvasText;
      background: Canvas;
      color: CanvasText;
      box-shadow: none;
    }
    .dialog::backdrop {
      background: rgb(0 0 0 / 0.8);
    }
    .body {
      border-bottom-color: CanvasText;
      background: transparent;
    }
  }
`;
