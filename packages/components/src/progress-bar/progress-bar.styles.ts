import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * WinUI ProgressBar (Microsoft.UI.Xaml.Controls, generic.xaml WinAppSDK WinUI 2.3.9).
 *
 * A 3px row (ProgressBarMinHeight). The track is a 1px line (ProgressBarTrackHeight,
 * radius 0.5) centred in it, ControlStrongStrokeColorDefault. The determinate indicator
 * is 3px tall, ProgressBarCornerRadius 1.5, AccentFillColorDefault, its width the value's
 * share of the track.
 *
 * Paused: SystemFillColorCaution; error: SystemFillColorCritical, both with a 167ms color
 * animation. Indeterminate hides the track and runs two accent segments every 2s, sized
 * and moved in code (ProgressBar.cpp UpdateWidthBasedTemplateSettings):
 *   segment 1: 40% wide, translateX -100% -> 300% of itself over 0-1.5s, spline 0.4,0,0.6,1
 *   segment 2: 60% wide, holds at -150% until 0.75s, then -> 166% at 2s, same spline
 * Indeterminate + paused or error stops the segments and shows the full-width bar in the
 * caution / critical color (Gallery capture); WinUI slides it in over 0.75s, ease 0,0,0,1.
 *
 * Dark error: XAML says #FF99A4 (SystemFillColorCritical). The Gallery drew #C42B1C, cause
 * not verified; this follows the XAML.
 */
export const progressBarStyles = css`
  :host {
    display: block;
    min-height: 3px;
    --_track: ${brush('progress-bar-background', 'control-strong-stroke-color-default')};
    --_indicator: ${brush('progress-bar-foreground', 'accent-fill-color-default')};
    --_dir: 1;
  }
  :host([paused]) {
    --_indicator: ${brush('progress-bar-paused-foreground-color', 'system-fill-color-caution')};
  }
  :host([error]) {
    --_indicator: ${brush('progress-bar-error-foreground-color', 'system-fill-color-critical')};
  }

  .base {
    position: relative;
    height: 3px;
    overflow: hidden;
    border-radius: 1.5px;
  }

  .track {
    position: absolute;
    inset-inline: 0;
    top: 1px;
    height: 1px;
    border-radius: 0.5px;
    background-color: var(--_track);
  }

  .indicator,
  .segment {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    height: 3px;
    border-radius: 1.5px;
    background-color: var(--_indicator);
    transition: background-color var(--win-duration-fast) var(--win-easing-linear);
  }
  .indicator {
    width: calc(var(--_f) * 100%);
  }
  .segment {
    display: none;
  }

  /* --- Indeterminate ---------------------------------------------------------- */

  :host([indeterminate]) .track,
  :host([indeterminate]) .indicator {
    display: none;
  }
  :host([indeterminate]) .segment {
    display: block;
    animation-duration: 2s;
    animation-iteration-count: infinite;
    animation-timing-function: linear;
  }
  :host([indeterminate]) .segment.one {
    width: 40%;
    animation-name: win-progress-one;
  }
  :host([indeterminate]) .segment.two {
    width: 60%;
    animation-name: win-progress-two;
  }
  /* Right to left: the segments start at the right edge and travel left. */
  :host(:dir(rtl)) {
    --_dir: -1;
  }

  @keyframes win-progress-one {
    0% {
      translate: calc(var(--_dir) * -100%) 0;
      animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
    }
    75%,
    100% {
      translate: calc(var(--_dir) * 300%) 0;
    }
  }
  @keyframes win-progress-two {
    0%,
    37.5% {
      translate: calc(var(--_dir) * -150%) 0;
      animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
    }
    100% {
      translate: calc(var(--_dir) * 166%) 0;
    }
  }

  :host([indeterminate][paused]) .segment.one,
  :host([indeterminate][error]) .segment.one {
    display: none;
  }
  :host([indeterminate][paused]) .segment.two,
  :host([indeterminate][error]) .segment.two {
    width: 100%;
    animation: win-progress-settle 0.75s cubic-bezier(0, 0, 0, 1) both;
  }
  @keyframes win-progress-settle {
    from {
      translate: calc(var(--_dir) * -100%) 0;
    }
    to {
      translate: 0 0;
    }
  }

  /* Reduced motion: a still segment still says "working". */
  @media (prefers-reduced-motion: reduce) {
    :host([indeterminate]) .segment.one {
      display: none;
    }
    :host([indeterminate]) .segment.two {
      animation: none;
      translate: calc(var(--_dir) * 33%) 0;
    }
    :host([indeterminate][paused]) .segment.two,
    :host([indeterminate][error]) .segment.two {
      translate: 0 0;
    }
  }

  /* High contrast: WinUI's HighContrast brushes (track Canvas, bordered in CanvasText). */
  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
      --_track: CanvasText;
      --_indicator: Highlight;
    }
    :host([paused]) .base {
      --_indicator: CanvasText;
    }
    :host([error]) .base {
      --_indicator: LinkText;
    }
  }
`;
