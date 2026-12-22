import { css } from 'lit';
import { strokedRadius } from '../base/styles.js';

/**
 * The surface of the toolkit's SettingsCard (SettingsCard.xaml, CommunityToolkit
 * SettingsControls 8.2.251219); settings-row.styles.ts has what is on it.
 *
 *   Box            MinWidth 148, MinHeight 68, Padding 16, a 1px border (InnerBorderEdge),
 *                  ControlCornerRadius, HorizontalAlignment Stretch
 *   Action icon    ChevronRight at 13px, Margin 14,0,0,0, centred over both rows; only on a
 *                  card that can be clicked
 *   Background     CardBackgroundFillColorDefault, ControlFillColor{Secondary|Tertiary}; an
 *                  83ms BrushTransition
 *   Border         CardStrokeColorDefault, ControlElevationBorder, ControlStrokeColorDefault
 *   Text and icon  TextFillColor{Primary|Primary|Secondary}. Disabled greys these and the
 *                  action icon, and leaves the surface as it is
 *
 * In a SettingsExpander a card is an item (DefaultSettingsExpanderItemStyle): MinHeight 52,
 * Padding 58,8,44,8 (58,8,16,8 when it can be clicked), only a top border, no corners. The
 * expander sets the --_item-* variables for the cards in its items slot.
 */
export const settingsCardStyles = css`
  :host {
    position: relative;
    display: block;
    min-width: 148px;

    --_bg: var(--win-card-background-fill-color-default);
    --_fg: var(--win-text-fill-color-primary);
    --_description-fg: var(--win-text-fill-color-secondary);
    --_action-fg: var(--win-text-fill-color-primary);
    --_border-top: var(--win-card-stroke-color-default);
    --_border-side: var(--win-card-stroke-color-default);
    --_border-bottom: var(--win-card-stroke-color-default);
  }
  /* The next item starts where this one ends, and the ring lies outside it. */
  :host(:focus-within) {
    z-index: var(--_item-focus-layer, auto);
  }

  .fit {
    height: 100%;
  }

  .root {
    position: relative;
    height: 100%;
    min-height: var(--_item-min-height, 68px);
    padding-block: var(--_item-padding-block, 16px);
    padding-inline: var(--_item-padding-start, 16px) var(--_item-padding-end, 16px);
    border: var(--win-stroke-width-default) solid;
    border-width: var(--_item-border-width, var(--win-stroke-width-default));
    border-color: var(--_border-top) var(--_border-side) var(--_border-bottom);
    border-radius: var(--_item-radius, ${strokedRadius('control')});
    background: var(--_bg) padding-box;
    transition: background-color var(--win-duration-faster) var(--win-easing-linear);
  }
  .root.clickable {
    padding-inline-end: var(--_item-click-padding-end, 16px);
    touch-action: manipulation;
  }

  /* The items start 2px above the edge of the content, under the header's border; and the
     grid around them has the expander's bottom corners. */
  .root.first {
    padding-top: calc(var(--_item-padding-block, 16px) - 1px);
    border-top: 2px solid transparent;
  }
  .root.last {
    border-radius: 0 0 var(--win-corner-radius-control) var(--win-corner-radius-control);
  }

  .action {
    grid-area: 1 / 4 / span 2;
    align-self: center;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 13px;
    min-height: 13px;
    margin-inline-start: 14px;
    color: var(--_action-fg);
    font: 13px/13px var(--win-font-family-icons);
  }
  .action ::slotted(*) {
    max-width: 13px;
    max-height: 13px;
    font-size: 13px;
    line-height: 13px;
  }
  /* The chevron points where the card leads. */
  :host(:dir(rtl)) .action.chevron {
    scale: -1 1;
  }

  /* The button itself: what has focus, and what assistive technology finds. It lies over
     the card for its ring; clicks go to what is under it. */
  .surface {
    position: absolute;
    z-index: 1;
    inset: 0;
    border-radius: calc(var(--win-corner-radius-control) + 1px); /* FocusVisualMargin -3 */
    outline: none;
    pointer-events: none;
  }
  .item > .surface {
    border-radius: 1px;
  }
  .surface:focus-visible {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  /* --- States ------------------------------------------------------------------ */

  .fit:hover > .clickable {
    --_bg: var(--win-control-fill-color-secondary);
    --_border-top: var(--win-control-elevation-border-color-top);
    --_border-side: var(--win-control-elevation-border-color);
    --_border-bottom: var(--win-control-elevation-border-color-bottom);
  }
  .fit > .clickable.pressed {
    --_bg: var(--win-control-fill-color-tertiary);
    --_fg: var(--win-text-fill-color-secondary);
    --_border-top: var(--win-control-stroke-color-default);
    --_border-side: var(--win-control-stroke-color-default);
    --_border-bottom: var(--win-control-stroke-color-default);
  }
  .root.disabled {
    --_fg: var(--win-text-fill-color-disabled);
    --_description-fg: var(--win-text-fill-color-disabled);
    --_action-fg: var(--win-text-fill-color-disabled);
  }
  /* SettingsCardBitmapIconDisabledOpacity */
  .root.disabled > .icon ::slotted(img) {
    opacity: 0.4;
  }

  /* High contrast: the HighContrast dictionary's system colors. */
  @media (forced-colors: active) {
    .root {
      forced-color-adjust: none;
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_description-fg: ButtonText;
      --_action-fg: ButtonText;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
    .fit:hover > .clickable,
    .fit > .clickable.pressed {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    .fit > .clickable.pressed {
      --_description-fg: Highlight;
      --_border-top: HighlightText;
      --_border-side: HighlightText;
      --_border-bottom: HighlightText;
    }
    .root.disabled {
      --_fg: GrayText;
      --_description-fg: GrayText;
      --_action-fg: GrayText;
    }
  }
`;
