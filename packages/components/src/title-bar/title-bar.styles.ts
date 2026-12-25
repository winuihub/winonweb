import { css } from 'lit';
import { brush, states } from '../base/brushes.js';

/**
 * WinUI TitleBar geometry (TitleBar.xaml, TitleBar_themeresources.xaml):
 *
 * Height 32, or 48 with content, a left header or a right header. In a row: the window's own buttons
 * (on the left on a Mac) | Back and the pane button, each 40 with a margin of 2 | the left header |
 * a space of 14, or 2 with one of the two buttons | the icon, 16 with 16 after it | the title,
 * Caption with 8 after it | the subtitle, 16 after it | the content, centered in what is left |
 * the right header | 48 to drag the window by | the window's buttons.
 *
 * Compact, when the content does not fit: no title and subtitle, and the content at the start with 16
 * after it. In a window that is not active the text is TextFillColorTertiary, and the rest has an
 * opacity of 0.5.
 *
 * In an installed web app that draws its own title bar (`window-controls-overlay`), the browser tells
 * where the window's buttons are with `titlebar-area-*`. Everywhere else those are 0.
 */
export const titleBarStyles = css`
  :host {
    --_fg: ${brush('title-bar-foreground-brush', 'text-fill-color-primary')};
    --_subtitle: ${brush('title-bar-subtitle-foreground-brush', 'text-fill-color-secondary')};
    display: flex;
    box-sizing: border-box;
    min-width: 0;
    height: 32px;
    min-height: env(titlebar-area-height, 0px);
    /* The window's buttons do not change sides with the direction of the text. */
    padding-left: env(titlebar-area-x, 0px);
    padding-right: calc(100vw - env(titlebar-area-x, 0px) - env(titlebar-area-width, 100vw));
    color: ${brush('title-bar-foreground-brush', 'text-fill-color-primary')};
    font: var(--win-type-body);
    cursor: default;
    -webkit-user-select: none;
    user-select: none;
    -webkit-app-region: drag;
    app-region: drag;
  }
  :host(:state(expanded)) {
    height: 48px;
  }
  :host(:state(inactive)) {
    --_fg: ${brush('title-bar-deactivated-foreground-brush', 'text-fill-color-tertiary')};
    --_subtitle: ${brush('title-bar-subtitle-deactivated-foreground-brush', 'text-fill-color-tertiary')};
  }

  .button,
  ::slotted(*) {
    -webkit-app-region: no-drag;
    app-region: no-drag;
  }
  .icon ::slotted(*) {
    -webkit-app-region: drag;
    app-region: drag;
  }

  /* --- Buttons --- */

  .button {
    flex: none;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    margin: 2px;
    padding: 0;
    border: 0;
    border-radius: var(--win-corner-radius-control);
    background: var(--_bg);
    color: var(--_button-fg);
    font: inherit;
    outline: none;
    cursor: default;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  ${states(['.back', '.back:hover', '.back:active, .back.pressed', '.back:disabled'], {
    '--_bg': ['title-bar-back-button-background', 'subtle-fill-color-transparent', 'subtle-fill-color-secondary', 'subtle-fill-color-tertiary', 'control-fill-color-disabled'],
    '--_button-fg': ['title-bar-back-button-foreground', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-secondary', 'text-fill-color-disabled'],
  })}
  ${states(['.pane-toggle', '.pane-toggle:hover', '.pane-toggle:active, .pane-toggle.pressed', '.pane-toggle:disabled'], {
    '--_bg': ['title-bar-pane-toggle-button-background', 'subtle-fill-color-transparent', 'subtle-fill-color-secondary', 'subtle-fill-color-tertiary', 'control-fill-color-disabled'],
    '--_button-fg': ['title-bar-pane-toggle-button-foreground', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-secondary', 'text-fill-color-disabled'],
  })}
  :host(:state(inactive)) .button:not(:hover, :active, .pressed, :disabled) {
    --_button-fg: var(--_fg);
  }
  .button svg {
    display: block;
    width: 16px;
    height: 16px;
    overflow: visible;
  }
  .shaft {
    transform-origin: 7.5px 0;
  }
  .back:dir(rtl) svg {
    transform: scaleX(-1);
  }
  .focus-ring {
    inset: 0;
  }
  .button:focus-visible > .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  /* --- The rest of the row --- */

  .left-header,
  .right-header {
    flex: none;
    display: flex;
    align-items: center;
  }
  .space {
    flex: none;
    width: 14px;
  }
  .space.near {
    width: 2px;
  }
  .icon {
    flex: none;
    align-self: center;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    margin-inline-end: 16px;
    font: 16px/16px var(--win-font-family-icons);
  }
  .icon ::slotted(*) {
    display: block;
    max-width: 16px;
    max-height: 16px;
  }
  .text {
    flex: 0 1 auto;
    align-self: center;
    position: relative;
    top: 0.5px;
    min-width: 0;
    overflow: hidden;
    margin-inline-end: 8px;
    color: var(--_fg);
    font: var(--win-type-caption);
    line-height: var(--win-text-block-line-height, 1.330078);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .subtitle {
    margin-inline-end: 16px;
    color: var(--_subtitle);
  }
  /* With content the title hides before it is cut off. */
  .with-content {
    flex-shrink: 0;
  }
  .content {
    flex: 1 1 0;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
  }
  .presenter {
    flex: none;
    display: flex;
    align-items: center;
    width: max-content;
  }
  :host(:state(compact)) .text {
    display: none;
  }
  :host(:state(compact)) .content {
    justify-content: flex-start;
  }
  :host(:state(compact)) .presenter {
    flex: 0 1 auto;
    min-width: 0;
    margin-inline-end: 16px;
    overflow-x: clip;
  }
  /* It shrinks before the text does, which drags the window too. */
  .drag {
    flex: 0 1000 auto;
    width: 48px;
  }
  :host(:state(inactive)) :is(.left-header, .icon, .content, .right-header) {
    opacity: 0.5;
  }
  [hidden] {
    display: none !important;
  }

  /* High contrast: the HighContrast dictionary's system colors. */
  @media (forced-colors: active) {
    :host {
      --_fg: CanvasText;
      --_subtitle: CanvasText;
    }
    :host(:state(inactive)) {
      --_fg: GrayText;
      --_subtitle: GrayText;
    }
    .button {
      forced-color-adjust: none;
    }
    .button.button {
      --_bg: ButtonFace;
      --_button-fg: ButtonText;
    }
    :host(:state(inactive)) .button.button,
    .button.button:disabled {
      --_button-fg: GrayText;
    }
    .button.button:is(:hover, :active, .pressed):not(:disabled) {
      --_bg: Highlight;
      --_button-fg: HighlightText;
    }
  }
`;
