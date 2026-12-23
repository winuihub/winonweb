import { css } from 'lit';
import { states } from '../base/brushes.js';

/**
 * WinUI DefaultListViewItemStyle (generic.xaml, WinAppSDK WinUI 2.3.9) and what
 * ListViewItemPresenter draws (ListViewBaseItemChrome.cpp, the rounded chrome).
 *
 * MinHeight 40, MinWidth 88, Padding 16,0,12,0. The fill has Margin 4,2,4,2 and CornerRadius 4,
 * lies under the content and changes without a transition. Hover and press count on all of the
 * item, the margin around the fill too.
 *
 *   rest      SubtleFillColorTransparent    selected  SubtleFillColorSecondary
 *   hover     SubtleFillColorSecondary      hover     SubtleFillColorTertiary
 *   pressed   SubtleFillColorTertiary       pressed   SubtleFillColorSecondary
 *   disabled  none                          disabled  SubtleFillColorSecondary
 *
 * The text is TextFillColorPrimary in all of them. Disabled: the content has opacity 0.3, the
 * check box and the indicator have their own disabled colors.
 *
 * Single and Extended: the indicator, 3 wide and 4 from the edge, is 16 high, or 40 less than an
 * item higher than 56, and 6 less while it is pressed. Multiple: a check box of 20 in front, 14
 * from the edge, and the content 28 further on. FocusVisualMargin 1: the ring is inside the item.
 *
 * Two things differ between the template and the running control, which is what this follows: the
 * check mark keeps its color while pressed (not ListViewItemCheckPressedBrush), and the fill has
 * no transition. The running control also forgets to fade an item that is disabled from the
 * start; here it looks like one that is disabled later.
 */
export const listViewItemStyles = css`
  :host {
    display: flex;
    position: relative;
    align-items: center;
    flex: none;
    min-width: 88px;
    min-height: 40px;
    padding-block: 0;
    padding-inline: 16px 12px;
    /* Below the header of its group, which stays at the top of the list. */
    scroll-margin-block-start: var(--_header-room, 0);
    white-space: nowrap;
    color: var(--_fg);

    --_indicator-height: max(16px, 100% - 40px);
  }

  .fill {
    position: absolute;
    inset: 2px 4px;
    border-radius: var(--win-corner-radius-control);
    background: var(--_bg);
  }

  /* Cut off at the padding, without "...". What is higher than the item shows. */
  .content {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    overflow-x: clip;
    line-height: var(--win-text-block-line-height, 1.330078);
  }
  /* The half pixel is DirectWrite's baseline (see info-bar.styles.ts). */
  .content.text {
    top: 0.5px;
  }
  :host(:state(check-box)) .content {
    margin-inline-start: 28px;
  }

  /* It grows from its middle and fades out in place. */
  .indicator {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 4px;
    width: 3px;
    height: var(--_indicator-height);
    margin-block: auto;
    border-radius: 1.5px;
    background: var(--_indicator);
    opacity: 0;
    scale: 1 0;
    transition:
      opacity var(--win-duration-faster) linear,
      scale 0s var(--win-duration-faster);
  }
  :host([selected]:state(indicator)) .indicator {
    opacity: 1;
    scale: 1 1;
    transition:
      opacity var(--win-duration-faster) linear,
      scale var(--win-duration-fast) cubic-bezier(0.167, 0.167, 0, 1),
      height var(--win-duration-fast) var(--win-easing-fast-out-slow-in);
  }

  .box-clip {
    position: absolute;
    inset-inline-start: 14px;
    top: calc(50% - 10px);
    width: 20px;
    height: 20px;
    overflow: hidden;
    visibility: hidden;
    pointer-events: none;
  }
  :host(:state(check-box)) .box-clip {
    visibility: visible;
  }
  .box {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border: var(--win-stroke-width-default) solid var(--_box-stroke);
    border-radius: 3.5px;
    background: var(--_box) padding-box;
    color: var(--_check);
    font: 400 16px/16px var(--win-font-family-icons);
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
    inset: 4px;
    border-radius: max(0px, calc(var(--win-corner-radius-control) - 3px));
  }

  /* --- States ---------------------------------------------------------------- */

  /* Pressed, but not when a control inside the item is what is pressed. */
  ${states(
    [':host', ':host(:hover:state(interactive))', ':host(:active:state(interactive):not(:state(control-pressed)))', ':host(:state(disabled))'],
    {
      '--_bg': ['list-view-item-background', 'subtle-fill-color-transparent', 'subtle-fill-color-secondary', 'subtle-fill-color-tertiary', ''],
      '--_fg': ['list-view-item-foreground', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-primary', ''],
      '--_box': ['list-view-item-check-box*-brush', 'control-alt-fill-color-secondary'],
      '--_box-stroke': [
        'list-view-item-check-box*-border-brush',
        'control-strong-stroke-color-default',
        'control-strong-stroke-color-default',
        'control-strong-stroke-color-default',
        'control-strong-stroke-color-disabled',
      ],
      '--_check': [
        'list-view-item-check*-brush',
        'text-on-accent-fill-color-primary',
        '',
        'text-on-accent-fill-color-secondary',
        'text-on-accent-fill-color-disabled',
      ],
      '--_indicator': [
        'list-view-item-selection-indicator*-brush',
        'accent-fill-color-default',
        'accent-fill-color-default',
        'accent-fill-color-default',
        'accent-fill-color-disabled',
      ],
    },
  )}
  ${states(
    [
      ':host([selected])',
      ':host([selected]:hover:state(interactive))',
      ':host([selected]:active:state(interactive):not(:state(control-pressed)))',
      ':host([selected]:state(disabled))',
    ],
    {
      '--_bg': [
        'list-view-item-background-selected',
        'subtle-fill-color-secondary',
        'subtle-fill-color-tertiary',
        'subtle-fill-color-secondary',
        'subtle-fill-color-secondary',
      ],
      '--_fg': ['list-view-item-foreground-selected', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-primary', ''],
      '--_box': [
        'list-view-item-check-box-selected*-brush',
        'accent-fill-color-default',
        'accent-fill-color-secondary',
        'accent-fill-color-tertiary',
        'accent-fill-color-disabled',
      ],
    },
  )}
  :host([selected]:active:state(interactive):not(:state(control-pressed))) {
    --_indicator-height: calc(max(16px, 100% - 40px) - 6px);
  }
  :host(:state(disabled)) .content {
    opacity: 0.3;
  }

  /* High contrast: WinUI's HighContrast ListViewItem brushes. */
  @media (forced-colors: active) {
    :host {
      forced-color-adjust: none;
      --_bg: transparent;
      --_fg: ButtonText;
      --_indicator: HighlightText;
      --_box: ButtonFace;
      --_box-stroke: ButtonText;
      --_check: CanvasText;
    }
    :host([selected]),
    :host(:hover:state(interactive)),
    :host(:active:state(interactive):not(:state(control-pressed))) {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_indicator: HighlightText;
      --_box: ButtonFace;
      --_box-stroke: ButtonText;
      --_check: CanvasText;
    }
    :host([selected]),
    :host([selected]:hover:state(interactive)),
    :host([selected]:active:state(interactive):not(:state(control-pressed))) {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_box: Canvas;
      --_check: CanvasText;
    }
    :host(:state(disabled)) {
      --_bg: transparent;
      --_fg: GrayText;
      --_indicator: GrayText;
      --_check: GrayText;
    }
    :host([selected]:state(disabled)) {
      --_bg: transparent;
      --_fg: GrayText;
      --_box: Canvas;
    }
    :host(:state(disabled)) .content {
      opacity: 1;
    }
  }
`;
