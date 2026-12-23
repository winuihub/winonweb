import { css } from 'lit';
import { CONTROL_ELEVATION, brush, edges } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * The Windows Community Toolkit's Segmented (CommunityToolkit.WinUI.Controls.Segmented
 * 8.2.251219), with its three styles:
 *
 *   DefaultSegmentedStyle  ControlAltFillColorSecondary in a ControlStrokeColorDefault border;
 *                          the items in an EqualPanel, 1 apart, all as wide as the widest
 *   PivotSegmentedStyle    the items in a row, 1 apart, and nothing behind them
 *   ButtonSegmentedStyle   the items in a row, 2 apart, and nothing behind them
 *
 * HorizontalAlignment="Stretch" shares the room equally between the items of the default style:
 * here any width does that.
 *
 * The toolkit cuts off what does not fit. Here the items then scroll, as in a SelectorBar, and
 * the state `overflowing` keeps them and their focus rings inside the border.
 */
export const segmentedStyles = css`
  :host {
    display: inline-block;
    position: relative;
    isolation: isolate;
    min-width: 0;
    max-width: 100%;
    vertical-align: middle;
    border-radius: ${strokedRadius('control')};
  }
  :host(:not([appearance='pivot'], [appearance='button']))::before {
    content: '';
    position: absolute;
    inset: 0;
    border: var(--win-stroke-width-default) solid ${brush('segmented-border-brush', 'control-stroke-color-default')};
    border-radius: inherit;
    background: ${brush('segmented-background', 'control-alt-fill-color-secondary')} padding-box;
    pointer-events: none;
  }

  .scroller {
    position: relative;
    overflow: visible;
    border-radius: inherit;
  }
  :host(:state(overflowing)) .scroller {
    overflow: auto hidden;
  }
  :host(:state(overflowing)) ::slotted(*) {
    --_ring: 3px;
  }

  .items {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 1px;
    width: max-content;
    min-width: 100%;
  }
  :host([appearance='pivot']) .items,
  :host([appearance='button']) .items {
    grid-auto-columns: max-content;
  }
  :host([appearance='button']) .items {
    gap: 2px;
  }

  @media (forced-colors: active) {
    :host(:not([appearance='pivot'], [appearance='button']))::before {
      forced-color-adjust: none;
      border-color: Highlight;
      background-color: ButtonFace;
    }
  }
`;

/**
 * DefaultSegmentedItemStyle, PivotSegmentedItemStyle and ButtonSegmentedItemStyle.
 *
 * Layout: an icon of 16 and the text, 8 apart and centered, with 11 (pivot: 12) beside them and
 * under them the pill, which is centered on the text and not on the item. The margins of the
 * text are 5 and 6 (pivot 9 and 10, button 11 and 11) and those of the icon 7 (11, 11).
 * The text has OpticalMarginAlignment TrimSideBearings: --_bearing. --_snap is at most half a
 * device pixel, which puts centered contents on the pixel grid.
 *
 * Brushes (rest | pointer over | pressed; then the same, selected):
 *   default  hover fill  -  | SubtleFillColorSecondary | SubtleFillColorTertiary, scaled to 0.96
 *            selected    ControlFillColorDefault in a ControlElevationBorder, in all three
 *            foreground  TextFillColor{Primary|Primary|Secondary}; Primary
 *            pill        AccentFillColor{Default|Secondary|Tertiary}
 *   pivot    foreground  TextFillColor{Primary|Secondary|Tertiary}; the same
 *            pill        AccentFillColorDefault in all three
 *   button   background  - | SubtleFillColorSecondary | SubtleFillColorTertiary;
 *                        AccentFillColor{Default|Secondary|Tertiary}
 *            foreground  TextFillColor{Primary|Primary|Secondary};
 *                        TextOnAccentFillColor{Primary|Primary|Secondary}
 * Disabled is only an opacity of 0.55.
 *
 * The pill is 4 by 3. It fades in and grows to 16 wide, or to 8 while the item is pressed, in
 * 167ms with KeySpline 0,0,0,1. Nothing animates when the selection goes.
 */
export const segmentedItemStyles = css`
  :host {
    --_fg: ${brush('segmented-item-foreground', 'text-fill-color-primary')};
    --_bg: ${brush('segmented-item-background', 'control-fill-color-transparent')};
    --_pill: ${brush('segmented-pill-background', 'accent-fill-color-default')};
    display: grid;
    position: relative;
    border-radius: var(--win-corner-radius-control);
    /* Room for the focus ring when it is scrolled into view. */
    scroll-margin-inline: 3px;
  }
  /* The focus ring goes over the items beside this one. */
  :host(:focus-visible) {
    z-index: 1;
  }

  .root {
    position: relative;
    display: grid;
    grid-auto-columns: max-content;
    align-items: center;
    justify-content: center;
    column-gap: var(--win-space-8);
    padding-inline: 11px;
    border-radius: ${strokedRadius('control')};
    background: var(--_bg) padding-box;
    color: var(--_fg);
  }
  .standard {
    border: var(--win-stroke-width-default) solid ${brush('segmented-item-border-brush', 'control-fill-color-transparent')};
  }
  .standard,
  .button {
    transition: background-color var(--win-duration-faster) var(--win-easing-linear);
  }
  .pivot {
    padding-inline: 12px;
  }
  .disabled {
    opacity: 0.55;
  }

  .icon,
  .text,
  .pill {
    position: relative;
    inset-inline-start: var(--_snap, 0px);
    grid-area: 1 / 1;
  }
  .both .text,
  .both .pill {
    grid-column: 2;
  }
  .icon {
    height: 16px;
    margin-block: 7px;
  }
  .text {
    inset-inline-start: calc(var(--_snap, 0px) - var(--_bearing, 0px));
    margin-block: 5px 6px;
  }
  .pivot .icon,
  .button .icon {
    margin-block: 11px;
  }
  .pivot .text {
    margin-block: 9px 10px;
  }
  .button .text {
    margin-block: 11px;
  }

  /* --- The fill under the pointer ------------------------------------------------------- */

  .hover {
    position: absolute;
    inset-block: 3px;
    inset-inline: 1px;
    border-radius: var(--win-corner-radius-control);
    transition: background-color var(--win-duration-faster) var(--win-easing-linear);
  }
  :host(:last-of-type) .hover {
    inset-inline: 1px 3px;
  }
  :host(:first-of-type) .hover {
    inset-inline: 3px 1px;
  }

  /* --- The pill ------------------------------------------------------------------------- */

  .pill {
    align-self: end;
    justify-self: center;
    width: 16px;
    height: 3px;
    /* WinUI scales it from 4 to 16, so in the layout it is 4 wide. */
    margin-inline: -6px;
    border-radius: 2px / 1px;
    background: var(--_pill);
    opacity: 0;
    transform: scaleX(0.25);
    pointer-events: none;
  }
  :host([selected]) .pill {
    opacity: 1;
    transform: none;
    transition:
      opacity var(--win-duration-fast) cubic-bezier(0, 0, 0, 1),
      transform var(--win-duration-fast) cubic-bezier(0, 0, 0, 1);
  }
  :host([selected]:active) .enabled .pill {
    transform: scaleX(0.5);
  }

  /* --- FocusVisualMargin -3 ------------------------------------------------------------- */

  .focus-ring {
    inset: var(--_ring, 0px);
  }
  /* In the pivot and the button style WinUI keeps the ring inside the row. */
  .root:not(.standard) ~ .focus-ring {
    inset-block: 3px;
  }
  :host(:first-of-type) .root:not(.standard) ~ .focus-ring {
    inset-inline-start: 3px;
  }
  :host(:last-of-type) .root:not(.standard) ~ .focus-ring {
    inset-inline-end: 3px;
  }

  /* --- States --------------------------------------------------------------------------- */

  :host([selected]) .standard {
    --_fg: ${brush('segmented-item-foreground-selected', 'text-fill-color-primary')};
    --_bg: ${brush('segmented-item-background-selected', 'control-fill-color-default')};
    border-color: ${edges('segmented-item-border-brush-selected', CONTROL_ELEVATION)};
  }
  :host([selected]:hover) .standard.enabled {
    --_pill: ${brush('segmented-pill-background-pointer-over', 'accent-fill-color-secondary')};
  }
  :host([selected]:active) .standard.enabled {
    --_pill: ${brush('segmented-pill-background-pressed', 'accent-fill-color-tertiary')};
  }
  :host(:not([selected]):hover) .standard.enabled .hover {
    background-color: ${brush('segmented-item-background-pointer-over', 'subtle-fill-color-secondary')};
  }
  :host(:not([selected]):hover) .standard.enabled {
    --_fg: ${brush('segmented-item-foreground-pointer-over', 'text-fill-color-primary')};
  }
  :host(:not([selected]):active) .standard.enabled {
    --_fg: ${brush('segmented-item-foreground-pressed', 'text-fill-color-secondary')};
  }
  :host(:not([selected]):active) .standard.enabled .hover {
    background-color: ${brush('segmented-item-background-pressed', 'subtle-fill-color-tertiary')};
    transform: scale(0.96);
    transition:
      background-color var(--win-duration-faster) var(--win-easing-linear),
      transform var(--win-duration-fast) cubic-bezier(0, 0, 0, 1);
  }

  .pivot {
    --_fg: ${brush('pivot-item-foreground', 'text-fill-color-primary')};
    --_bg: ${brush('pivot-item-background', 'control-fill-color-transparent')};
    --_pill: ${brush('pivot-item-pill-background', 'accent-fill-color-default')};
  }
  :host(:hover) .pivot.enabled {
    --_bg: ${brush('pivot-item-background-pointer-over', 'control-fill-color-transparent')};
  }
  :host(:active) .pivot.enabled {
    --_bg: ${brush('pivot-item-background-pressed', 'control-fill-color-transparent')};
  }
  :host([selected]) .root.pivot {
    --_fg: ${brush('pivot-item-foreground-selected', 'text-fill-color-primary')};
    --_bg: ${brush('pivot-item-background-selected', 'control-fill-color-transparent')};
  }
  :host(:hover) .root.pivot.enabled {
    --_fg: ${brush('pivot-item-foreground-pointer-over', 'text-fill-color-secondary')};
  }
  :host(:active) .root.pivot.enabled {
    --_fg: ${brush('pivot-item-foreground-pressed', 'text-fill-color-tertiary')};
  }

  .button {
    --_fg: ${brush('button-item-foreground', 'text-fill-color-primary')};
    --_bg: ${brush('button-item-background', 'control-fill-color-transparent')};
  }
  :host(:hover) .button.enabled {
    --_fg: ${brush('button-item-foreground-pointer-over', 'text-fill-color-primary')};
    --_bg: ${brush('button-item-background-pointer-over', 'subtle-fill-color-secondary')};
  }
  :host(:active) .button.enabled {
    --_fg: ${brush('button-item-foreground-pressed', 'text-fill-color-secondary')};
    --_bg: ${brush('button-item-background-pressed', 'subtle-fill-color-tertiary')};
  }
  :host([selected]) .root.button {
    --_fg: ${brush('button-item-foreground-selected', 'text-on-accent-fill-color-primary')};
    --_bg: ${brush('button-item-background-selected', 'accent-fill-color-default')};
  }
  :host([selected]:hover) .button.enabled {
    --_fg: ${brush('button-item-foreground-selected-pointer-over', 'text-on-accent-fill-color-primary')};
    --_bg: ${brush('button-item-background-selected-pointer-over', 'accent-fill-color-secondary')};
  }
  :host([selected]:active) .button.enabled {
    --_fg: ${brush('button-item-foreground-selected-pressed', 'text-on-accent-fill-color-secondary')};
    --_bg: ${brush('button-item-background-selected-pressed', 'accent-fill-color-tertiary')};
  }

  /* The toolkit's HighContrast dictionary, with two changes. It paints the pill in the color
     of the fill it lies on, so that a selected item looks the same as one under the pointer:
     HighlightText instead. And disabled text is GrayText without the opacity. */
  @media (forced-colors: active) {
    .root {
      forced-color-adjust: none;
      --_fg: ButtonText;
      --_pill: HighlightText;
    }
    .root.standard .hover {
      background: none !important;
    }
    :host([selected]) .root,
    :host(:hover) .root.enabled,
    :host(:not([selected]):hover) .root.enabled,
    :host(:active) .root.enabled {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_pill: HighlightText;
    }
    :host(:hover) .root.button.enabled,
    :host(:active) .root.button.enabled {
      --_bg: HighlightText;
      --_fg: Highlight;
    }
    :host([selected]:hover) .root.button.enabled {
      --_bg: ButtonText;
      --_fg: ButtonFace;
    }
    :host([selected]:active) .root.button.enabled {
      --_bg: HighlightText;
      --_fg: Highlight;
    }
    .root.disabled {
      opacity: 1;
      --_fg: GrayText;
    }
    :host([selected]) .root.disabled {
      --_bg: GrayText;
      --_fg: ButtonFace;
      --_pill: ButtonFace;
    }
  }
`;
