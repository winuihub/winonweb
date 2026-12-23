import { css } from 'lit';
import { CONTROL_ELEVATION, brush, states } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI CalendarDatePicker (DefaultCalendarDatePicker). A Border with MinHeight 32 over
 * two columns: DateText (Padding 12,0,0,2, centred) and a 32 wide column with the
 * calendar glyph (U+E787, 12px). Header above (CalendarDatePickerTopHeaderMargin 0,0,0,8),
 * description below. The calendar opens in a Flyout below it (Placement Bottom), its
 * presenter without padding or border, with OverlayCornerRadius.
 *
 * Captured: 90.5 wide with "3/14/26" and 121.5 with "select a date", at 2x.
 */
export const calendarDatePickerStyles = css`
  :host {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    vertical-align: middle;
  }
  .header {
    margin: 0 0 calc(var(--win-space-8) - 1px);
    color: ${brush('calendar-date-picker-header-foreground', 'text-fill-color-primary')};
    overflow-wrap: anywhere;
  }
  .header[hidden],
  .description[hidden] {
    display: none;
  }
  .base {
    position: relative;
    display: flex;
    align-items: center;
    align-self: stretch;
    min-width: 0;
    min-height: var(--win-control-min-height);
    margin: 0;
    padding: 0;
    border: var(--win-stroke-width-default) solid;
    border-color: var(--_border-top) var(--_border-side) var(--_border-bottom);
    border-radius: ${strokedRadius('control')};
    background-color: var(--_bg);
    background-clip: padding-box;
    color: var(--_fg);
    font: inherit;
    text-align: start;
    outline: none;
    cursor: default;
    transition: background-color var(--win-duration-faster) var(--win-easing-linear);
  }
  .text {
    flex: 1 1 auto;
    min-width: 0;
    /* Padding 12,0,0,2 less the border, and the half DIP that WinUI's line sits lower. */
    padding: 0 0 1px 11px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .glyph {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    margin-inline-end: -1px;
    color: var(--_glyph);
    font: 12px/1 var(--win-font-family-icons);
  }
  .base.has-value .glyph {
    --_glyph: ${brush('calendar-date-picker-text-foreground-selected', 'text-fill-color-primary')};
  }
  .focus-ring {
    inset: calc(-1 * var(--win-stroke-width-default));
  }
  .base:focus-visible .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }
  .description {
    color: light-dark(#00000099, #ffffff99);
    overflow-wrap: anywhere;
  }

  ${states(['.base', '.base:hover:not(:disabled)', '.base:active:not(:disabled), .base.pressed:not(:disabled)', '.base:disabled'], {
    '--_bg': [
      'calendar-date-picker-background',
      'control-fill-color-default',
      'control-fill-color-secondary',
      'control-fill-color-tertiary',
      'control-fill-color-disabled',
    ],
    '--_fg': [
      'calendar-date-picker-text-foreground',
      'text-fill-color-primary',
      'text-fill-color-primary',
      'text-fill-color-secondary',
      'text-fill-color-disabled',
    ],
    '--_glyph': [
      'calendar-date-picker-calendar-glyph-foreground',
      'text-fill-color-secondary',
      'text-fill-color-secondary',
      'text-fill-color-secondary',
      'text-fill-color-disabled',
    ],
    '--_border': [
      'calendar-date-picker-border-brush',
      CONTROL_ELEVATION,
      CONTROL_ELEVATION,
      'control-stroke-color-default',
      'control-stroke-color-default',
    ],
  })}
  .base.has-value:not(:hover, :active, .pressed, :disabled) {
    --_fg: ${brush('calendar-date-picker-text-foreground-selected', 'text-fill-color-primary')};
  }
  .base:disabled .glyph {
    --_glyph: ${brush('calendar-date-picker-calendar-glyph-foreground-disabled', 'text-fill-color-disabled')};
  }
  :host(:disabled) .header {
    color: ${brush('calendar-date-picker-header-foreground-disabled', 'text-fill-color-disabled')};
  }

  /* The flyout: no padding or border of its own. Its acrylic is under the calendar, whose
     fill is translucent in the dark theme. */
  win-flyout::part(surface) {
    margin: calc(-1 * var(--win-stroke-width-default));
    padding: 0;
    overflow: hidden;
    border-radius: var(--win-corner-radius-overlay);
    box-shadow: 0 8px 10px var(--win-shadow-color-flyout);
  }
  win-calendar-view {
    display: block;
  }
  win-calendar-view::part(base) {
    border-radius: var(--win-corner-radius-overlay);
  }

  @media (forced-colors: active) {
    .base {
      border-color: ButtonText;
      background-color: ButtonFace;
      color: ButtonText;
    }
    .glyph {
      color: ButtonText;
    }
    .header {
      color: CanvasText;
    }
    .base:hover:not(:disabled),
    .base:active:not(:disabled) {
      border-color: Highlight;
      color: Highlight;
    }
    .base:disabled,
    .base:disabled .glyph,
    :host(:disabled) .header {
      border-color: GrayText;
      color: GrayText;
    }
    .description {
      color: CanvasText;
    }
    win-flyout::part(surface) {
      border: 1px solid ButtonText;
    }
  }
`;
