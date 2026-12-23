import { css } from 'lit';
import { brush, states } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultCommandBarStyle and DefaultCommandBarOverflowPresenterStyle (generic.xaml,
 * WinAppSDK WinUI 2.3.9), measured against WinUI 3 at 200% (reference store,
 * controls/CommandBar).
 *
 * Layout: Padding 4,0,0,0; a content column, the primary commands (right-aligned in the space
 * left), and the "..." button (48 wide; a 6px column when it is not shown). The bar takes 48px in
 * the page (AppBarThemeCompactHeight), 24 when ClosedDisplayMode is Minimal and 0 when Hidden.
 * Its commands are 64 tall when their labels go under the icons, and the 16px under the 48 are
 * cut off until it opens; open, it shows them over what follows, and the bar's height in the
 * page stays the same. Opening takes 250ms (ControlNormalAnimationDuration), closing 167ms, both
 * ControlFastOutSlowInKeySpline.
 *
 * Open (Compact): CommandBarBackgroundOpen (acrylic; fallback #F9F9F9 / #2C2C2C), a 1px
 * CommandBarBorderBrushOpen (CardStrokeColorDefaultSolid) border, CornerRadius 4. Open from
 * Minimal or Hidden: no background or border.
 *
 * "..." button (EllipsisButton): Segoe Fluent Icons More (U+E712) at 20px, its dots centred in
 * the fill (22 from the start of the button); the hover and pressed fill (AppBarButton's brushes) has a margin of 2,6,6,6; the
 * focus ring lies 3px outside that fill. Disabled dots: TextFillColorDisabled.
 *
 * The "..." menu (CommandBarOverflowPresenter): the open bar's acrylic, a 1px border of
 * CommandBarOverflowPresenterBorderBrush (#24000000 / #5C000000, no Fluent token, so written
 * here as a light-dark() pair; HC WindowText), CornerRadius 8, 4px above and below the items,
 * 160 to 480 wide, at most half the window tall, the flyout shadow. It sits right under the
 * bar's commands, its end edge on the bar's end edge.
 */
export const commandBarStyles = css`
  :host {
    display: block;
    position: relative;
    height: 48px;
    color: ${brush('command-bar-foreground', 'text-fill-color-primary')};
    --_closed-h: 48px;
    --_open-h: 48px;
  }
  :host([closed-display-mode='minimal']) {
    height: 24px;
    --_closed-h: 24px;
  }
  :host([closed-display-mode='hidden']) {
    height: 0;
    --_closed-h: 0px;
  }

  /* ContentRoot. */
  .bar {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(6px, auto);
    align-items: start;
    height: var(--_closed-h);
    padding-inline-start: 4px;
    border-radius: ${strokedRadius('control')};
    background-color: ${brush('command-bar-background', 'control-fill-color-transparent')};
    overflow: clip;
    transition:
      height var(--win-duration-fast) var(--win-easing-fast-out-slow-in),
      visibility 0s var(--win-duration-fast);
  }
  :host([no-dynamic-overflow]) .bar {
    grid-template-columns: minmax(0, 1fr) auto minmax(6px, auto);
  }
  :host([open]) .bar {
    z-index: 1;
    height: var(--_open-h);
    transition:
      height var(--win-duration-normal) var(--win-easing-fast-out-slow-in),
      visibility 0s;
  }
  :host([closed-display-mode='hidden']:not([open])) .bar {
    visibility: hidden;
  }
  /* Open from Compact: the acrylic and the OpenBorder. */
  :host([open]:not([closed-display-mode='minimal']):not([closed-display-mode='hidden'])) .bar {
    background-color: ${brush('command-bar-background-open', 'acrylic-in-app-fill-color-default-fallback')};
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    :host([open]:not([closed-display-mode='minimal']):not([closed-display-mode='hidden'])) .bar {
      background-color: ${brush('command-bar-background-open', 'acrylic-in-app-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }
  .bar::after {
    content: '';
    position: absolute;
    inset: 0;
    border: var(--win-stroke-width-default) solid transparent;
    border-radius: inherit;
    pointer-events: none;
  }
  :host([open]:not([closed-display-mode='minimal']):not([closed-display-mode='hidden'])) .bar::after {
    border-color: ${brush('command-bar-border-brush-open', 'card-stroke-color-default-solid')};
  }

  .content {
    min-width: 0;
  }
  .primary {
    display: flex;
    justify-content: flex-end;
    align-items: stretch;
    min-width: 0;
  }
  :host([no-dynamic-overflow]) .primary {
    overflow: clip;
  }
  /* MinimalClosed and HiddenClosed: the content and the commands are not there to use. */
  :host([closed-display-mode='minimal']:not([open])) .content,
  :host([closed-display-mode='minimal']:not([open])) .primary,
  :host([closed-display-mode='hidden']:not([open])) .content,
  :host([closed-display-mode='hidden']:not([open])) .primary {
    visibility: hidden;
  }

  /* MoreButton. */
  .more {
    position: relative;
    align-self: stretch;
    width: 48px;
    min-height: var(--_closed-h);
    margin: 0;
    padding: 0;
    border: none;
    background: none;
    color: var(--_fg);
    font: inherit;
    outline: none;
    cursor: default;
    -webkit-tap-highlight-color: transparent;
  }
  :host(:not([open])) .more {
    align-self: start;
    height: var(--_closed-h);
  }
  .more[hidden] {
    display: none;
  }
  .more-base {
    position: absolute;
    inset: 6px;
    inset-inline-start: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--win-corner-radius-control);
    background-color: var(--_bg);
  }
  .more .focus-ring {
    inset: 0;
  }
  .more:focus-visible .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }
  .dots {
    display: block;
    width: 20px;
    height: 20px;
    font: 20px/20px var(--win-font-family-icons);
    text-align: center;
  }
  /* An AppBarButton's brushes, as in WinUI's EllipsisButton. */
  ${states(['.more', '.more:hover', '.more:active, .more.pressed', '.more:disabled'], {
    '--_bg': [
      'app-bar-button-background',
      'subtle-fill-color-transparent',
      'subtle-fill-color-secondary',
      'subtle-fill-color-tertiary',
      'subtle-fill-color-disabled',
    ],
    '--_fg': ['app-bar-button-foreground', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-secondary', ''],
  })}
  .more:disabled {
    --_fg: ${brush('command-bar-ellipsis-icon-foreground-disabled', 'text-fill-color-disabled')};
  }

  /* CommandBarOverflowPresenter. */
  .overflow {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 4px 0;
    --_border: var(--win-stroke-width-default);
    min-width: 160px;
    max-width: min(480px, 100vw);
    max-height: 50vh;
    overflow: hidden auto;
    overscroll-behavior: contain;
    border: var(--_border) solid var(--win-command-bar-overflow-presenter-border-brush, light-dark(#00000024, #0000005c));
    border-radius: ${strokedRadius('overlay')};
    background: ${brush('command-bar-overflow-presenter-background', 'acrylic-in-app-fill-color-default-fallback')} padding-box;
    box-shadow: var(--win-elevation-flyout);
    color: var(--win-text-fill-color-primary);
    font: var(--win-type-body);
    text-align: start;
    outline: none;
    z-index: 2147483647;
  }
  .overflow:not(.open) {
    display: none;
  }
  .overflow.open {
    display: flex;
    flex-direction: column;
    animation: win-command-bar-overflow var(--win-duration-normal) var(--win-easing-fast-out-slow-in);
  }
  .overflow.up {
    animation-name: win-command-bar-overflow-up;
  }
  /* At most as wide as the window, as WinUI's menu is in a window no wider than 480. */
  .overflow.full {
    min-width: 100vw;
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .overflow {
      background-color: ${brush('command-bar-overflow-presenter-background', 'acrylic-in-app-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }
  .joint[hidden] {
    display: none;
  }
  @keyframes win-command-bar-overflow {
    from {
      clip-path: inset(0 0 100% 0 round ${strokedRadius('overlay')});
    }
    to {
      clip-path: inset(0 0 0 0 round ${strokedRadius('overlay')});
    }
  }
  @keyframes win-command-bar-overflow-up {
    from {
      clip-path: inset(100% 0 0 0 round ${strokedRadius('overlay')});
    }
    to {
      clip-path: inset(0 0 0 0 round ${strokedRadius('overlay')});
    }
  }

  @media (forced-colors: active) {
    .bar {
      forced-color-adjust: none;
      background-color: ButtonFace;
      color: ButtonText;
    }
    :host([open]:not([closed-display-mode='minimal']):not([closed-display-mode='hidden'])) .bar,
    :host([open]) .bar {
      background-color: ButtonFace;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
    /* CommandBarBorderThicknessOpen is 0 in high contrast; HighContrastBorder (ButtonText) shows instead. */
    :host([open]:not([closed-display-mode='minimal']):not([closed-display-mode='hidden'])) .bar::after,
    :host([open]) .bar::after {
      border-color: ButtonText;
    }
    .more {
      --_bg: transparent;
      --_fg: ButtonText;
    }
    .more:hover,
    .more:active,
    .more.pressed {
      --_bg: Highlight;
      --_fg: HighlightText;
    }
    .more:disabled {
      --_bg: transparent;
      --_fg: GrayText;
    }
    .overflow {
      forced-color-adjust: none;
      background: ButtonFace;
      border-color: CanvasText;
      box-shadow: none;
      color: ButtonText;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
`;
