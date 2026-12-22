import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI NavigationView (generic.xaml, WinAppSDK WinUI 2.3.9), checked against the Gallery.
 *
 * The pane is OpenPaneLength (320) or CompactPaneLength (48) wide and the content starts
 * exactly at its edge. Inside it, from the top: 1 DIP of border and 3 of margin, a row of
 * 40 for the back button, one for the toggle (40x36, Margin 4,2) with the pane header, the
 * auto suggest box (40 and 8 below), the custom content, the menu, and at the bottom the
 * pane footer (4 below) and the footer menu with the settings item, ending 4 from the edge.
 * The buttons are not in the pane but over it: in Minimal they sit side by side on the
 * content, and stay there while the pane slides in under them.
 *
 * Content: a 1 DIP CardStrokeColorDefault border on the top and the pane's side, and a
 * CornerRadius of 8 between them; only the top one, and no corner, in Minimal and Top.
 * Header Margin 56,44,0,0, 28 SemiBold.
 *
 * Pane fill: none, or AcrylicInAppFillColorDefault while it lies over the content, with a
 * DividerStrokeColorDefault border and a shadow.
 */
export const navigationViewStyles = css`
  :host {
    display: block;
    height: 100%;
    min-width: 0;
  }

  .root {
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    width: 100%;
    height: 100%;
  }
  /* Not otherwise: the open pane's shadow falls outside the view. */
  .root[data-sliding] {
    overflow: hidden;
    overflow: clip;
  }
  .root.top {
    grid-template-rows: auto minmax(0, 1fr);
  }
  .root > * {
    grid-area: 1 / 1;
  }

  /* --- The left pane --- */

  .nav {
    position: relative;
    z-index: 2;
    justify-self: start;
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    width: var(--_open);
    min-height: 0;
    pointer-events: none;
  }
  .nav > * {
    grid-area: 1 / 1;
    min-width: 0;
    min-height: 0;
    pointer-events: auto;
  }
  .closed.compact > .nav:not(.closing),
  .closed.expanded > .nav {
    width: var(--_compact);
  }
  .root:not(.overlay, .minimal, .top) > .nav:not(.closing) {
    background: ${brush('navigation-view-expanded-pane-background', 'solid-background-fill-color-transparent')};
  }
  /* The border lies over the shadow and outside the acrylic, so it is no CSS border: both
     layers are 1px smaller, and the shadow falls under the ring. */
  .fill,
  .shadow {
    z-index: -1; /* under what a page puts in the pane, which has no layer of its own */
    display: none;
    margin: var(--win-stroke-width-default);
    border-radius: 0;
    border-start-end-radius: calc(${strokedRadius('overlay')} - var(--win-stroke-width-default));
    border-end-end-radius: calc(${strokedRadius('overlay')} - var(--win-stroke-width-default));
    pointer-events: none;
  }
  .overlay > .nav > .fill,
  .closing > .fill {
    display: block;
    box-shadow: 0 0 0 var(--win-stroke-width-default) ${brush('navigation-view-item-separator-foreground', 'divider-stroke-color-default')};
    background: ${brush('navigation-view-default-pane-background', 'acrylic-in-app-fill-color-default-fallback')};
  }
  .overlay > .nav > .shadow,
  .closing > .shadow {
    display: block;
    /* PaneOverlayShadowDepth is 16, a tooltip's, where flyouts have 32. */
    box-shadow: var(--win-elevation-tooltip);
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .overlay > .nav > .fill,
    .closing > .fill {
      background-color: ${brush('navigation-view-default-pane-background', 'acrylic-in-app-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }

  .pane {
    display: flex;
    flex-direction: column;
    width: var(--_open);
    padding-block: 4px;
    overflow: hidden;
  }
  .closed.compact > .nav > .pane,
  .closed.expanded > .nav > .pane {
    width: var(--_compact);
  }
  .closed.minimal > .nav:not(.closing) > .pane {
    visibility: hidden;
  }

  /* The light dismiss layer, over the content and under the pane. */
  .dismiss {
    display: none;
    z-index: 1;
  }
  .overlay > .dismiss {
    display: block;
  }

  /* --- Buttons --- */

  .buttons {
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    align-self: start;
    justify-self: start;
    padding-top: 4px;
    pointer-events: none;
  }
  .minimal > .nav > .buttons {
    flex-direction: row;
  }
  .button {
    --_bg: ${brush('navigation-view-item-background', 'subtle-fill-color-transparent')};
    --_fg: ${brush('navigation-view-item-foreground', 'text-fill-color-primary')};
    flex: none;
    position: relative;
    display: flex;
    align-items: center;
    width: 40px;
    height: 36px;
    margin: 2px 4px;
    padding: 0;
    border: 0;
    border-radius: var(--win-corner-radius-control);
    background: var(--_bg);
    color: var(--_fg);
    font: inherit;
    text-align: start;
    outline: none;
    cursor: default;
    pointer-events: auto;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .button[hidden] {
    display: none;
  }
  .minimal > .nav > .buttons > .back {
    margin-inline-end: 0;
  }
  .back {
    --_bg: ${brush('navigation-view-back-button-background', 'subtle-fill-color-transparent')};
  }
  .button:hover {
    --_bg: ${brush('navigation-view-button-background-pointer-over', 'subtle-fill-color-secondary')};
    --_fg: ${brush('navigation-view-button-foreground-pointer-over', 'text-fill-color-primary')};
  }
  .button:active,
  .button.pressed {
    --_bg: ${brush('navigation-view-button-background-pressed', 'subtle-fill-color-tertiary')};
    --_fg: ${brush('navigation-view-button-foreground-pressed', 'text-fill-color-secondary')};
  }
  .button:disabled {
    --_bg: var(--win-subtle-fill-color-transparent);
    --_fg: ${brush('navigation-view-button-foreground-disabled', 'text-fill-color-disabled')};
  }
  .button-icon {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 16px;
    font: 16px/16px var(--win-font-family-icons);
  }
  .button-icon svg {
    display: block;
    width: 16px;
    height: 16px;
    overflow: visible;
  }
  .shaft {
    transform-origin: 7.5px 0;
  }
  .back .button-icon:dir(rtl) {
    transform: scaleX(-1);
  }
  .ring {
    position: absolute;
    inset: 3px;
    border-radius: max(0px, calc(var(--win-corner-radius-control) - 2px));
    pointer-events: none;
  }
  .button:focus-visible > .ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  /* With a title the toggle is as wide as the pane, and starts after a back or close
     button beside it. */
  .toggle.titled {
    width: calc(var(--_open) - 8px);
  }
  .minimal > .nav > .buttons > .back:not([hidden]) ~ .toggle.titled {
    width: calc(var(--_open) - 48px);
  }
  .title {
    min-width: 0;
    overflow: hidden;
    font-weight: var(--win-font-weight-semibold);
    line-height: var(--win-text-block-line-height, 1.330078);
    white-space: nowrap;
  }
  .toggle > .title {
    flex: 1 1 auto;
    position: relative;
    top: -0.5px;
    padding-inline-start: 3px;
  }

  /* --- Pane rows --- */

  .back-space {
    flex: none;
    height: 40px;
  }
  .head {
    flex: none;
    display: flex;
    align-items: center;
    min-width: 0;
  }
  .head.toggle-row {
    min-height: 40px;
    padding-inline-start: 48px;
  }
  .minimal > .nav .head.toggle-row.beside {
    padding-inline-start: 88px;
  }
  .head > .title {
    align-self: stretch;
    flex: none;
    display: flex;
    align-items: center;
    max-width: 100%;
    height: 40px;
    padding-inline-start: 16px;
  }
  .head > .pane-header {
    flex: 1 1 auto;
    min-width: 0;
  }
  .search {
    flex: none;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 40px;
    margin-bottom: 8px;
    padding-inline: 16px;
  }
  .search ::slotted(*) {
    width: 100%;
  }
  .search.collapsed {
    padding-inline: 0;
  }
  .custom {
    flex: none;
    min-width: 0;
  }
  .lists {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .list {
    flex: 0 1 auto;
    min-height: 0;
    overflow: hidden auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }
  .closed.compact > .nav .list,
  .closed.expanded > .nav .list {
    scrollbar-width: none;
  }
  /* The free room is the menu's: a list as tall as its items would cut off those that
     still slide up when others collapse. */
  .list.menu {
    flex-grow: 1;
  }
  .list.footer {
    flex-shrink: 0;
  }
  .split {
    flex: none;
    height: 1px;
    margin: 3px 0 6px;
    background: ${brush('navigation-view-item-separator-foreground', 'divider-stroke-color-default')};
  }
  .split[hidden] {
    display: none;
  }
  .pane-footer {
    flex: none;
    margin-bottom: 4px;
  }

  /* --- The top pane --- */

  .bar {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    height: 48px;
    margin-inline: 4px;
    min-width: 0;
  }
  .root.top::before {
    content: '';
    grid-area: 1 / 1;
    z-index: -1;
    background: ${brush('navigation-view-top-pane-background', 'solid-background-fill-color-transparent')};
  }
  .root.top > .content {
    grid-area: 2 / 1;
  }
  .bar > * {
    flex: none;
  }
  .bar > .button {
    margin: 0;
  }
  .bar > .title {
    margin-inline: 16px;
    top: 0;
  }
  .bar-menu,
  .bar-footer {
    display: flex;
    align-items: stretch;
    height: 48px;
  }
  .more {
    height: 40px;
    border-radius: 0;
  }
  .more > .ring {
    border-radius: 0;
  }
  .bar > .custom {
    flex: 1 1 0;
    min-width: 48px;
    overflow: hidden;
  }
  .custom-inner {
    width: max-content;
  }
  .bar > .search {
    min-width: 216px;
    margin: 0 4px;
    padding: 0;
  }
  .bar > .pane-footer {
    display: flex;
    align-items: center;
    margin: 0;
  }
  .popup {
    min-height: 0;
  }
  .popup > .surface {
    padding: 2px 0;
  }

  /* --- Content --- */

  .content {
    position: relative;
    z-index: 0;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    margin-inline-start: var(--_open);
    border: 0 solid ${brush('navigation-view-content-grid-border-brush', 'card-stroke-color-default')};
    border-block-start-width: var(--win-stroke-width-default);
    border-inline-start-width: var(--win-stroke-width-default);
    border-start-start-radius: ${strokedRadius('overlay')};
    background: ${brush('navigation-view-content-background', 'layer-fill-color-default')} padding-box;
    overflow: hidden;
    overflow: clip;
    -webkit-user-select: text;
    user-select: text;
    cursor: auto;
  }
  .compact > .content,
  .closed.expanded > .content {
    margin-inline-start: var(--_compact);
  }
  .minimal > .content,
  .top > .content,
  .no-pane > .content {
    margin-inline-start: 0;
    border-inline-start-width: 0;
    border-start-start-radius: 0;
  }
  .header {
    flex: none;
    min-height: 36px;
    margin: 44px 0 0 0;
    margin-inline-start: var(--_header-start, 56px);
    font: var(--win-type-title);
    /* WinUI sets no type ramp family here, so the optical size is the font size in points. */
    font-variation-settings: 'opsz' 21;
    line-height: var(--win-text-block-line-height, 1.330078);
  }
  .header-text {
    position: relative;
    top: 0.5px;
  }
  .header ::slotted(*) {
    font-variation-settings: normal;
  }
  .root.top > .content > .header {
    margin-inline-start: 56px;
  }
  .body {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    overflow: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    .popup.open,
    .popup.open > .surface {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    .overlay > .nav > .fill,
    .closing > .fill {
      forced-color-adjust: none;
      box-shadow: 0 0 0 var(--win-stroke-width-default) CanvasText;
      background: Canvas;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
    .button {
      forced-color-adjust: none;
      --_bg: transparent;
      --_fg: ButtonText;
    }
    .button:hover,
    .button:active {
      --_bg: Highlight;
      --_fg: HighlightText;
    }
    .button:disabled {
      --_bg: transparent;
      --_fg: GrayText;
    }
    .split {
      background: CanvasText;
    }
  }
`;
