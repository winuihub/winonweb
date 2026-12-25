import { css } from 'lit';
import { states } from '../base/brushes.js';

/**
 * WinUI MUX_TreeViewItemStyle (TreeViewItem.xaml and TreeView_themeresources.xaml, WinUI 2.7.2).
 *
 * A row of 28 with Margin 4,2 and CornerRadius 4: rows are 32 apart. In it, each level 16 further on:
 * the check box (in the multiple mode; 20 wide in a box of 32, 10 from the edge), the chevron (8 high
 * in 12, with 14 on both sides, or after a check box only behind it) and the content, at least 20 high.
 * Padding 0,3,0,5; in the multiple mode 0, where the check box makes the row 28 high.
 *
 *   rest      SubtleFillColorTransparent    selected  SubtleFillColorSecondary
 *   hover     SubtleFillColorSecondary      hover     SubtleFillColorTertiary
 *   pressed   SubtleFillColorTertiary       pressed   SubtleFillColorSecondary
 *
 * Text and chevron: TextFillColorPrimary, pressed Secondary, disabled Disabled. The indicator is 3 by
 * 16 at the start of the row, whatever the level. FocusVisualMargin 0,-1.
 *
 * In the multiple mode a selected item has its fill in front of that of the row, which goes on to show
 * hover and press; there is no indicator. Only fully selected items have the fill.
 *
 * Nothing here moves: the running TreeView shows and hides children at once.
 */
export const treeViewItemStyles = css`
  :host {
    /* The margins of the rows do not collapse. */
    display: flow-root;
    flex: none;
    white-space: nowrap;
  }

  .row {
    position: relative;
    margin: 2px 4px;
    padding-block: 3px 5px;
    border-radius: var(--win-corner-radius-control);
    background: var(--_bg);
    color: var(--_fg);
  }
  :host(:state(check-box)) .row {
    padding-block: 0;
  }

  .indicator {
    position: absolute;
    inset-block: 3px 5px;
    inset-inline-start: 0;
    width: 3px;
    height: 16px;
    margin-block: auto;
    border-radius: 1.5px;
    background: var(--_indicator);
    opacity: 0;
  }
  :host([selected]:state(indicator)) .indicator {
    opacity: 1;
  }

  .line {
    display: flex;
    align-items: center;
    border-radius: var(--win-corner-radius-control);
  }
  :host([selected]:state(check-box)) .line {
    background: var(--win-tree-view-item-background-selected, var(--win-subtle-fill-color-secondary));
  }

  .check-box {
    flex: none;
    width: 32px;
    min-width: 32px;
    margin-inline-start: 10px;
  }
  .check-box::part(base) {
    min-height: 28px;
  }

  .chevron {
    flex: none;
    display: grid;
    align-self: stretch;
    align-content: center;
    box-sizing: content-box;
    width: 12px;
    padding-inline: 14px;
    font: 400 8px/12px var(--win-font-family-icons);
    text-align: center;
  }
  :host(:state(check-box)) .chevron {
    padding-inline-start: 0;
  }
  :host(:not(:state(parent))) .chevron {
    visibility: hidden;
  }

  .presenter {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 20px;
  }
  /* Cut off at the end of the row, without "...". */
  .content {
    position: relative;
    overflow-x: clip;
    line-height: var(--win-text-block-line-height, 1.330078);
  }
  /* The half pixel is DirectWrite's baseline (see info-bar.styles.ts). */
  .content.text {
    top: 0.5px;
  }

  .children[hidden] {
    display: none;
  }

  .focus-ring {
    inset: 0 -1px;
    border-radius: calc(var(--win-corner-radius-control) - 1.5px);
  }

  /* --- States ---------------------------------------------------------------- */

  /* Of the row and not of the host, which has the children in it. */
  ${states(['.row', ':host(:state(interactive)) .row:hover', ':host(:state(interactive):not(:state(control-pressed))) .row:active', ':host(:state(disabled)) .row'], {
    '--_bg': [
      'tree-view-item-background',
      'subtle-fill-color-transparent',
      'subtle-fill-color-secondary',
      'subtle-fill-color-tertiary',
      'subtle-fill-color-disabled',
    ],
    '--_fg': [
      'tree-view-item-foreground',
      'text-fill-color-primary',
      'text-fill-color-primary',
      'text-fill-color-secondary',
      'text-fill-color-disabled',
    ],
  })}
  ${states(
    [
      ':host([selected]:state(indicator)) .row',
      ':host([selected]:state(indicator):state(interactive)) .row:hover',
      ':host([selected]:state(indicator):state(interactive):not(:state(control-pressed))) .row:active',
      ':host([selected]:state(indicator):state(disabled)) .row',
    ],
    {
      '--_bg': [
        'tree-view-item-background-selected',
        'subtle-fill-color-secondary',
        'subtle-fill-color-tertiary',
        'subtle-fill-color-secondary',
        'subtle-fill-color-disabled',
      ],
      '--_fg': [
        'tree-view-item-foreground-selected',
        'text-fill-color-primary',
        'text-fill-color-primary',
        'text-fill-color-secondary',
        'text-fill-color-disabled',
      ],
      '--_indicator': [
        'tree-view-item-selection-indicator-foreground',
        'accent-fill-color-default',
        'accent-fill-color-default',
        'accent-fill-color-default',
        'text-fill-color-disabled',
      ],
    },
  )}

  /* High contrast: WinUI's HighContrast TreeViewItem brushes, and a border of 1 around the row. */
  @media (forced-colors: active) {
    .row {
      forced-color-adjust: none;
      border: 1px solid var(--_stroke);
      --_bg: Canvas;
      --_fg: ButtonText;
      --_stroke: Canvas;
    }
    .line {
      margin: 1px;
      border: 1px solid transparent;
    }
    .focus-ring {
      inset: -1px -2px;
    }
    :host(:state(interactive)) .row:hover {
      --_bg: Canvas;
      --_fg: Highlight;
      --_stroke: Highlight;
    }
    :host(:state(interactive):not(:state(control-pressed))) .row:active {
      --_bg: Canvas;
      --_fg: Highlight;
      --_stroke: Canvas;
    }
    :host([selected]:state(indicator)) .row {
      --_bg: Canvas;
      --_fg: Highlight;
      --_stroke: Highlight;
      --_indicator: Highlight;
    }
    :host([selected]:state(indicator):state(interactive)) .row:hover {
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_stroke: ButtonText;
      --_indicator: ButtonText;
    }
    :host([selected]:state(indicator):state(interactive):not(:state(control-pressed))) .row:active {
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_stroke: ButtonFace;
      --_indicator: ButtonText;
    }
    :host([selected]:state(check-box)) .line {
      background: Canvas;
      border-color: ButtonText;
    }
    :host(:state(disabled)) .row,
    :host([selected]:state(indicator):state(disabled)) .row {
      --_bg: Canvas;
      --_fg: GrayText;
      --_stroke: Canvas;
      --_indicator: GrayText;
    }
    :host([selected]:state(indicator):state(disabled)) .row {
      --_stroke: GrayText;
    }
  }
`;
