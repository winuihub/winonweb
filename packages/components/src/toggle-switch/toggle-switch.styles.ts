import { css } from 'lit';
import { brush, hostStates, states } from '../base/brushes.js';
import { halfStrokeFill } from '../base/styles.js';

/**
 * WinUI DefaultToggleSwitchStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * Layout: header (Margin 0,0,0,4, wraps), then a 3x3 grid: rows 10 / Auto / 10
 * (ToggleSwitchPre/PostContentMargin), columns Auto (40px track) / 12 / Auto (on/off
 * content, vertically centered across all rows). MinWidth 154. The focus target is
 * SwitchAreaGrid (Margin 0,5, spans the grid) with FocusVisualMargin -7,-3,-7,-3.
 *
 * Track: OuterBorder (off) and SwitchKnobBounds (on) are 40x20 rectangles, radius 10.
 * Going On fades OuterBorder out and SwitchKnobBounds in over ControlFasterAnimation-
 * Duration (linear); going Off has no transition, so it swaps instantly.
 *
 * Knob: a 20x20 cell translated 0 / 20px. Inside it the knob is 12x12 at rest and when
 * disabled, 14x14 on pointer over, 17x14 pressed (left-aligned with a 3px margin when
 * off, right-aligned when on), resized over ControlFasterAnimationDuration with
 * ControlFastOutSlowInKeySpline. Its corner radius is 7. The off knob sits at Margin
 * -1,0,0,0 and the on knob at 0,0,1,0, which both center it 9.5px into the cell.
 *
 * These template sizes are ToggleSwitch-specific, so they live here, not in tokens.
 *
 * The --_switch-* variables come from a settings card around the switch, for the toolkit's
 * RightAlignedCompactToggleSwitchStyle: the content before the track, 36 tall, no MinWidth,
 * the whole of it as the focus target, and the knob at a 3px margin in every state.
 *
 * Brushes (rest | pointer over | pressed | disabled):
 *   Off fill    ControlAltFillColor{Secondary|Tertiary|Quarternary|Disabled}
 *   Off stroke  ControlStrongStrokeColor{Default|Default|Default|Disabled}
 *   On fill     AccentFillColor{Default|Secondary|Tertiary|Disabled} (no stroke)
 *   Off knob    TextFillColor{Secondary|Secondary|Secondary|Disabled}
 *   On knob     TextOnAccentFillColor{Primary|Primary|Primary|Disabled}
 *   Header, content  TextFillColorPrimary, disabled TextFillColorDisabled
 */
export const toggleSwitchStyles = css`
  :host {
    display: inline-block;
    vertical-align: middle;
    min-width: var(--_switch-min-width, 154px);

    --_on-stroke: transparent;
    --_off-opacity: 1;
    --_on-opacity: 0;
    --_knob-w: 12px;
    --_knob-h: 12px;
    --_knob-cx: var(--_switch-knob-off, 9.5px);
    --_knob-x: 0px;
  }

  .base {
    color: var(--_fg);
  }

  .header {
    padding-bottom: var(--win-space-4);
    color: ${brush('toggle-switch-header-foreground', 'text-fill-color-primary')};
    overflow-wrap: anywhere;
  }
  :host(:disabled) .header {
    color: ${brush('toggle-switch-header-foreground-disabled', 'text-fill-color-disabled')};
  }
  .header[hidden] {
    display: none;
  }

  .area {
    position: relative;
    display: inline-grid;
    grid-template-columns: var(--_switch-columns, 40px var(--win-space-12) auto);
    grid-template-rows: var(--_switch-rows, 10px auto 10px);
    background-color: var(--_area-bg);
  }

  /* SwitchAreaGrid Margin 0,5 plus FocusVisualMargin -7,-3,-7,-3; the ring adds 3px. */
  .focus-ring {
    inset: var(--_switch-ring, 5px) calc(-1 * var(--win-space-4));
    border-radius: calc(var(--win-corner-radius-control) + 3px); /* FocusVisualMargin -7,-3 */
  }

  .track {
    position: relative;
    grid-row: 2;
    grid-column: var(--_switch-track, 1);
    width: 40px;
    height: 20px;
    border-radius: 10px;
  }
  .track::before,
  .track::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background-clip: padding-box;
  }
  /* OuterBorder */
  .track::before {
    border: var(--win-stroke-width-default) solid var(--_off-stroke);
    background: ${halfStrokeFill('var(--_off-fill)')};
    opacity: var(--_off-opacity);
  }
  /* SwitchKnobBounds */
  .track::after {
    border: var(--_on-stroke-width, 0px) solid var(--_on-stroke);
    background-color: var(--_on-fill);
    opacity: var(--_on-opacity);
  }

  .knob {
    position: absolute;
    z-index: 1;
    top: calc(50% - var(--_knob-h) / 2);
    left: calc(var(--_knob-cx) - var(--_knob-w) / 2);
    width: var(--_knob-w);
    height: var(--_knob-h);
    border-radius: 7px;
    background-color: var(--_knob);
    transform: translateX(var(--_knob-x));
    transition:
      transform var(--win-duration-normal) var(--win-easing-fast-out-slow-in),
      width var(--win-duration-faster) var(--win-easing-fast-out-slow-in),
      height var(--win-duration-faster) var(--win-easing-fast-out-slow-in),
      left var(--win-duration-faster) var(--win-easing-fast-out-slow-in),
      top var(--win-duration-faster) var(--win-easing-fast-out-slow-in);
  }
  :host(:dir(rtl)) .track {
    transform: scaleX(-1);
  }

  .content {
    display: grid;
    grid-row: 1 / 4;
    grid-column: var(--_switch-content, 3);
    align-self: center;
  }
  .on,
  .off {
    grid-area: 1 / 1;
    justify-self: var(--_switch-align, stretch);
  }
  /* Both stay in layout (WinUI toggles Opacity), so the width never jumps. */
  .on,
  :host([checked]) .off {
    visibility: hidden;
  }
  :host([checked]) .on {
    visibility: visible;
  }

  /* --- States ----------------------------------------------------------------- */

  ${states(hostStates(), {
    '--_off-fill': [
      'toggle-switch-fill-off',
      'control-alt-fill-color-secondary',
      'control-alt-fill-color-tertiary',
      'control-alt-fill-color-quarternary',
      'control-alt-fill-color-disabled',
    ],
    '--_off-stroke': [
      'toggle-switch-stroke-off',
      'control-strong-stroke-color-default',
      'control-strong-stroke-color-default',
      'control-strong-stroke-color-default',
      'control-strong-stroke-color-disabled',
    ],
    '--_on-fill': [
      'toggle-switch-fill-on',
      'accent-fill-color-default',
      'accent-fill-color-secondary',
      'accent-fill-color-tertiary',
      'accent-fill-color-disabled',
    ],
    '--_knob': [
      'toggle-switch-knob-fill-off',
      'text-fill-color-secondary',
      'text-fill-color-secondary',
      'text-fill-color-secondary',
      'text-fill-color-disabled',
    ],
    '--_area-bg': ['toggle-switch-container-background', 'subtle-fill-color-transparent'],
    '--_fg': ['toggle-switch-content-foreground', 'text-fill-color-primary', '', '', 'text-fill-color-disabled'],
  })}
  ${states(hostStates('[checked]'), {
    '--_knob': [
      'toggle-switch-knob-fill-on',
      'text-on-accent-fill-color-primary',
      'text-on-accent-fill-color-primary',
      'text-on-accent-fill-color-primary',
      'text-on-accent-fill-color-disabled',
    ],
  })}
  :host(:hover:not(:disabled)) {
    --_knob-w: 14px;
    --_knob-h: 14px;
    --_knob-cx: var(--_switch-knob-hover, 9.5px);
  }
  :host(:active:not(:disabled)),
  :host(:state(pressed):not(:disabled)) {
    --_knob-w: 17px;
    --_knob-h: 14px;
    --_knob-cx: 11.5px;
  }

  :host([checked]) {
    --_off-opacity: 0;
    --_on-opacity: 1;
    --_knob-cx: var(--_switch-knob-on, 9.5px);
    --_knob-x: 20px;
  }
  :host([checked]:active:not(:disabled)),
  :host([checked]:state(pressed):not(:disabled)) {
    --_knob-cx: 8.5px;
  }

  /* Only the Off -> On direction animates opacity and the knob brush. */
  :host([checked]) .track::before,
  :host([checked]) .track::after {
    transition: opacity var(--win-duration-faster) var(--win-easing-linear);
  }
  :host([checked]) .knob {
    transition:
      transform var(--win-duration-normal) var(--win-easing-fast-out-slow-in),
      width var(--win-duration-faster) var(--win-easing-fast-out-slow-in),
      height var(--win-duration-faster) var(--win-easing-fast-out-slow-in),
      left var(--win-duration-faster) var(--win-easing-fast-out-slow-in),
      top var(--win-duration-faster) var(--win-easing-fast-out-slow-in),
      background-color var(--win-duration-faster) var(--win-easing-linear);
  }

  /* Dragging: the knob follows the pointer. */
  :host(:state(dragging)) .knob {
    transform: translateX(var(--_drag-x, 0px));
    transition: none;
  }

  /*
   * High contrast: WinUI's HighContrast dictionary gives the on track Highlight with a
   * 1px stroke and a HighlightText knob; the off track is ButtonFace / ButtonText.
   */
  @media (forced-colors: active) {
    .track,
    .knob {
      forced-color-adjust: none;
    }
    .track {
      --_off-fill: ButtonFace;
      --_off-stroke: ButtonText;
      --_on-fill: Highlight;
      --_on-stroke: Highlight;
      --_on-stroke-width: 1px;
      --_knob: ButtonText;
    }
    :host(:hover:not(:disabled)) .track {
      --_off-fill: HighlightText;
      --_off-stroke: Highlight;
      --_on-fill: ButtonFace;
      --_on-stroke: ButtonText;
    }
    :host(:hover:not(:disabled):not([checked])) .track {
      --_knob: Highlight;
    }
    :host([checked]) .track {
      --_knob: HighlightText;
    }
    :host([checked]:hover:not(:disabled)) .track {
      --_knob: ButtonText;
    }
    :host(:disabled) .track {
      --_off-fill: Canvas;
      --_off-stroke: GrayText;
      --_on-fill: Canvas;
      --_on-stroke: GrayText;
      --_knob: GrayText;
    }
  }
`;
