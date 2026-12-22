import { css } from 'lit';

/**
 * WinUI DefaultListViewItemStyle (generic.xaml, WinAppSDK WinUI 2.3.9), as the suggestions
 * list shows it: no check boxes, and the keyboard never moves focus into it.
 *
 * A row is 40 (ListViewItemMinHeight) with Padding 16,0,12,0. Its fill has Margin 4,2,4,2 and
 * CornerRadius 4 (ListViewItemCornerRadius). Text is cut off at the padding, without "...".
 *
 *   rest      SubtleFillColorTransparent    selected  SubtleFillColorSecondary
 *   hover     SubtleFillColorSecondary      hover     SubtleFillColorTertiary
 *   pressed   SubtleFillColorTertiary       pressed   SubtleFillColorSecondary
 *
 * Text is TextFillColorPrimary in all of them. The selected row has the 3 x 16 accent
 * indicator (radius 1.5) at the fill's left edge, 10 high while it is pressed.
 */
export const autoSuggestBoxItemStyles = css`
  :host {
    --_bg: var(--win-subtle-fill-color-transparent);
    --_fg: var(--win-text-fill-color-primary);
    --_indicator: var(--win-accent-fill-color-default);
    display: flex;
    position: relative;
    align-items: center;
    flex: none;
    min-width: 88px;
    min-height: 40px;
    padding-inline: 16px 12px;
    color: var(--_fg);
  }
  .fill {
    position: absolute;
    inset: 2px 4px;
    border-radius: var(--win-corner-radius-control);
    background: var(--_bg);
  }
  .indicator {
    position: absolute;
    inset-inline-start: 4px;
    top: calc(50% - 8px);
    width: 3px;
    height: 16px;
    border-radius: 1.5px;
    background: var(--_indicator);
  }
  .indicator[hidden] {
    display: none;
  }
  /* The half pixel is DirectWrite's baseline (see info-bar.styles.ts). */
  .content {
    position: relative;
    top: 0.5px;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
  }

  :host(:hover) {
    --_bg: var(--win-subtle-fill-color-secondary);
  }
  :host(:active) {
    --_bg: var(--win-subtle-fill-color-tertiary);
  }
  :host(:state(selected)) {
    --_bg: var(--win-subtle-fill-color-secondary);
  }
  :host(:state(selected):hover) {
    --_bg: var(--win-subtle-fill-color-tertiary);
  }
  :host(:state(selected):active) {
    --_bg: var(--win-subtle-fill-color-secondary);
  }
  :host(:active) .indicator {
    top: calc(50% - 5px);
    height: 10px;
  }

  /* High contrast: WinUI's HighContrast ListViewItem brushes. */
  @media (forced-colors: active) {
    :host {
      forced-color-adjust: none;
      --_bg: transparent;
      --_fg: ButtonText;
      --_indicator: HighlightText;
    }
    :host(:is(:hover, :active, :state(selected))) {
      --_bg: Highlight;
      --_fg: HighlightText;
    }
  }
`;
