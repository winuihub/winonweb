import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * WinUI NavigationViewItem and its presenters (generic.xaml, WinAppSDK WinUI 2.3.9):
 * MUX_NavigationViewItemPresenterStyleWhenOnLeftPane, ...WhenOnTopPane and
 * ...WhenOnTopPaneOverflow, with their icon-only and content-only states. One row serves
 * all three; `left`, `top` and `overflow` on `.row` say which.
 *
 * Left: MinHeight 36 and Margin 4,2 (a pitch of 40), CornerRadius 4. The icon is a 16 DIP
 * box centred in a column of CompactPaneLength - 8 (8 without an icon), the content has
 * Margin 4,-1,8,-1, and a 14 DIP end margin which the 40 DIP chevron column takes over
 * (Margin 0,0,-14,0). Each level below the top moves everything but the fill by 31.
 * Top: 44 high with Margin 4,2; icon Margin 12,0,0,0; content 8,-1,12,-1 (12,-1 without an
 * icon); chevron Margin -16,0,0,0 (-12). An item with only an icon is a 36 DIP square,
 * Margin 2. Overflow: 36 high, its fill without a margin or rounded corners (the focus ring
 * has them).
 *
 *              rest         hover       pressed     selected    selected hover / pressed
 *   Left       transparent  Secondary   Tertiary    Secondary   Tertiary / Secondary
 *   Top        transparent  Secondary   Tertiary    transparent transparent
 *   Overflow   as Left
 *
 * (SubtleFillColor*.) The text and icon are TextFillColorPrimary, Secondary while pressed.
 * Disabled is an Opacity of 0.3 on the left, TextFillColorDisabled elsewhere. The
 * selection indicator is AccentFillColorDefault: 3x16 on the left (radius 2), 16x3 on top,
 * 2x24 in the overflow menu.
 */
export const navigationViewItemStyles = css`
  :host {
    display: flow-root;
    flex: none;
  }
  :host(:state(top)) {
    display: flex;
  }

  .row {
    --_bg: ${brush('navigation-view-item-background', 'subtle-fill-color-transparent')};
    --_fg: ${brush('navigation-view-item-foreground', 'text-fill-color-primary')};
    --_indicator: ${brush('navigation-view-selection-indicator-foreground', 'accent-fill-color-default')};
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    min-height: var(--win-navigation-item-min-height, 36px);
    margin: 2px 4px;
    padding-inline: var(--_indent, 0px) 14px;
    border-radius: var(--win-corner-radius-control);
    background-color: var(--_bg);
    color: var(--_fg);
    outline: none;
    white-space: nowrap;
    touch-action: manipulation;
    cursor: default;
  }

  /* The default FocusVisualMargin of 0: both strokes lie inside the fill. */
  .ring {
    position: absolute;
    inset: 3px;
    border-radius: max(0px, calc(var(--win-corner-radius-control) - 2px));
    pointer-events: none;
  }
  .row:focus-visible > .ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  .indicator {
    position: absolute;
    inset-inline-start: var(--_indent, 0px);
    top: calc(50% - 8px);
    width: 3px;
    height: 16px;
    border-radius: 2px;
    background-color: var(--_indicator);
    opacity: 0;
    pointer-events: none;
  }
  .indicator.on {
    opacity: 1;
  }

  .icon {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: calc(var(--_win-nav-compact-length, 48px) - 8px);
    height: 16px;
    overflow: hidden;
    font: 16px/16px var(--win-font-family-icons);
  }
  .icon svg {
    display: block;
    width: 16px;
    height: 16px;
    overflow: visible;
  }
  .icon ::slotted(*) {
    display: block;
    max-width: 16px;
    max-height: 16px;
  }
  .no-icon > .icon {
    display: none;
  }
  .no-icon.left {
    padding-inline-start: calc(var(--_indent, 0px) + 8px);
  }

  .label {
    flex: 1 1 auto;
    min-width: 0;
    margin-inline: 4px 8px;
    overflow: hidden;
    line-height: var(--win-text-block-line-height, 1.330078);
  }
  /* DirectWrite's baseline: half a pixel lower than Skia's (see info-bar.styles.ts). */
  .label.text {
    position: relative;
    top: 0.5px;
  }
  .no-label > .label {
    display: none;
  }

  .badge {
    flex: none;
    display: none;
  }
  .has-badge > .badge {
    display: flex;
  }

  .chevron-box {
    flex: none;
    display: none;
    align-items: center;
    justify-content: center;
    align-self: stretch;
    width: 40px;
  }
  .has-chevron > .chevron-box {
    display: flex;
  }
  .has-chevron {
    padding-inline-end: 0;
  }
  .chevron {
    display: block;
    width: 12px;
    height: 12px;
    overflow: visible;
  }
  .expanded > .chevron-box > .chevron {
    rotate: 180deg;
  }

  /* --- Closed compact pane: the icon column only --- */

  .compact {
    padding-inline-end: 0;
  }
  .compact.has-icon > .label {
    display: none;
  }
  .compact > .label {
    margin-inline: 0;
  }
  .compact > .badge {
    position: absolute;
    top: 2px;
    inset-inline-end: 2px;
  }

  /* --- Top pane --- */

  .top {
    min-height: 44px;
    padding-inline: 0;
  }
  .top > .icon {
    width: 16px;
    margin-inline-start: 12px;
  }
  .top > .label {
    margin-inline: 8px 12px;
  }
  .top.no-icon > .label {
    margin-inline-start: 12px;
  }
  .top > .chevron-box {
    margin-inline-start: -16px;
  }
  .top.no-icon > .chevron-box {
    margin-inline-start: -12px;
  }
  /* As wide as the margin takes away: WinUI never makes the item narrower for a dot, and
     centers it in that room. */
  .top > .badge {
    justify-content: center;
    min-width: 14px;
    margin-inline: -16px 2px;
    margin-bottom: 13px;
    order: 1;
  }
  .top > .indicator {
    inset-inline-start: calc(50% - 8px);
    top: auto;
    bottom: 4px;
    width: 16px;
    height: 3px;
  }
  .top.no-label {
    min-height: 36px;
    min-width: 36px;
    margin: auto 2px;
  }
  .top.no-label > .icon {
    margin-inline: 10px;
  }
  .top.no-label > .chevron-box {
    margin-inline-start: 0;
  }

  /* --- A menu that drops from the top pane --- */

  .overflow {
    min-height: 36px;
    margin: 0;
    border-radius: 0;
  }
  .overflow > .icon {
    width: 16px;
    margin-inline-start: 16px;
  }
  .overflow > .label {
    margin-inline: 12px 20px;
  }
  .overflow.no-icon > .label {
    margin-inline-start: 16px;
  }
  .overflow > .chevron-box {
    margin-inline: -4px 6px;
  }
  .overflow > .indicator {
    inset-inline-start: calc(var(--_indent, 0px) + 4px);
    top: calc(50% - 12px);
    width: 2px;
    height: 24px;
    border-radius: var(--win-corner-radius-control);
  }

  /* --- States --- */

  .top,
  .overflow {
    --_fg: ${brush('top-navigation-view-item-foreground', 'text-fill-color-primary')};
  }
  .selected {
    --_bg: ${brush('navigation-view-item-background-selected', 'subtle-fill-color-secondary')};
    --_fg: ${brush('navigation-view-item-foreground-selected', 'text-fill-color-primary')};
  }
  .row:hover {
    --_bg: ${brush('navigation-view-item-background-pointer-over', 'subtle-fill-color-secondary')};
    --_fg: ${brush('navigation-view-item-foreground-pointer-over', 'text-fill-color-primary')};
  }
  .selected:hover {
    --_bg: ${brush('navigation-view-item-background-selected-pointer-over', 'subtle-fill-color-tertiary')};
    --_fg: ${brush('navigation-view-item-foreground-selected-pointer-over', 'text-fill-color-primary')};
  }
  .row.pressed {
    --_bg: ${brush('navigation-view-item-background-pressed', 'subtle-fill-color-tertiary')};
    --_fg: ${brush('navigation-view-item-foreground-pressed', 'text-fill-color-secondary')};
  }
  .selected.pressed {
    --_bg: ${brush('navigation-view-item-background-selected-pressed', 'subtle-fill-color-secondary')};
    --_fg: ${brush('navigation-view-item-foreground-selected-pressed', 'text-fill-color-secondary')};
  }
  .top:hover {
    --_bg: ${brush('top-navigation-view-item-background-pointer-over', 'subtle-fill-color-secondary')};
    --_fg: ${brush('top-navigation-view-item-foreground-pointer-over', 'text-fill-color-primary')};
  }
  .top.pressed {
    --_bg: ${brush('top-navigation-view-item-background-pressed', 'subtle-fill-color-tertiary')};
    --_fg: ${brush('top-navigation-view-item-foreground-pressed', 'text-fill-color-secondary')};
  }
  .top.selected {
    --_bg: ${brush('top-navigation-view-item-background-selected', 'subtle-fill-color-transparent')};
    --_fg: ${brush('top-navigation-view-item-foreground-selected', 'text-fill-color-primary')};
  }
  .top.selected:hover {
    --_bg: ${brush('top-navigation-view-item-background-selected-pointer-over', 'subtle-fill-color-transparent')};
    --_fg: ${brush('top-navigation-view-item-foreground-selected-pointer-over', 'text-fill-color-primary')};
  }
  .top.selected.pressed {
    --_bg: ${brush('top-navigation-view-item-background-selected-pressed', 'subtle-fill-color-transparent')};
    --_fg: ${brush('top-navigation-view-item-foreground-selected-pressed', 'text-fill-color-secondary')};
  }
  .row.disabled {
    --_bg: ${brush('navigation-view-item-background-disabled', 'subtle-fill-color-transparent')};
  }
  /* WinUI's disabled item on the left is the one at rest, at this opacity. */
  .left.disabled {
    --_fg: ${brush('navigation-view-item-foreground', 'text-fill-color-primary')};
    opacity: 0.3;
  }
  .top.disabled,
  .overflow.disabled {
    --_fg: ${brush('top-navigation-view-item-foreground-disabled', 'text-fill-color-disabled')};
  }

  /* --- Children --- */

  .group[hidden] {
    display: none;
  }
  .popup {
    min-height: 0;
    flex-direction: column;
  }
  .popup > .surface {
    padding: 2px 0;
  }

  @media (forced-colors: active) {
    .row {
      forced-color-adjust: none;
      --_bg: transparent;
      --_fg: ButtonText;
      --_indicator: Highlight;
    }
    .selected,
    .top.selected,
    .row:hover,
    .row.pressed,
    .selected:hover {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_indicator: HighlightText;
    }
    .row.disabled {
      --_bg: transparent;
      --_fg: GrayText;
      opacity: 1;
    }
  }
`;

/**
 * NavigationViewItemHeader: 14 SemiBold TextFillColorSecondary, 40 high with Margin 16,0
 * (12,0 on top and in its menus). In a closed compact pane the text fades out and the
 * height goes to 0; opening fades it back in from 100 to 200ms.
 */
export const navigationViewItemHeaderStyles = css`
  :host {
    display: flex;
    align-items: center;
    flex: none;
    height: 40px;
    padding-inline: calc(16px + var(--_indent, 0px)) 16px;
    overflow: hidden;
    font-weight: var(--win-font-weight-semibold);
    line-height: var(--win-text-block-line-height, 1.330078);
    color: ${brush('navigation-view-item-header-foreground', 'text-fill-color-secondary')};
    white-space: nowrap;
  }
  .text {
    position: relative;
    top: 0.5px;
    opacity: 1;
    animation: win-nav-header-in 100ms cubic-bezier(0, 0.35, 0.15, 1) 100ms backwards;
  }
  @keyframes win-nav-header-in {
    from {
      opacity: 0;
    }
  }
  :host(:state(top)),
  :host(:state(overflow)) {
    padding-inline: 12px;
  }
  :host(:state(top)) {
    height: 48px;
  }
  :host(:state(top)) .text,
  :host(:state(overflow)) .text {
    animation: none;
  }
  :host(:state(compact)) {
    height: 0;
  }
  :host(:state(compact)) .text {
    display: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .text {
      animation: none;
    }
  }
`;

/** NavigationViewItemSeparator: 1 DIP with Margin 0,3,0,4; on top 1x24 with Margin 3,0,4,0. */
export const navigationViewItemSeparatorStyles = css`
  :host {
    display: block;
    flex: none;
    height: 1px;
    margin: 3px 0 4px;
    margin-inline-start: var(--_indent, 0px);
    background-color: ${brush('navigation-view-item-separator-foreground', 'divider-stroke-color-default')};
  }
  :host(:state(top)) {
    align-self: center;
    background-color: ${brush('top-navigation-view-item-separator-foreground', 'divider-stroke-color-default')};
    width: 1px;
    height: 24px;
    margin: 0;
    margin-inline: 3px 4px;
  }
  @media (forced-colors: active) {
    :host {
      background-color: CanvasText;
    }
  }
`;
