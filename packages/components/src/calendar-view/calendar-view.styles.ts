import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { transition } from '../base/styles.js';

/**
 * WinUI CalendarView (DefaultCalendarViewStyle, CalendarViewBaseItemChrome with round
 * items). Sizes from the template and its theme resources, checked against captures at 2x:
 * 300 x 352, a 49 header row, a 1px rule, a 42 row of weekday names and six rows of 42 x 42
 * day cells holding 40 x 40 round items; the year and decade views have four rows of four
 * 73.5 x 74 cells holding 55.5 x 56 round items.
 */
export const calendarViewStyles = css`
  :host {
    display: inline-block;
    vertical-align: top;
    width: 300px;
    height: 352px;
    --_radius: var(--win-corner-radius-control);
  }
  .base {
    position: relative;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    /* InnerBorderEdge: what is behind the calendar shows through its border. */
    background: ${brush('calendar-view-background', 'control-fill-color-input-active')} padding-box;
    border: 1px solid ${brush('calendar-view-border-brush', 'control-stroke-color-default')};
    border-radius: var(--_radius);
    overflow: hidden;
  }

  /* Header: HeaderButton (margin 7,6,3,7, padding 8,7,8,8), PreviousButton and NextButton
     (34 x 36, margins 3,6,3,7 and 3,6,7,7). */
  .header {
    display: flex;
    flex: none;
    height: 49px;
    padding: 6px 7px 7px;
    gap: 6px;
  }
  .header button {
    position: relative;
    margin: 0;
    border: 1px solid transparent;
    border-radius: var(--win-corner-radius-control);
    background: ${brush('calendar-view-navigation-button-background', 'subtle-fill-color-transparent')};
    color: ${brush('calendar-view-foreground', 'text-fill-color-primary')};
    font: inherit;
    outline: none;
    cursor: default;
    transition: ${transition(['background-color'], 'faster', 'linear')};
  }
  .heading {
    flex: 1;
    min-width: 0;
    padding: 7px 8px 8px;
    text-align: start;
    font-weight: 600 !important;
    white-space: nowrap;
  }
  .heading > span:first-child {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .nav {
    flex: none;
    width: 34px;
    padding: 0;
    font: 8px/1 var(--win-font-family-icons) !important;
  }
  .header button:hover:not(:disabled) {
    background: ${brush('calendar-view-navigation-button-background-pointer-over', 'subtle-fill-color-secondary')};
  }
  .header button:active:not(:disabled) {
    background: ${brush('calendar-view-navigation-button-background-pressed', 'subtle-fill-color-tertiary')};
  }
  .heading:hover:not(:disabled) {
    color: ${brush('calendar-view-header-navigation-button-foreground-pointer-over', 'text-fill-color-primary')};
  }
  .heading:active:not(:disabled) {
    color: ${brush('calendar-view-header-navigation-button-foreground-pressed', 'text-fill-color-secondary')};
  }
  .nav:hover:not(:disabled) {
    color: ${brush('calendar-view-navigation-button-foreground-pointer-over', 'control-strong-fill-color-default')};
  }
  .nav:active:not(:disabled) {
    color: ${brush('calendar-view-navigation-button-foreground-pressed', 'control-strong-fill-color-default')};
  }
  .heading:disabled {
    color: ${brush('calendar-view-header-navigation-button-foreground-disabled', 'text-fill-color-disabled')};
  }
  .nav:disabled {
    color: ${brush('calendar-view-navigation-button-foreground-disabled', 'control-strong-fill-color-disabled')};
  }
  /* The ring's outer edge is 2 outside the button (captured). */
  .header .focus-ring {
    inset: 0;
  }
  .header button:focus-visible .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }
  .rule {
    flex: none;
    height: 1px;
    background: ${brush('calendar-view-border-brush', 'control-stroke-color-default')};
  }

  /* The views. WinUI lays them out left to right in every flow direction. */
  .view {
    position: relative;
    flex: 1;
    min-height: 0;
    direction: ltr;
  }
  .grid {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .row {
    display: flex;
    flex: 1 1 0;
    min-height: 0;
  }
  /* Seven star columns: a name wider than its share (Padding 12 and Margin 1 around it)
     widens its column. The element sets the columns' widths, as WinUI shares them. */
  .weekdays {
    display: grid;
    grid-template-columns: repeat(7, minmax(auto, 1fr));
    flex: none;
    margin: 2px 2px 0;
    height: 42px;
  }
  .weekdays .name {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 13px;
    white-space: nowrap;
    font: var(--win-type-caption);
    font-weight: 600;
  }
  .month,
  .years {
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-height: 0;
    margin: 2px;
  }
  /* 42 x 42 days, 73.5 x 74 months and years; more where the calendar is given more. */
  .cell {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    outline: none;
  }
  .month .cell {
    padding: 1px;
  }
  .years .cell {
    padding: 9px;
  }
  /* The item: round ends, a circle at the default size (CornerRadius min(width, height) / 2). */
  .item {
    position: relative;
    display: flex;
    justify-content: center;
    width: 100%;
    height: 100%;
    border: 1px solid transparent;
    border-radius: 9999px;
    color: ${brush('calendar-view-calendar-item-foreground', 'text-fill-color-primary')};
    background-color: ${brush('calendar-view-calendar-item-background', 'subtle-fill-color-transparent')};
  }
  /* Day: Padding 0,0,0,4 and DayItemMargin 0,3,0,0 around a 14px line. */
  .month .item {
    align-items: center;
    padding: 2.5px 0;
  }
  .years .item {
    align-items: center;
    padding-top: 1px;
  }
  .text {
    line-height: 20px;
    white-space: nowrap;
  }
  /* FirstOfMonthLabel and FirstOfYearDecadeLabel: 8px, at the top (margins 0,2 and 0,9). */
  .label {
    position: absolute;
    top: 2.5px;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 8px;
    line-height: 11px;
  }
  .years .label {
    top: 9.5px;
  }
  .cell.out .item {
    color: ${brush('calendar-view-out-of-scope-foreground', 'text-fill-color-secondary')};
    background-color: ${brush('calendar-view-out-of-scope-background', 'subtle-fill-color-transparent')};
  }
  .cell:hover .item {
    background-color: ${brush('calendar-view-calendar-item-hover-background', 'subtle-fill-color-secondary')};
  }
  .cell.out:hover .item {
    color: ${brush('calendar-view-out-of-scope-hover-foreground', 'text-fill-color-primary')};
  }
  .cell.pressed .item {
    background-color: ${brush('calendar-view-calendar-item-pressed-background', 'subtle-fill-color-tertiary')};
    color: ${brush('calendar-view-pressed-foreground', 'text-fill-color-secondary')};
  }
  .cell.out.pressed .item {
    color: ${brush('calendar-view-out-of-scope-pressed-foreground', 'text-fill-color-tertiary')};
  }
  .cell.selected .item {
    border-color: ${brush('calendar-view-selected-border-brush', 'accent-fill-color-default')};
    color: ${brush('calendar-view-selected-foreground', 'accent-text-fill-color-primary')};
  }
  .cell.selected:hover .item {
    border-color: ${brush('calendar-view-selected-hover-border-brush', 'accent-fill-color-secondary')};
  }
  @media not (forced-colors: active) {
    .cell.selected:hover:not(.pressed, .today, .out, .blackout) .item {
      color: ${brush('calendar-view-selected-hover-foreground', 'accent-text-fill-color-primary')};
    }
  }
  .cell.selected.pressed .item {
    border-color: ${brush('calendar-view-selected-pressed-border-brush', 'subtle-fill-color-tertiary')};
    color: ${brush('calendar-view-selected-pressed-foreground', 'accent-text-fill-color-tertiary')};
  }
  .cell.today .item {
    border-color: transparent;
    background-color: ${brush('calendar-view-today-background', 'accent-fill-color-default')};
    color: ${brush('calendar-view-today-foreground', 'text-on-accent-fill-color-primary')};
  }
  .cell.today:hover .item {
    background-color: ${brush('calendar-view-today-hover-background', 'accent-fill-color-secondary')};
  }
  .cell.today.pressed .item {
    background-color: ${brush('calendar-view-today-pressed-background', 'accent-fill-color-tertiary')};
  }
  /* Today and selected: a 2px ring of TodaySelectedInnerBorderBrush inside the edge. */
  .cell.today.selected .item::before {
    content: '';
    position: absolute;
    inset: 0;
    border: 2px solid ${brush('calendar-view-today-selected-inner-border-brush', 'text-on-accent-fill-color-primary')};
    border-radius: 9999px;
  }
  /* Blackout: not selectable, struck through (1px, 1.25 times the font size wide). */
  .cell.blackout .item {
    color: ${brush('calendar-view-blackout-foreground', 'text-fill-color-primary')};
    background-color: ${brush('calendar-view-blackout-background', 'subtle-fill-color-transparent')};
    border-color: transparent;
  }
  .cell.blackout.today .item {
    background-color: ${brush('calendar-view-today-blackout-background', 'accent-fill-color-tertiary')};
    color: ${brush('calendar-view-today-blackout-foreground', 'text-on-accent-fill-color-primary')};
  }
  .cell.blackout .text {
    position: relative;
  }
  .cell.blackout .text::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 17.5px;
    height: 1px;
    transform: translate(-50%, 0);
    background: ${brush('calendar-view-blackout-strikethrough-brush', 'control-strong-stroke-color-default')};
  }
  .cell.empty {
    pointer-events: none;
  }

  /* Disabled. */
  :host(:disabled) .weekdays .name {
    color: ${brush('calendar-view-week-day-foreground-disabled', 'text-fill-color-disabled')};
  }
  :host(:disabled) .cell .item,
  :host(:disabled) .cell.out .item {
    color: ${brush('calendar-view-disabled-foreground', 'text-fill-color-disabled')};
    background-color: ${brush('calendar-view-calendar-item-disabled-background', 'subtle-fill-color-transparent')};
  }
  :host(:disabled) .cell.selected .item {
    border-color: ${brush('calendar-view-selected-disabled-border-brush', 'accent-fill-color-disabled')};
    color: ${brush('calendar-view-selected-disabled-foreground', 'accent-text-fill-color-disabled')};
  }
  :host(:disabled) .cell.today .item {
    background-color: ${brush('calendar-view-today-disabled-background', 'accent-fill-color-disabled')};
    color: ${brush('calendar-view-today-foreground', 'text-on-accent-fill-color-primary')};
  }

  /* FocusVisualMargin -3 on the round item. */
  .cell .focus-ring {
    border-radius: 9999px;
  }
  .month .cell .focus-ring {
    inset: 1px;
  }
  .years .cell .focus-ring {
    inset: 9px;
  }
  .cell:focus-visible .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  @media (forced-colors: active) {
    .base {
      border-color: ButtonText;
      background: ButtonFace;
    }
    .rule {
      background: ButtonText;
    }
    .header button {
      color: LinkText;
    }
    .header button:hover:not(:disabled),
    .header button:active:not(:disabled) {
      background: Highlight;
      color: HighlightText;
    }
    .header button:disabled,
    :host(:disabled) .weekdays .name,
    :host(:disabled) .cell .item {
      color: GrayText;
    }
    .cell .item,
    .cell.out .item {
      color: ButtonText;
      forced-color-adjust: none;
    }
    .cell:hover .item,
    .cell.pressed .item {
      background-color: Canvas;
      border-color: Highlight;
    }
    .cell.selected .item {
      border-color: Highlight;
      color: ButtonText;
    }
    .cell.today .item {
      background-color: Highlight;
      color: HighlightText;
    }
    .cell.today.selected .item::before {
      border-color: HighlightText;
    }
    .cell.blackout .item {
      color: GrayText;
    }
    .cell.blackout .text::after {
      background: ButtonText;
    }
    :host(:disabled) .cell.selected .item {
      border-color: GrayText;
    }
    :host(:disabled) .cell.today .item {
      background-color: GrayText;
      color: Canvas;
    }
  }
`;
