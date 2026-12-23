import { css } from 'lit';
import { CONTROL_ELEVATION, brush, edges, states } from '../base/brushes.js';

/**
 * WinUI DefaultSliderStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * Horizontal row, 32px (SliderHorizontalHeight): SliderPreContentMargin 14, a 4px track
 * (SliderTrackThemeHeight, radius 2), SliderPostContentMargin 14. Columns: the value
 * fill (HorizontalDecreaseRect), the 18px thumb, the rest. So the thumb's center runs from
 * 9px to width - 9px: center = 9 + fraction * (width - 18) (Gallery: 130.2 computed,
 * 130.5 measured), and the fill ends at the thumb's left edge.
 *
 * Thumb: 18px layout box, its Border has Margin -2, so the visible disc is 22px with
 * SliderThumbCornerRadius 10, ControlSolidFillColorDefault, elevation border. Inside, a
 * 12px accent dot scaled 0.86 at rest (167ms back), 1.167 on hover (250ms), 0.71 pressed
 * (250ms), 1.167 disabled (167ms), spline 0,0,0,1.
 *
 *   Track       ControlStrongFillColorDefault; disabled ControlStrongFillColorDisabled
 *   Value fill  AccentFillColor{Default|Secondary|Tertiary|Disabled}
 *   Dot         same as the value fill
 *   Ticks       outside: ControlStrongFillColorDefault, 4px tall, 4px off the track;
 *               inline: ControlFillColorInputActive across the track. One device pixel wide.
 *   Header      TextFillColorPrimary, SliderTopHeaderMargin 0,0,0,4.
 *
 * Vertical (SliderVerticalWidth 32) mirrors it: the fill grows up from the bottom.
 */
export const sliderStyles = css`
  :host {
    display: inline-block;
    vertical-align: middle;
    min-width: 32px;
    width: 200px;
    touch-action: pan-y;

    --_inline-tick: ${brush('slider-inline-tick-bar-fill', 'control-fill-color-input-active')};
    --_scale: 0.86;
    --_scale-duration: var(--win-duration-fast);
    --_tick-width: 1px;
  }
  :host([orientation='vertical']) {
    width: auto;
    height: 120px;
    touch-action: pan-x;
  }
  @media (min-resolution: 2dppx) {
    :host {
      --_tick-width: 0.5px;
    }
  }

  :host([orientation='vertical']) .root {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  /* SliderTopHeaderMargin 0,0,0,4 under WinUI's 19px line: 20px + 3px here. */
  .header {
    margin: 0 0 calc(var(--win-space-4) - 1px);
    color: var(--_header);
    overflow-wrap: anywhere;
  }
  .header[hidden] {
    display: none;
  }

  .container {
    position: relative;
    height: var(--win-control-min-height);
    background-color: var(--_container);
  }
  :host([orientation='vertical']) .container {
    flex: 1 1 auto;
    width: 32px;
    height: auto;
    min-height: 32px;
  }

  /* FocusVisualMargin -7,0,-7,0 around the 32px container; the ring adds 3px itself. */
  .focus-ring {
    inset: 3px -4px;
    border-radius: calc(var(--win-corner-radius-control) + 1.5px); /* FocusVisualMargin -7,0 */
  }
  :host([orientation='vertical']) .focus-ring {
    inset: -4px 3px;
  }

  .track,
  .fill {
    position: absolute;
    border-radius: 2px;
  }
  .track {
    inset-inline: 0;
    top: 14px;
    height: var(--win-slider-track-height, 4px);
    background-color: var(--_track);
  }
  .fill {
    inset-inline-start: 0;
    top: 14px;
    height: var(--win-slider-track-height, 4px);
    width: calc((100% - 18px) * var(--_f));
    background-color: var(--_value);
  }
  :host([orientation='vertical']) .track {
    inset: 0 auto 0 14px;
    width: var(--win-slider-track-height, 4px);
    height: auto;
  }
  :host([orientation='vertical']) .fill {
    inset: auto auto 0 14px;
    width: var(--win-slider-track-height, 4px);
    height: calc((100% - 18px) * var(--_f));
  }

  .thumb {
    position: absolute;
    top: 5px;
    inset-inline-start: calc((100% - 18px) * var(--_f) - 2px);
    width: 22px;
    height: 22px;
    border: var(--win-stroke-width-default) solid;
    border-color: ${edges('slider-thumb-border-brush', CONTROL_ELEVATION)};
    border-radius: 10px;
    background: ${brush('slider-outer-thumb-background', 'control-solid-fill-color-default')} padding-box;
  }
  :host([orientation='vertical']) .thumb {
    top: auto;
    left: 5px;
    bottom: calc((100% - 18px) * var(--_f) - 2px);
  }
  .thumb-dot {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background-color: var(--_dot);
    translate: -50% -50%;
    scale: var(--_scale);
    transition: scale var(--_scale-duration) var(--win-easing-fast-out-slow-in);
  }

  .tick {
    position: absolute;
    width: var(--_tick-width);
    height: 4px;
    inset-inline-start: calc(9px + (100% - 18px) * var(--_t));
    translate: -50% 0;
    background-color: var(--_tick);
  }
  .tick.before {
    top: 6px;
  }
  .tick.after {
    top: 22px;
  }
  .tick.inline {
    top: 14px;
    background-color: var(--_inline-tick);
  }
  :host([orientation='vertical']) .tick {
    width: 4px;
    height: var(--_tick-width);
    inset-inline-start: auto;
    bottom: calc(9px + (100% - 18px) * var(--_t));
    translate: 0 50%;
  }
  :host([orientation='vertical']) .tick.before {
    top: auto;
    left: 6px;
  }
  :host([orientation='vertical']) .tick.after {
    top: auto;
    left: 22px;
  }
  :host([orientation='vertical']) .tick.inline {
    top: auto;
    left: 14px;
  }

  /* --- States ---------------------------------------------------------------- */

  ${states([':host', ':host(:hover:not(:disabled))', ':host(:state(pressed):not(:disabled))', ':host(:disabled)'], {
    '--_track': [
      'slider-track-fill',
      'control-strong-fill-color-default',
      'control-strong-fill-color-default',
      'control-strong-fill-color-default',
      'control-strong-fill-color-disabled',
    ],
    '--_value': [
      'slider-track-value-fill',
      'accent-fill-color-default',
      'accent-fill-color-secondary',
      'accent-fill-color-tertiary',
      'accent-fill-color-disabled',
    ],
    '--_dot': [
      'slider-thumb-background',
      'accent-fill-color-default',
      'accent-fill-color-secondary',
      'accent-fill-color-tertiary',
      'accent-fill-color-disabled',
    ],
    '--_tick': ['slider-tick-bar-fill', 'control-strong-fill-color-default', '', '', 'control-strong-fill-color-disabled'],
    '--_header': ['slider-header-foreground', 'text-fill-color-primary', '', '', 'text-fill-color-disabled'],
    '--_container': ['slider-container-background', 'control-fill-color-transparent'],
  })}
  :host(:hover:not(:disabled)) {
    --_scale: 1.167;
    --_scale-duration: var(--win-duration-normal);
  }
  :host(:state(pressed):not(:disabled)) {
    --_scale: 0.71;
    --_scale-duration: var(--win-duration-normal);
  }
  :host(:disabled) {
    --_scale: 1.167;
  }

  /* High contrast: WinUI's HighContrast Slider brushes. */
  @media (forced-colors: active) {
    .container {
      forced-color-adjust: none;
      --_container: transparent;
      --_track: ButtonText;
      --_value: Highlight;
      --_tick: ButtonText;
      --_inline-tick: ButtonFace;
    }
    .thumb {
      border-color: ButtonText;
      background-color: ButtonText;
    }
    .thumb-dot {
      background-color: ButtonFace;
    }
    :host(:hover:not(:disabled)) .thumb-dot {
      background-color: Highlight;
    }
    :host(:state(pressed):not(:disabled)) .thumb-dot {
      background-color: LinkText;
    }
    :host(:disabled) .container {
      --_track: GrayText;
      --_value: GrayText;
      --_tick: GrayText;
    }
    :host(:disabled) .thumb {
      border-color: GrayText;
      background-color: GrayText;
    }
  }
`;
