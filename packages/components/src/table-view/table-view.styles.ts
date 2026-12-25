import { css } from 'lit';
import { brush, states } from '../base/brushes.js';
import { strokedRadius, transition } from '../base/styles.js';

/**
 * WinUI TableView (TableView.xaml, TabularSurfaces_themeresources.xaml, ResizeGripper and SortIndicator,
 * 2.7.1-experimental).
 *
 * A border of 1 with CornerRadius 4 around a header and the rows, without a background. A header cell and a
 * row are 40 high, 30 when Compact and 48 when Comfortable, and a line of 1 comes on top. Text of 14, in the
 * header SemiBold, 8 from both sides. A header that can sort keeps 16 free at its end for the arrow.
 *
 *   rest      SubtleFillColorTransparent    selected  SubtleFillColorSecondary
 *   hover     SubtleFillColorSecondary      hover     SubtleFillColorTertiary
 *   pressed   SubtleFillColorTertiary       pressed   SubtleFillColorSecondary
 *
 * A header has the first three too, over its band of 15% black or white. The indicator of a selected row is
 * 3 by 16, 2 from the edge, and fades in. All else changes at once.
 *
 * The lines between the headers are always there. The ones between the cells and below the rows follow
 * GridLinesVisibility. The last ones, where they would meet the border, are left out, but keep their room.
 */
export const tableViewStyles = css`
  :host {
    display: flex;
    flex-direction: column;
    min-width: 0;

    --_row: 40px;
    --_pad: 4px;
    --_bar: 0px;
  }
  :host([density='compact']) {
    --_row: 30px;
    --_pad: 2px;
  }
  :host([density='comfortable']) {
    --_row: 48px;
    --_pad: 8px;
  }

  .surface {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    border: var(--win-stroke-width-default) solid var(--_outline);
    border-radius: ${strokedRadius('control')};
  }

  .header {
    flex: none;
    border-block-end: 1px solid var(--_separator);
    background: var(--_band) padding-box;
  }
  .header-scroller {
    overflow: hidden;
  }
  .body {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: auto;
    outline: none;
  }

  .header-row,
  .rows {
    flex: none;
    width: max-content;
    min-width: 100%;
  }
  .header-row,
  .row {
    display: grid;
    grid-auto-rows: minmax(var(--_row), auto);
    outline: none;
  }
  .header-row {
    /* The scroll bar beside the rows is not beside the header. */
    padding-inline-end: var(--_bar);
  }

  .head,
  .cell {
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    padding: var(--_pad) 8px;
  }
  .cell {
    overflow: hidden;
  }
  /* Its line of text takes 19, as WinUI rounds it. The half pixel is DirectWrite's baseline (see info-bar.styles.ts). */
  .text {
    position: relative;
    top: 0.5px;
    min-width: 0;
    height: 19px;
    overflow: hidden;
    line-height: var(--win-text-block-line-height, 1.330078);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* Cells are as wide as their content while the table measures them. */
  .measuring .head,
  .measuring .cell {
    width: max-content;
  }

  /* --- Header ---------------------------------------------------------------- */

  .head {
    outline: none;
    color: var(--_head-fg);
    background: var(--_head-bg);
    font-weight: 600;
    /* The text has the margin: padding would keep a narrow column from getting narrower. */
    padding-inline: 0;
  }
  .head .text {
    margin-inline: 8px;
  }
  .head.sortable .text {
    margin-inline-end: 24px;
  }
  .head:focus-visible {
    border-radius: var(--win-corner-radius-control);
  }
  .line {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 1px;
    background: var(--_line);
    pointer-events: none;
  }
  :host(:state(fills-width)) .head:last-child .line {
    display: none;
  }
  .sort {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 16px;
    height: 16px;
    margin-block: auto;
    font: 400 12px/16px var(--win-font-family-icons);
    text-align: center;
    color: var(--win-sort-indicator-foreground, inherit);
    pointer-events: none;
  }
  .gripper {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 8px;
    cursor: ew-resize;
    touch-action: none;
  }
  .gripper.dragging {
    border-inline-end: 1px solid var(--_grip);
  }

  /* --- Rows ------------------------------------------------------------------ */

  /* The line below a row is not over the fill, and the ones between the cells are. */
  .row {
    position: relative;
    border-block-end: 1px solid var(--_line);
    color: var(--_fg);
    background: var(--_bg) padding-box;
    /* Rows out of view are not laid out, which a thousand of them would make slow to resize. */
    content-visibility: auto;
    contain-intrinsic-block-size: auto var(--_row);
    /* From .rows. A custom property would reach every cell, and be slow to change. */
    grid-template-columns: inherit;
  }
  .measuring .row {
    content-visibility: visible;
  }
  .cell::after {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 1px;
    background: var(--_line);
    pointer-events: none;
  }
  :host([grid-lines-visibility='vertical']) .row,
  :host([grid-lines-visibility='none']) .row {
    border-block-end: none;
  }
  :host(:state(fills-height)) .row:last-child {
    border-block-end-color: transparent;
  }
  :host([grid-lines-visibility='horizontal']) .cell::after,
  :host([grid-lines-visibility='none']) .cell::after,
  :host(:state(fills-width)) .cell:last-of-type::after {
    display: none;
  }

  .indicator {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 2px;
    width: 3px;
    height: 16px;
    margin-block: auto;
    border-radius: 1.5px;
    background: var(--_indicator);
    opacity: 0;
    pointer-events: none;
  }
  .selected .indicator {
    opacity: 1;
    transition: ${transition(['opacity'], 'faster', 'linear')};
  }

  .empty {
    flex: 1 1 auto;
    display: grid;
    place-items: center;
  }
  .empty[hidden] {
    display: none;
  }

  .live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* FocusVisualMargin 0: the ring is inside. */
  .focus-ring {
    inset: 3px;
    border-radius: max(0px, calc(var(--win-corner-radius-control) - 2px));
  }
  :host(:not([grid-lines-visibility='vertical'], [grid-lines-visibility='none'])) .row .focus-ring {
    inset-block-end: 2px;
  }
  .head:focus-visible .focus-ring,
  .row:focus-visible .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  /* --- Colors ---------------------------------------------------------------- */

  :host {
    --_outline: ${brush('tabular-surface-outer-border-brush', 'card-stroke-color-default')};
    --_band: var(--win-tabular-surface-header-background, light-dark(#00000026, #ffffff26));
    --_separator: ${brush('tabular-surface-header-separator', 'divider-stroke-color-default')};
    --_line: ${brush('tabular-surface-grid-line-stroke', 'divider-stroke-color-default')};
    --_grip: ${brush('resize-gripper-separator', 'control-strong-fill-color-default')};
    --_indicator: ${brush('tabular-surface-selection-indicator-fill', 'accent-fill-color-default')};
    --_head-bg: transparent;
    --_head-fg: var(--win-text-fill-color-primary);
  }
  :host([disabled]) {
    --_indicator: ${brush('tabular-surface-selection-indicator-fill-disabled', 'text-fill-color-disabled')};
    --_head-fg: var(--win-text-fill-color-disabled);
  }
  :host(:state(enabled)) .head.sortable:hover {
    --_head-bg: ${brush('tabular-surface-header-background-pointer-over', 'subtle-fill-color-secondary')};
    --_head-fg: ${brush('tabular-surface-header-foreground-pointer-over', 'text-fill-color-primary')};
  }
  :host(:state(enabled)) .head.sortable:active {
    --_head-bg: ${brush('tabular-surface-header-background-pressed', 'subtle-fill-color-tertiary')};
    --_head-fg: ${brush('tabular-surface-header-foreground-pressed', 'text-fill-color-primary')};
  }

  ${states(['.row', ':host(:state(enabled)) .row:hover', ':host(:state(enabled):not(:state(control-pressed))) .row:active', ':host([disabled]) .row'], {
    '--_bg': [
      'tabular-surface-row-background',
      'subtle-fill-color-transparent',
      'subtle-fill-color-secondary',
      'subtle-fill-color-tertiary',
      'subtle-fill-color-transparent',
    ],
    '--_fg': [
      'tabular-surface-row-foreground',
      'text-fill-color-primary',
      'text-fill-color-primary',
      'text-fill-color-primary',
      'text-fill-color-disabled',
    ],
  })}
  /* RowBackground, and AlternatingRowBackground for every second row. */
  .row {
    --_bg: var(--win-table-view-row-background, ${brush('tabular-surface-row-background', 'subtle-fill-color-transparent')});
  }
  .row.alternate {
    --_bg: var(
      --win-table-view-alternating-row-background,
      var(--win-table-view-row-background, ${brush('tabular-surface-row-background', 'subtle-fill-color-transparent')})
    );
  }
  ${states(['.row.selected', ':host(:state(enabled)) .row.selected:hover', ':host(:state(enabled):not(:state(control-pressed))) .row.selected:active', ''], {
    '--_bg': [
      'tabular-surface-row-background-selected',
      'subtle-fill-color-secondary',
      'subtle-fill-color-tertiary',
      'subtle-fill-color-secondary',
      '',
    ],
    '--_fg': [
      'tabular-surface-row-foreground-selected',
      'text-fill-color-primary',
      'text-fill-color-primary',
      'text-fill-color-primary',
      '',
    ],
  })}
  @media (forced-colors: active) {
    .surface {
      forced-color-adjust: none;
      --_outline: CanvasText;
      --_band: Canvas;
      --_separator: CanvasText;
      --_line: CanvasText;
      --_grip: Highlight;
      --_indicator: HighlightText;
      --_head-fg: CanvasText;
    }
    .row {
      --_bg: Canvas;
      --_fg: CanvasText;
    }
    :host(:state(enabled)) .head.sortable:hover,
    :host(:state(enabled)) .head.sortable:active {
      --_head-bg: Highlight;
      --_head-fg: HighlightText;
    }
    .row.selected,
    :host(:state(enabled)) .row:hover,
    :host(:state(enabled)) .row.selected:hover,
    :host(:state(enabled):not(:state(control-pressed))) .row:active,
    :host(:state(enabled):not(:state(control-pressed))) .row.selected:active {
      --_bg: Highlight;
      --_fg: HighlightText;
    }
    :host([disabled]) .surface {
      --_indicator: GrayText;
      --_head-fg: GrayText;
    }
    :host([disabled]) .row {
      --_bg: Canvas;
      --_fg: GrayText;
    }
  }
`;
