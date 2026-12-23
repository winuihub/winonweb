import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * WinUI DefaultBreadcrumbBarItemStyle (generic.xaml, WinAppSDK WinUI 2.3.9): what an item and
 * the "..." button share.
 *
 * A button with padding 1,3 around a line of 20, or of the font's own height when that is
 * more, and after it a chevron of 12 in BreadcrumbBarChevronPadding 2,0. The chevron keeps its
 * size and color whatever the item's are. FocusVisualMargin -3: the ring goes around the
 * button, without the chevron.
 *
 * Foreground (rest | pointer over | pressed | disabled):
 *   TextFillColor{Primary|Secondary|Tertiary|Disabled}
 * The last item is no button: it has none of these, and is not faded when the bar is disabled.
 */
export const breadcrumbButtonStyles = css`
  .button {
    position: relative;
    display: block;
    flex: 0 1 auto;
    min-width: 0;
    margin: 0;
    padding: 3px 1px;
    border: 0;
    background: none;
    color: var(--_fg);
    font: inherit;
  }
  /* With items in the menu WinUI draws the 3px ring within the bar instead of around it. */
  .focus-ring {
    inset-block: var(--_ring-block, 0);
    inset-inline: 0;
  }
  .chevron {
    flex: none;
    padding-inline: 2px;
    color: ${brush('breadcrumb-bar-normal-foreground-brush', 'text-fill-color-primary')};
    font-family: var(--win-font-family-icons);
    font-size: 12px;
    line-height: 12px;
  }
  .chevron::before {
    content: '\\E974';
  }
  .chevron:dir(rtl)::before {
    content: '\\E973';
  }

  /* WinUI's HighContrast dictionary. */
  @media (forced-colors: active) {
    .button,
    .chevron {
      forced-color-adjust: none;
    }
    .chevron {
      color: ButtonText;
    }
  }
`;

export const breadcrumbBarItemStyles = css`
  /* A click beside the text or on the chevron is not a click on the item. */
  :host {
    --_fg: ${brush('breadcrumb-bar-normal-foreground-brush', 'text-fill-color-primary')};
    display: flex;
    align-items: center;
    flex: none;
    min-width: 0;
    font: inherit;
    white-space: nowrap;
    pointer-events: none;
  }
  .button {
    pointer-events: auto;
  }
  .label {
    display: block;
    max-width: 100%;
    overflow-x: clip;
  }
  .text {
    display: block;
    width: max-content;
    /* WinUI's LineHeight of 20 adds its space below the text, so this is no line-height. */
    min-height: 20px;
    line-height: 1.330078em;
  }
  .link {
    display: none;
  }

  :host(:hover) {
    --_fg: ${brush('breadcrumb-bar-hover-foreground-brush', 'text-fill-color-secondary')};
  }
  :host(:active),
  :host(:state(pressed)) {
    --_fg: ${brush('breadcrumb-bar-pressed-foreground-brush', 'text-fill-color-tertiary')};
  }
  :host(:state(disabled)) {
    --_fg: ${brush('breadcrumb-bar-disabled-foreground-brush', 'text-fill-color-disabled')};
  }
  :host(:state(last)) {
    --_fg: ${brush('breadcrumb-bar-current-normal-foreground-brush', 'text-fill-color-primary')};
    flex-shrink: 1;
  }
  :host(:state(last)) .focus-ring {
    inset-inline-end: var(--_ring-end, 0);
  }
  :host(:state(last)) .chevron {
    display: none;
  }
  :host(:state(overflowed)) {
    display: none;
  }

  @media (forced-colors: active) {
    :host,
    :host(:state(last)) {
      --_fg: ButtonText;
    }
    :host(:hover:not(:state(last))),
    :host(:active:not(:state(last))),
    :host(:state(pressed):not(:state(last))) {
      --_fg: Highlight;
    }
    :host(:state(disabled):not(:state(last))) {
      --_fg: GrayText;
    }
  }
`;

/**
 * BreadcrumbLayout: the items in a row, centered on each other. When they do not fit, the
 * first ones go into the menu of a "..." button. That button is an icon in the size of the
 * text with a padding of 3.
 *
 * The menu is a Flyout and no MenuFlyout in WinUI: its rows have a margin of 5,3 and a padding
 * of 11,7,11,9, it is at least 96 wide with its border, and it slides in.
 */
export const breadcrumbBarStyles = css`
  :host {
    display: block;
    min-width: 0;
  }
  /* As wide as everything together, so that a bar that fits its content does not shrink with
     what it hides. */
  .natural {
    max-width: 100%;
    height: 0;
  }
  .items {
    display: flex;
    align-items: center;
  }
  .items.measuring {
    width: max-content;
  }

  .more {
    --_fg: ${brush('breadcrumb-bar-normal-foreground-brush', 'text-fill-color-primary')};
    display: flex;
    flex: none;
    align-items: center;
  }
  .more.off {
    position: absolute;
    visibility: hidden;
  }
  .more .button {
    padding: 6px 4px;
    font-family: var(--win-font-family-icons);
    font-weight: 400;
    line-height: 1;
    outline: none;
  }
  .more .focus-ring {
    inset-inline-start: 3px;
  }
  .more .button:hover {
    --_fg: ${brush('breadcrumb-bar-hover-foreground-brush', 'text-fill-color-secondary')};
  }
  .more .button:active {
    --_fg: ${brush('breadcrumb-bar-pressed-foreground-brush', 'text-fill-color-tertiary')};
  }
  .more .button:disabled {
    --_fg: ${brush('breadcrumb-bar-disabled-foreground-brush', 'text-fill-color-disabled')};
  }
  .more .button:focus-visible .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }
  /* The bar's own ring belongs to whatever has focus inside it. */
  :host(:focus-visible) .more .button:not(:focus-visible) .focus-ring {
    box-shadow: none;
    outline: none;
  }

  /* It slides in over the button: without the last animation the row that passes under the
     pointer stays hovered. */
  .menu::part(menu) {
    min-width: calc(96px - 2 * var(--win-stroke-width-default)); /* 96 with its border, which is outside */
    padding-block: 1px;
    animation:
      win-breadcrumb-slide 367ms cubic-bezier(0.1, 0.9, 0.2, 1),
      win-breadcrumb-pass 150ms,
      win-breadcrumb-fade 83ms linear 83ms backwards;
  }
  /* The rows have names of their own in WinUI, and no MenuFlyout's. */
  .menu {
    --win-menu-flyout-presenter-border-brush: ${brush('breadcrumb-bar-ellipsis-flyout-presenter-border-brush', 'surface-stroke-color-flyout')};
    --win-menu-flyout-item-background: ${brush('breadcrumb-bar-ellipsis-drop-down-item-background', 'subtle-fill-color-transparent')};
    --win-menu-flyout-item-background-pointer-over: ${brush('breadcrumb-bar-ellipsis-drop-down-item-background-pointer-over', 'subtle-fill-color-secondary')};
    --win-menu-flyout-item-background-pressed: ${brush('breadcrumb-bar-ellipsis-drop-down-item-background-pressed', 'subtle-fill-color-tertiary')};
    --win-menu-flyout-item-foreground: ${brush('breadcrumb-bar-foreground-brush', 'text-fill-color-primary')};
    --win-menu-flyout-item-foreground-pointer-over: ${brush('breadcrumb-bar-ellipsis-drop-down-item-foreground-pointer-over', 'text-fill-color-primary')};
    --win-menu-flyout-item-foreground-pressed: ${brush('breadcrumb-bar-ellipsis-drop-down-item-foreground-pressed', 'text-fill-color-primary')};
  }
  .menu win-menu-flyout-item {
    --_win-menu-ring-inset: 3px 4px;
    padding: 3px 4px;
  }
  .menu win-menu-flyout-item::part(base) {
    padding: 7px 11px 8px;
  }
  @keyframes win-breadcrumb-slide {
    from {
      translate: 0 -50px;
    }
  }
  @keyframes win-breadcrumb-pass {
    from,
    to {
      pointer-events: none;
    }
  }
  @keyframes win-breadcrumb-fade {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .menu::part(menu) {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    .menu::part(menu) {
      min-width: 96px;
    }
    .more {
      --_fg: ButtonText;
    }
    .more .button:hover,
    .more .button:active {
      --_fg: Highlight;
    }
    .more .button:disabled {
      --_fg: GrayText;
    }
    .menu win-menu-flyout-item:not([disabled]):hover::part(base),
    .menu win-menu-flyout-item:not([disabled]):active::part(base) {
      background: transparent;
      color: Highlight;
    }
  }
`;
