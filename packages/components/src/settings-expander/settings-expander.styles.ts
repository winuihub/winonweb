import { css } from 'lit';
import { CONTROL_ELEVATION, brush, states } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * The toolkit's SettingsExpander (SettingsExpander.xaml, CommunityToolkit SettingsControls
 * 8.2.251219): an Expander whose header is a SettingsCard and whose content is a list of them.
 *
 *   Header         the card's row, Padding 16,16,4,16, beside a 32px chevron box with
 *                  Margin 0,0,8,0 and a 16px chevron. The box has no fill of its own
 *   Background     closed CardBackgroundFillColorDefault; open, or disabled, the style sets
 *                  none and ToggleButton's ControlFillColorDefault stays. Hover and press as
 *                  a card's: ControlFillColor{Secondary|Tertiary}
 *   Border         CardStrokeColorDefault, ControlElevationBorder, ControlStrokeColorDefault
 *                  (pressed and disabled). The text keeps its color when pressed
 *   Content        MinHeight 16, a CardStrokeColorDefault border 1,0,1,1, no fill. What is in
 *                  it starts 2px higher, so the first item's top border is cut off by the
 *                  header's edge
 *   Items          see settings-card.styles.ts
 *
 * Focus rings lie outside an item, over its neighbours and the expander's border, so the
 * content is only clipped while it slides.
 */
export const settingsExpanderStyles = css`
  :host {
    position: relative;
    display: block;
    min-width: 148px;
    isolation: isolate;

    --_description-fg: var(--win-text-fill-color-secondary);
    --_content-border: ${brush('expander-content-border-brush', 'card-stroke-color-default')};
    --_r: ${strokedRadius('control')};
  }

  /* --- Header ------------------------------------------------------------------- */

  .toggle {
    position: relative;
    display: flex;
    align-items: center;
    min-height: 68px;
    border: var(--win-stroke-width-default) solid;
    border-color: var(--_border-top) var(--_border-side) var(--_border-bottom);
    border-radius: var(--_r);
    background: var(--_bg) padding-box;
    touch-action: manipulation;
  }
  .expanded > .toggle {
    /* The Checked states of the toolkit's header leave it a ToggleButton's own background. */
    --_bg: ${brush('toggle-button-background', 'control-fill-color-default')};
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  .fit {
    flex: 1 1 auto;
  }
  .row {
    position: relative;
    min-height: 68px;
    padding-block: 16px;
    padding-inline: 16px 4px;
  }

  .chevron-box {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    margin-inline-end: 8px;
    color: var(--_chevron);
  }
  .chevron {
    display: block;
    width: 16px;
    height: 16px;
    overflow: visible;
  }
  .chevron.points-up {
    rotate: 180deg;
  }

  /* The button itself, over the header for its ring; clicks go to what is under it. */
  .surface {
    position: absolute;
    z-index: 2;
    inset: calc(-1 * var(--win-stroke-width-default));
    border-radius: calc(var(--win-corner-radius-control) + 1px); /* FocusVisualMargin -3 */
    outline: none;
    pointer-events: none;
  }
  .expanded > .toggle > .surface {
    border-end-start-radius: 1px;
    border-end-end-radius: 1px;
  }
  .surface:focus-visible {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }
  .toggle:focus-within {
    z-index: 2;
  }

  /* --- Content ------------------------------------------------------------------- */

  .clip.sliding {
    overflow: hidden;
    overflow: clip;
  }
  .content {
    min-height: 16px;
    border: var(--win-stroke-width-default) solid var(--_content-border);
    border-top-width: 0;
    border-radius: 0 0 var(--_r) var(--_r);
  }
  .content[hidden],
  .content > [hidden] {
    display: none;
  }
  /* What is above the header's edge, or in the bottom corners, does not show. Cards see to
     that themselves, for their rings. */
  .items-header.cut {
    clip-path: inset(2px 0 0);
  }
  .items-footer.cut {
    overflow: hidden;
    border-radius: 0 0 var(--win-corner-radius-control) var(--win-corner-radius-control);
  }

  /* DefaultSettingsExpanderItemStyle and ClickableSettingsExpanderItemStyle. The toolkit
     has an ItemsHeader or ItemsFooter card ask for the style; here it just gets it. */
  .body {
    margin-top: -2px;
    --_item-min-height: 52px;
    --_item-padding-block: 8px;
    --_item-padding-start: 58px;
    --_item-padding-end: 44px;
    --_item-click-padding-end: 16px;
    --_item-border-width: var(--win-stroke-width-default) 0 0;
    --_item-radius: 0;
    --_item-focus-layer: 1;
  }

  /* --- States ------------------------------------------------------------------ */

  ${states([':host', '.toggle:hover, .expanded > .toggle:hover', '.root > .toggle.pressed', ':host([disabled]) .root > .toggle'], {
    '--_bg': [
      'settings-card-background',
      'card-background-fill-color-default',
      'control-fill-color-secondary',
      'control-fill-color-tertiary',
      '',
    ],
    '--_fg': ['settings-card-foreground', 'text-fill-color-primary', '', '', 'text-fill-color-disabled'],
    '--_description-fg': ['settings-card-foreground', '', '', '', 'text-fill-color-disabled'],
    '--_chevron': ['expander-chevron*-foreground', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-primary', ''],
    '--_border': [
      'settings-card-border-brush',
      'card-stroke-color-default',
      CONTROL_ELEVATION,
      'control-stroke-color-default',
      'control-stroke-color-default',
    ],
  })}
  :host([disabled]) .root > .toggle {
    --_bg: ${brush('toggle-button-background', 'control-fill-color-default')};
    --_chevron: ${brush('expander-header-disabled-foreground', 'text-fill-color-disabled')};
  }
  :host([disabled]) .icon ::slotted(img) {
    opacity: 0.4;
  }

  /* High contrast: the HighContrast dictionaries of SettingsCard and Expander. */
  @media (forced-colors: active) {
    .toggle,
    .content {
      forced-color-adjust: none;
    }
    .chevron-box {
      color: var(--_fg);
    }
    .root > .toggle,
    .expanded > .toggle {
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_description-fg: ButtonText;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
    .content {
      --_content-border: CanvasText;
    }
    .root > .toggle:hover,
    .root > .toggle.pressed {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host([disabled]) .root > .toggle {
      --_bg: ButtonFace;
      --_fg: GrayText;
      --_description-fg: GrayText;
      --_border-top: GrayText;
      --_border-side: GrayText;
      --_border-bottom: GrayText;
    }
  }
`;
