import { css } from 'lit';
import { states } from '../base/brushes.js';

/**
 * WinUI DefaultGridViewItemStyle (generic.xaml, WinAppSDK WinUI 2.3.9) and what
 * ListViewItemPresenter draws for it (ListViewBaseItemChrome.cpp, the rounded chrome).
 *
 * Margin 0,0,4,4, MinWidth and MinHeight 44, no Padding, CornerRadius 4. The content is in the
 * middle, and at the start when it is larger than the item, which cuts it off at its corners.
 *
 *   rest      SubtleFillColorTransparent    selected  SubtleFillColorTertiary
 *   hover     SubtleFillColorSecondary      hover     SubtleFillColorTertiary
 *   pressed   SubtleFillColorTertiary       pressed   SubtleFillColorSecondary
 *   disabled  none                          disabled  SubtleFillColorSecondary
 *
 * Over the content: under the pointer a border of 1 in ControlStrokeColorOnAccentTertiary. Selected,
 * a border of 2 in the accent color and one of 1 inside it in ControlSolidFillColorDefault, which goes
 * on for 1 below the outer one. The disabled accent color lets through what is below it, and there
 * WinUI draws the inner border over it, 3 wide.
 *
 * Multiple: a check box of 20, 4 from the top and from the end, over the content.
 *
 * FocusVisualMargin -3: the ring is 3 outside the item. As in ListView the running control forgets to
 * fade an item that is disabled from the start; here it looks like one that is disabled later.
 */
export const gridViewItemStyles = css`
  :host {
    display: flex;
    position: relative;
    flex: none;
    width: var(--_cell-width);
    height: var(--_cell-height);
    min-width: 44px;
    max-width: 100%;
    min-height: 44px;
    margin-block: 0 4px;
    margin-inline: 0 4px;
    border-radius: var(--win-corner-radius-control);
    /* Below the header of its group, which stays at the top of the list. */
    scroll-margin-block-start: var(--_header-room, 0);
    white-space: nowrap;
    color: var(--_fg);
  }
  /* The item that the others take their size from. */
  :host(:state(measured)) {
    width: auto;
    height: auto;
  }

  .fill {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--_bg);
  }

  .content {
    display: flex;
    position: relative;
    flex: 1 1 auto;
    flex-direction: column;
    align-items: safe center;
    justify-content: safe center;
    min-width: 0;
    overflow: clip;
    border-radius: inherit;
    line-height: var(--win-text-block-line-height, 1.330078);
  }
  .text {
    display: contents;
  }
  /* The half pixel is DirectWrite's baseline (see info-bar.styles.ts). */
  .content.only-text .text {
    display: block;
    position: relative;
    top: 0.5px;
    flex: none;
  }
  ::slotted(*) {
    flex-shrink: 0;
  }

  /* WinUI's CornerRadius is that of the middle of a border. */
  .border,
  .inner-border {
    position: absolute;
    inset: 0;
    border: 0 solid var(--_border-brush);
    border-radius: inherit;
    pointer-events: none;
  }
  :host(:hover:state(interactive)) .border {
    border-width: 1px;
    border-radius: calc(var(--win-corner-radius-control) + 0.5px);
  }
  :host(:active:state(interactive):not(:state(control-pressed))) .border {
    border-width: 0;
  }
  :host([selected]:is(:hover, :active, *)) .border {
    border-width: 2px;
    border-radius: calc(var(--win-corner-radius-control) + 1px);
  }
  :host([selected]) .inner-border {
    inset: 1px;
    border: 2px solid var(--_inner-border-brush);
    border-radius: 4px;
  }
  :host([selected]:state(disabled)) .inner-border {
    inset: 0;
    border-width: 3px;
    border-radius: calc(var(--win-corner-radius-control) + 1.5px);
    z-index: 1;
  }

  .box {
    display: grid;
    position: absolute;
    top: 4px;
    inset-inline-end: 4px;
    place-items: center;
    width: 20px;
    height: 20px;
    border: var(--win-stroke-width-default) solid var(--_box-stroke);
    border-radius: 3.5px;
    background: var(--_box) padding-box;
    color: var(--_check);
    font: 400 16px/16px var(--win-font-family-icons);
    visibility: hidden;
    pointer-events: none;
    z-index: 1;
  }
  :host(:state(check-box)) .box {
    visibility: visible;
  }
  .glyph {
    opacity: 0;
  }
  :host([selected]) .box {
    border: none;
  }
  :host([selected]) .glyph {
    opacity: 1;
  }

  .focus-ring {
    inset: 0;
  }

  /* --- States ---------------------------------------------------------------- */

  /* Pressed, but not when a control inside the item is what is pressed. */
  ${states(
    [':host', ':host(:hover:state(interactive))', ':host(:active:state(interactive):not(:state(control-pressed)))', ':host(:state(disabled))'],
    {
      '--_bg': ['grid-view-item-background', 'subtle-fill-color-transparent', 'subtle-fill-color-secondary', 'subtle-fill-color-tertiary', ''],
      '--_box': [
        'grid-view-item-check-box*-brush',
        'control-on-image-fill-color-default',
        'control-on-image-fill-color-secondary',
        'control-on-image-fill-color-tertiary',
        'control-on-image-fill-color-disabled',
      ],
      '--_box-stroke': [
        'grid-view-item-check-box*-border-brush',
        'control-strong-stroke-color-default',
        'control-strong-stroke-color-default',
        'control-strong-stroke-color-disabled',
        'control-strong-stroke-color-disabled',
      ],
      '--_check': [
        'grid-view-item-check*-brush',
        'text-on-accent-fill-color-primary',
        '',
        'text-on-accent-fill-color-secondary',
        'text-on-accent-fill-color-disabled',
      ],
    },
  )}
  :host {
    --_fg: var(--win-grid-view-item-foreground, var(--win-text-fill-color-primary));
    --_border-brush: var(--win-grid-view-item-pointer-over-border-brush, var(--win-control-stroke-color-on-accent-tertiary));
    --_inner-border-brush: var(--win-grid-view-item-selected-inner-border-brush, var(--win-control-solid-fill-color-default));
  }
  /* WinUI has no brush of its own for the text while pressed. */
  :host(:hover:state(interactive)),
  :host(:active:state(interactive):not(:state(control-pressed))) {
    --_fg: var(--win-grid-view-item-foreground-pointer-over, var(--win-text-fill-color-secondary));
  }
  ${states(
    [
      ':host([selected])',
      ':host([selected]:hover:state(interactive))',
      ':host([selected]:active:state(interactive):not(:state(control-pressed)))',
      ':host([selected]:state(disabled))',
    ],
    {
      '--_bg': [
        'grid-view-item-background-selected',
        'subtle-fill-color-tertiary',
        'subtle-fill-color-tertiary',
        'subtle-fill-color-secondary',
        'subtle-fill-color-secondary',
      ],
      '--_border-brush': [
        'grid-view-item-selected*-border-brush',
        'accent-fill-color-default',
        'accent-fill-color-secondary',
        'accent-fill-color-tertiary',
        'accent-fill-color-disabled',
      ],
      '--_box': [
        'grid-view-item-check-box-selected*-brush',
        'accent-fill-color-default',
        'accent-fill-color-secondary',
        'accent-fill-color-tertiary',
        'accent-fill-color-disabled',
      ],
    },
  )}
  :host([selected]),
  :host([selected]:hover:state(interactive)),
  :host([selected]:active:state(interactive):not(:state(control-pressed))) {
    --_fg: var(--win-grid-view-item-foreground-selected, var(--win-text-fill-color-primary));
  }
  :host(:state(disabled)) .content {
    opacity: 0.3;
  }

  /* High contrast: WinUI's HighContrast GridViewItem brushes. */
  @media (forced-colors: active) {
    :host,
    :host(:hover:state(interactive)),
    :host(:active:state(interactive):not(:state(control-pressed))) {
      forced-color-adjust: none;
      --_bg: Canvas;
      --_fg: CanvasText;
      --_border-brush: Highlight;
      --_inner-border-brush: CanvasText;
      --_box: ButtonFace;
      --_box-stroke: ButtonText;
      --_check: CanvasText;
    }
    :host([selected]),
    :host([selected]:hover:state(interactive)),
    :host([selected]:active:state(interactive):not(:state(control-pressed))) {
      --_bg: Canvas;
      --_fg: CanvasText;
      --_border-brush: Highlight;
      --_box: Canvas;
      --_check: CanvasText;
    }
    :host(:state(disabled)),
    :host([selected]:state(disabled)) {
      --_fg: GrayText;
      --_border-brush: GrayText;
      --_check: GrayText;
    }
    :host(:state(disabled)) .content {
      opacity: 1;
    }
  }
`;
