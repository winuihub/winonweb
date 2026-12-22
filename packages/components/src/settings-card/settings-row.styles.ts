import { css } from 'lit';

/**
 * The layout of the toolkit's SettingsCard (SettingsCard.xaml, CommunityToolkit
 * SettingsControls 8.2.251219), without its surface:
 *
 *   Columns        icon Auto | header panel * | content Auto | action icon Auto
 *   Rows           * and Auto; the second one takes the content once it wraps
 *   Icon           at most 20px, Margin 2,0,20,0
 *   Header panel   Margin 0,0,24,0, vertically centred; the header over the description
 *                  (12px, TextFillColorSecondary)
 *   Content        right-aligned and centred. Below 476 (SettingsCardWrapThreshold) it goes
 *                  under the header, left-aligned and without the panel's margin; below 286
 *                  (SettingsCardWrapNoIconThreshold) the icon goes too. Left shows the
 *                  content alone; Vertical has it under the header at any width
 *   Row spacing    8 between a header or description and content under it
 *
 * The thresholds are the card's width, hence the container around the row. Both ends were
 * checked in the app: 476 and 286 still have the wider layout.
 *
 * Text uses the TextBlock line height and is drawn half a pixel lower than Skia draws it
 * (see info-bar.styles.ts); the row rounds its heights up to the device pixel.
 */
export const settingsRowStyles = css`
  .fit {
    position: relative;
    container-type: inline-size;
    min-width: 0;
  }

  .row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    grid-template-rows: 1fr auto;
    color: var(--_fg);
    font-size: var(--win-font-size-body);
    line-height: var(--win-text-block-line-height, 1.330078);
  }
  .row [hidden] {
    display: none;
  }

  .icon {
    grid-area: 1 / 1;
    align-self: center;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 20px;
    min-height: 20px;
    margin-inline: 2px 20px;
    color: var(--_fg);
    font: 20px/20px var(--win-font-family-icons);
  }
  .icon ::slotted(*) {
    max-width: 20px;
    max-height: 20px;
  }

  .header-panel {
    grid-area: 1 / 2;
    align-self: center;
    min-width: 0;
    margin-inline-end: 24px;
    overflow-wrap: break-word;
  }
  .text {
    position: relative;
    top: 0.5px;
  }

  .description {
    color: var(--_description-fg);
    font-family: var(--win-font-family-caption);
    font-size: var(--win-font-size-caption);
    /* A HyperlinkButton here is 12px, SemiBold and has Padding 0,0,0,-1. */
    --win-button-padding: 0;
    --win-control-font-size: var(--win-font-size-caption);
    --win-control-min-height: 0;
  }
  .description ::slotted(win-hyperlink-button) {
    margin-bottom: -1px;
    vertical-align: top;
    font-family: inherit;
    font-weight: var(--win-font-weight-semibold);
    line-height: inherit;
  }
  .description ::slotted(a) {
    color: var(--win-accent-text-fill-color-primary);
    font-weight: var(--win-font-weight-semibold);
    text-decoration: none;
  }

  .row-content {
    grid-area: 1 / 3;
    align-self: center;
    justify-self: end;
    display: flex;
    justify-content: flex-end;
    max-width: 100%;
    min-width: 0;
    /* RightAlignedCompactToggleSwitchStyle: 36 tall, no MinWidth, the text before the
       switch and at its end, and the knob 3px from the end it is at
       (see toggle-switch.styles.ts). */
    --_switch-min-width: 0;
    --_switch-columns: auto 12px 40px;
    --_switch-rows: 8px 20px 8px;
    --_switch-track: 3;
    --_switch-content: 1;
    --_switch-align: end;
    --_switch-ring: 0;
    --_switch-knob-off: 9px;
    --_switch-knob-hover: 10px;
    --_switch-knob-on: 11px;
  }
  .content-box {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    max-width: 100%;
  }
  /* Without a Width of their own they are as wide as the MinWidth. */
  .row-content ::slotted(win-slider),
  .row-content ::slotted(win-text-box),
  .row-content ::slotted(win-password-box) {
    width: 120px;
  }
  .row-content ::slotted(win-slider),
  .row-content ::slotted(win-combo-box),
  .row-content ::slotted(win-text-box),
  .row-content ::slotted(win-password-box) {
    min-width: 120px;
  }

  /* --- ContentAlignment ---------------------------------------------------------- */

  .left > .icon,
  .left > .header-panel > * {
    display: none;
  }
  .left > .row-content,
  .vertical > .row-content {
    grid-area: 2 / 2;
  }
  .left > .row-content {
    justify-self: start;
    justify-content: flex-start;
  }
  .vertical > .row-content {
    justify-self: stretch;
  }
  .vertical.spaced {
    row-gap: 8px;
  }
  .vertical.align-left > .row-content {
    justify-content: flex-start;
  }
  .vertical.align-center > .row-content {
    justify-content: center;
  }
  .vertical.align-stretch > .row-content > .content-box {
    flex: 1 1 auto;
  }
  .vertical.align-stretch > .row-content ::slotted(*) {
    flex: 1 1 auto;
  }

  @container (width < 476px) {
    .end.spaced {
      row-gap: 8px;
    }
    .end > .header-panel {
      margin-inline-end: 0;
    }
    .end > .row-content {
      grid-area: 2 / 2;
      justify-self: stretch;
      justify-content: flex-start;
    }
  }
  @container (width < 286px) {
    .end > .icon {
      display: none;
    }
  }
`;
