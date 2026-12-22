import { css } from 'lit';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI TabView (generic.xaml, WinAppSDK WinUI 2.3.9), checked against the real control.
 *
 * The strip is 8 DIP of padding over tabs of at least 32. From its start: 2 for the header,
 * 2 before the tabs' scroller, 4, the tabs, 4, then the add button (32x24 in Margin 3,0,0,3)
 * and the footer with the rest of the width. A 1 DIP line (CardStrokeColorDefault) runs
 * along the bottom of all of it but the selected tab, and stops 2 short of that.
 *
 * A tab: a 1 DIP border, Padding 8,3,4,3 (8,3 without close button), a 16 icon, 10, the
 * title at 12, 4, and the close button (32x24). The selected one is 1 wider on either side.
 * Its fill is as wide as the tab, with corners of 8 and feet of 4 that turn outwards into
 * the line; its border lies outside the fill and ends where the feet begin.
 */
export const tabViewStyles = css`
  :host {
    display: flex;
    flex-direction: column;
    min-width: 0;
    --_line: var(--win-card-stroke-color-default);
    --_selected: var(--win-solid-background-fill-color-tertiary);
  }

  .strip {
    position: relative;
    flex: none;
    display: flex;
    min-width: 0;
  }

  /* --- The line along the bottom --- */

  .line {
    position: relative;
  }
  .line::before {
    content: '';
    position: absolute;
    bottom: 0;
    inset-inline: 0;
    height: var(--win-stroke-width-default);
    background: var(--_line);
  }
  .before-selected::before {
    inset-inline-end: 2px;
  }
  .after-selected::before {
    inset-inline-start: 2px;
  }
  .selected::before,
  .reordering > .line::before {
    display: none;
  }
  /* While a tab is off the strip one line runs under all of them (SingleBottomBorderLine). */
  .scroller:has(> .reordering) {
    background: linear-gradient(var(--_line), var(--_line)) bottom / 100% var(--win-stroke-width-default) no-repeat;
  }

  /* --- The strip's parts --- */

  .start,
  .end {
    flex: none;
    display: flex;
    flex-direction: column;
    min-width: 2px;
  }
  .end {
    flex: 1 0 auto;
    min-width: 0;
  }
  .start > ::slotted(*),
  .end > ::slotted(*) {
    flex: 1 0 auto;
  }
  .list {
    flex: 0 1 auto;
    display: flex;
    min-width: 0;
  }
  .gap {
    flex: none;
    width: 2px;
  }
  .scroller {
    flex: 0 1 auto;
    min-width: 0;
    overflow: auto hidden;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }
  .scroller::-webkit-scrollbar {
    display: none;
  }
  .tabs {
    position: relative;
    display: flex;
    padding-top: 8px;
  }
  .tablist {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .edge {
    flex: none;
    width: 4px;
  }

  /* --- Buttons --- */

  .button-box {
    flex: none;
    display: flex;
    align-items: flex-end;
    padding-bottom: 3px;
  }
  .add-box {
    padding-inline-start: 3px;
  }
  .back-box {
    padding-inline: 8px 3px;
  }
  .forward-box {
    padding-inline: 3px 8px;
  }
  .button {
    --_bg: transparent;
    --_fg: var(--win-text-fill-color-primary);
    position: relative;
    display: grid;
    place-items: center;
    flex: none;
    width: 32px;
    height: 24px;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--win-corner-radius-control);
    background: var(--_bg);
    color: var(--_fg);
    font: 400 12px/1 var(--win-font-family-icons);
    cursor: default;
    -webkit-appearance: none;
    appearance: none;
  }
  .button:hover {
    --_bg: var(--win-subtle-fill-color-secondary);
  }
  .button:active {
    --_bg: var(--win-subtle-fill-color-tertiary);
    --_fg: var(--win-text-fill-color-secondary);
  }
  .button:disabled {
    --_bg: transparent;
    --_fg: var(--win-text-fill-color-disabled);
  }
  .scroll {
    font-size: 8px;
  }
  .scroll:enabled {
    --_fg: var(--win-text-fill-color-secondary);
  }
  .scroll > span:dir(rtl) {
    scale: -1 1;
  }

  /* --- A tab --- */

  .item {
    position: relative;
    display: grid;
    flex: none;
    align-items: center;
    min-height: 32px;
  }
  .equal .item {
    flex: 0 1 auto;
    width: 240px;
    min-width: 100px;
  }
  .equal.held .item {
    flex: none;
    width: var(--_held);
  }
  .item.selected {
    z-index: 1;
  }
  .item.dragged {
    z-index: 2;
  }

  .tab {
    --_fg: var(--win-text-fill-color-secondary);
    grid-area: 1 / 1;
    align-self: stretch;
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    padding: 3px 8px;
    /* The fills stay inside it. */
    border: 1px solid transparent;
    border-radius: ${strokedRadius('overlay')} ${strokedRadius('overlay')} 0 0;
    background-clip: padding-box;
    outline: none;
    color: var(--_fg);
  }
  .selected > .tab {
    --_fg: var(--win-text-fill-color-primary);
    margin-inline: -1px;
  }
  .item:not(.selected):hover > .tab {
    background-color: var(--win-layer-on-mica-base-alt-fill-color-secondary);
  }
  .item:not(.selected) > .tab:active {
    --_fg: var(--win-text-fill-color-tertiary);
    background-color: var(--win-layer-on-mica-base-alt-fill-color-default);
  }
  .item.disabled > .tab {
    --_fg: var(--win-text-fill-color-disabled);
  }
  .item.disabled:not(.selected) > .tab {
    background-color: transparent;
  }
  .dragged > .tab {
    border-inline-width: 0;
  }

  .icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    margin-inline-end: 10px;
    font: 400 16px/1 var(--win-font-family-icons);
  }
  .icon img,
  .icon ::slotted(*) {
    display: block;
    max-width: 16px;
    max-height: 16px;
  }
  .text {
    flex: 0 1 auto;
    min-width: 0;
    margin-inline-start: calc(-1 * var(--_bearing, 0px));
    padding-inline-end: var(--_bearing, 0px);
    overflow: hidden;
    overflow: clip;
    white-space: nowrap;
    font-family: var(--win-font-family-caption);
    font-size: 12px;
    font-weight: var(--win-font-weight-regular);
    line-height: normal;
  }
  .selected .text {
    font-weight: var(--win-font-weight-semibold);
  }
  .compact .item:not(.selected) .text {
    display: none;
  }
  .compact .item:not(.selected) .icon {
    margin-inline-end: 0;
  }

  .close {
    grid-area: 1 / 1;
    justify-self: end;
    margin-inline-end: 5px;
  }
  .selected > .close {
    margin-inline-end: 4px;
  }
  .dragged > .close {
    margin-inline-end: 3px;
  }
  .item:has(> .close) > .tab {
    padding-inline-end: 40px;
  }
  /* CloseButtonOverlayMode OnPointerOver. The keyboard shows the button as the pointer does. */
  .overlay .item:not(.selected, :hover, :has(> :focus-visible)) > .close {
    display: none;
  }
  .overlay .item:not(.selected, :hover, :has(> :focus-visible)) > .tab {
    padding-inline-end: 8px;
  }

  .separator {
    position: absolute;
    inset-block: 8px;
    inset-inline-end: 0;
    width: var(--win-stroke-width-default);
    background: var(--win-divider-stroke-color-default);
  }
  .selected > .separator,
  .before-selected > .separator,
  .item:hover > .separator,
  .item:has(+ .item:hover) > .separator,
  .reordering .separator {
    display: none;
  }

  /* --- The selected tab's shape --- */

  .shape {
    position: absolute;
    inset: 0;
    border-radius: var(--win-corner-radius-overlay) var(--win-corner-radius-overlay) 0 0;
    background: var(--_selected);
  }
  .shape::before {
    content: '';
    position: absolute;
    inset: 0 calc(-1 * var(--win-stroke-width-default)) 5px;
    border: var(--win-stroke-width-default) solid var(--_line);
    border-bottom: 0;
    border-radius: ${strokedRadius('overlay')} ${strokedRadius('overlay')} 0 0;
  }
  .foot {
    position: absolute;
    bottom: 0;
    width: 4px;
    height: 4px;
    overflow: visible;
  }
  .foot.left {
    right: 100%;
  }
  .foot.right {
    left: 100%;
  }
  .foot-fill {
    fill: var(--_selected);
  }
  .foot-line {
    fill: var(--_line);
  }
  /* TabDragVisualContainer: a box of its own while the tab is off the strip. */
  .dragged > .shape {
    border: var(--win-stroke-width-default) solid var(--_line);
    border-radius: ${strokedRadius('overlay')};
    background-clip: padding-box;
  }
  .dragged > .shape::before,
  .dragged > .shape > .foot {
    display: none;
  }

  /* --- Focus --- */

  .tab:focus-visible::after,
  .button:focus-visible::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    border-radius: calc(var(--win-corner-radius-control) + 1px);
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }
  /* FocusVisualMargin 0: the ring lies inside the tab. */
  .tab:focus-visible::after {
    inset: 2px;
    border-radius: calc(var(--win-corner-radius-overlay) - 2px) calc(var(--win-corner-radius-overlay) - 2px) 0 0;
  }
  .selected > .tab:focus-visible::after {
    inset-block-end: 3px;
  }
  .button {
    outline: none;
  }

  /* --- The page --- */

  .content {
    flex: 1 1 auto;
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    min-height: 0;
  }
  .status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    :host {
      --_line: Highlight;
      --_selected: Canvas;
    }
    .tab,
    .shape,
    .foot,
    .line::before,
    .separator,
    .button {
      forced-color-adjust: none;
    }
    .tab {
      --_fg: CanvasText;
    }
    .separator {
      background: CanvasText;
    }
    .selected > .tab {
      --_fg: Highlight;
    }
    .item:not(.selected):hover > .tab,
    .item:not(.selected) > .tab:active {
      --_fg: HighlightText;
      background-color: Highlight;
    }
    .item.disabled > .tab {
      --_fg: GrayText;
    }
    .button {
      --_fg: ButtonText;
      --_bg: ButtonFace;
      border: 1px solid ButtonText;
    }
    .scroll:enabled {
      --_fg: ButtonText;
    }
    .button:hover,
    .button:active {
      --_fg: HighlightText;
      --_bg: Highlight;
      border-color: Highlight;
    }
    .button:disabled {
      --_fg: GrayText;
      --_bg: Canvas;
      border-color: GrayText;
    }
    .close {
      --_bg: transparent;
      border-color: transparent;
    }
    .close:hover,
    .close:active {
      --_fg: ButtonText;
      --_bg: ButtonFace;
      border-color: ButtonText;
    }
    .selected > .close:not(:hover) {
      --_fg: Highlight;
    }
    .item:not(.selected):hover > .close:not(:hover) {
      --_fg: HighlightText;
    }
    .close:disabled {
      --_fg: GrayText;
      --_bg: Canvas;
      border-color: transparent;
    }
    .tab:focus-visible::after,
    .button:focus-visible::after {
      outline-color: CanvasText;
    }
  }
`;
