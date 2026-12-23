import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI InfoBar (implicit style, generic.xaml; InfoBarPanel.cpp for the text layout).
 *
 * ContentRoot border: severity background, CardStrokeColorDefault 1px, CornerRadius 4.
 *   Informational  SystemFillColorAttentionBackground  icon SystemFillColorAttention
 *   Success        SystemFillColorSuccessBackground    icon SystemFillColorSuccess
 *   Warning        SystemFillColorCautionBackground    icon SystemFillColorCaution
 *   Error          SystemFillColorCriticalBackground   icon SystemFillColorCritical
 *
 * Inner grid: MinHeight 48, Padding 16,0,0,0; columns Auto (icon) | * (text) | Auto (close).
 * Icon: a 16px circle glyph (U+F136) in the severity colour under the severity glyph in
 * TextFillColorInverse, Margin 0,16,14,16.
 * Text panel (Margin 0,0,16,0) lays Title (SemiBold 14), Message (14) and the action out
 * in a row when they fit in one line and in a column otherwise:
 *
 *                  Title       Message     Action
 *   horizontal     0,14,0,0    12,14,0,0   16,8,0,0    panel padding 0
 *   vertical       0,0,0,0     0,4,0,0     0,12,0,0    panel padding 0,14,0,18
 *
 * (The first child's leading margin is dropped in either direction.)
 * Close button: 38x38, Margin 5, AppBarButton subtle brushes, a 16px Cancel glyph.
 *
 * Text uses the font's own line spacing, as WinUI's TextBlock does by default, not the
 * 20px of BodyTextBlockStyle: Segoe UI's hhea ascent + descent, 2724/2048 = 1.330078em
 * (18.62 at 14px). Measured, a three-line message is 56 DIP tall. It is written as that
 * ratio rather than \`normal\`, which Chromium snaps to device pixels (18.5 at 200%).
 */
export const infoBarStyles = css`
  :host {
    display: block;
    position: relative;
    --_bg: ${brush('info-bar-informational-severity-background-brush', 'system-fill-color-attention-background')};
    --_icon-bg: ${brush('info-bar-informational-severity-icon-background', 'system-fill-color-attention')};
    --_icon-fg: ${brush('info-bar-informational-severity-icon-foreground', 'text-fill-color-inverse')};
  }
  :host(:not([open])) {
    display: none;
  }
  :host([severity='success']) {
    --_bg: ${brush('info-bar-success-severity-background-brush', 'system-fill-color-success-background')};
    --_icon-bg: ${brush('info-bar-success-severity-icon-background', 'system-fill-color-success')};
    --_icon-fg: ${brush('info-bar-success-severity-icon-foreground', 'text-fill-color-inverse')};
  }
  :host([severity='warning']) {
    --_bg: ${brush('info-bar-warning-severity-background-brush', 'system-fill-color-caution-background')};
    --_icon-bg: ${brush('info-bar-warning-severity-icon-background', 'system-fill-color-caution')};
    --_icon-fg: ${brush('info-bar-warning-severity-icon-foreground', 'text-fill-color-inverse')};
  }
  :host([severity='error']) {
    --_bg: ${brush('info-bar-error-severity-background-brush', 'system-fill-color-critical-background')};
    --_icon-bg: ${brush('info-bar-error-severity-icon-background', 'system-fill-color-critical')};
    --_icon-fg: ${brush('info-bar-error-severity-icon-foreground', 'text-fill-color-inverse')};
  }

  .base {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: auto auto;
    min-height: calc(48px + 2 * var(--win-stroke-width-default));
    padding-left: 16px;
    border: var(--win-stroke-width-default) solid ${brush('info-bar-border-brush', 'card-stroke-color-default')};
    border-radius: ${strokedRadius('control')};
    background: var(--_bg) padding-box;
    color: var(--win-text-fill-color-primary);
    font-family: var(--win-font-family-text);
    font-size: var(--win-font-size-body);
    line-height: var(--win-text-block-line-height, 1.330078);
    -webkit-user-select: text;
    user-select: text;
    cursor: auto;
  }

  .icon {
    grid-column: 1;
    grid-row: 1;
    position: relative;
    width: 16px;
    height: 16px;
    margin: 16px 14px 16px 0;
    font-family: var(--win-font-family-icons);
    font-size: 16px;
    line-height: 16px;
    font-weight: normal;
    font-style: normal;
    -webkit-user-select: none;
    user-select: none;
  }
  .icon[hidden] {
    display: none;
  }
  .icon > span {
    position: absolute;
    inset: 0;
    text-align: center;
  }
  .icon-bg {
    color: var(--_icon-bg);
  }
  .icon-glyph {
    color: var(--_icon-fg);
  }
  /* A custom icon: a 16px box, the template's Viewbox MaxWidth/MaxHeight 16. */
  .icon-custom {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--win-text-fill-color-primary);
  }
  .icon-custom ::slotted(*) {
    max-width: 16px;
    max-height: 16px;
  }

  .panel {
    grid-column: 2;
    grid-row: 1;
    display: flex;
    align-items: flex-start;
    min-width: 0;
    margin-right: 16px;
  }
  .panel > * {
    flex: none;
    min-width: 0;
  }
  /*
   * DirectWrite puts a TextBlock's baseline on the device pixel at or below the font's
   * ascent (Segoe UI: 15.11 at 14px), Skia on the nearest one, so WinUI's ink sits one
   * device pixel lower at 200%. Half a CSS pixel of offset reproduces the round-up at
   * 100%, 150% and 200% without moving layout.
   */
  .title,
  .message {
    position: relative;
    top: 0.5px;
  }
  .title {
    color: ${brush('info-bar-title-foreground', 'text-fill-color-primary')};
    font-weight: var(--win-font-weight-semibold);
  }
  .message {
    color: ${brush('info-bar-message-foreground', 'text-fill-color-primary')};
    overflow-wrap: break-word;
  }

  /* Horizontal: one line, top margins 14 / 14 / 8; the last child takes what is left. */
  .panel.horizontal > .title,
  .panel.horizontal > .message {
    margin-top: 14px;
  }
  .panel.horizontal > .message {
    margin-left: 12px;
  }
  .panel.horizontal > .action {
    margin-top: 8px;
    margin-left: 16px;
  }
  .panel.horizontal > :first-child {
    margin-left: 0;
  }
  .panel.horizontal > :last-child {
    flex: 1 1 auto;
  }

  /* Vertical: stacked, top margins 0 / 4 / 12, padding 14 above and 18 below. */
  .panel.vertical {
    flex-direction: column;
    padding: 14px 0 18px;
  }
  .panel.vertical > .title,
  .panel.vertical > .message {
    align-self: stretch;
  }
  .panel.vertical > .message {
    margin-top: 4px;
  }
  .panel.vertical > .action {
    margin-top: 12px;
  }
  .panel.vertical > :first-child {
    margin-top: 0;
  }

  /*
   * Measuring (and the state before the first layout): every child on one line at its
   * natural width with the horizontal gaps, so a bar sized to its content (WinUI measures
   * at infinite width) comes out exactly as wide as the row it then chooses.
   */
  .panel.measure {
    flex-direction: row;
    padding: 0;
  }
  .panel.measure > * {
    flex: none;
    white-space: nowrap;
  }
  .panel.measure > .message {
    margin-left: 12px;
  }
  .panel.measure > .action {
    margin-left: 16px;
  }
  .panel.measure > :first-child {
    margin-left: 0;
  }

  .action {
    display: inline-flex;
    align-items: flex-start;
  }
  .action[hidden] {
    display: none !important;
  }
  /* A HyperlinkButton action lines its text up with the message: Margin -12,0,0,0. */
  .action ::slotted(win-hyperlink-button) {
    margin-left: -12px;
  }

  .content {
    grid-column: 2;
    grid-row: 2;
    align-self: center;
    min-width: 0;
  }
  .content.no-banner {
    grid-row: 1;
  }
  .content[hidden] {
    display: none;
  }

  .close {
    grid-column: 3;
    grid-row: 1;
    align-self: start;
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    margin: 5px;
    padding: 0;
    border: var(--win-stroke-width-default) solid transparent;
    border-radius: ${strokedRadius('control')};
    background: var(--win-subtle-fill-color-transparent);
    color: var(--win-text-fill-color-primary);
    font-family: var(--win-font-family-icons);
    font-size: 16px;
    line-height: 1;
    cursor: default;
    outline: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--win-duration-faster) var(--win-easing-linear);
  }
  .close[hidden] {
    display: none;
  }
  .close:hover {
    background-color: var(--win-subtle-fill-color-secondary);
  }
  .close:active {
    background-color: var(--win-subtle-fill-color-tertiary);
    color: var(--win-text-fill-color-secondary);
  }
  /* The Button's FocusVisualMargin of -3: the ring's corner is rounder than the button's. */
  .close:focus-visible::after {
    content: '';
    position: absolute;
    inset: calc(-1 * var(--win-stroke-width-default));
    border-radius: calc(var(--win-corner-radius-control) + 1px);
    pointer-events: none;
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  .sizer {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 0;
    visibility: hidden;
    pointer-events: none;
  }

  .announcer {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* High contrast: Window background, Highlight icon circle, a 2px transient border. */
  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
      background: Canvas;
      border: 2px solid CanvasText;
      color: CanvasText;
    }
    .title,
    .message {
      color: CanvasText;
    }
    .icon-bg {
      color: Highlight;
    }
    .icon-glyph {
      color: HighlightText;
    }
    .close {
      forced-color-adjust: none;
      color: ButtonText;
      background: transparent;
    }
    .close:hover {
      border-color: Highlight;
    }
  }
`;
