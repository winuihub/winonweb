import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * WinUI ProgressRing: an AnimatedVisualPlayer (Stretch Fill) playing one of two LottieGen
 * visuals (microsoft-ui-xaml controls/dev/ProgressRing/AnimatedVisuals, MIT).
 *
 * Indeterminate (80x80 visual): radius 35, stroke 7.5 (0.4375 / 0.09375 of the size),
 * round caps. One 2 s loop, every easing CubicBezier (0.167,0.167)(0.833,0.833), which
 * is linear: the arc rotates 0 -> 900 deg while it grows from 0.0001 to half the circle
 * (first second) and its tail then catches up (second second). Circumference 2*pi*35 =
 * 219.9115; the dash keyframes below are those trims in user units.
 *
 * Determinate (32x32 visual): radius 14.16, stroke 2.655 (0.4425 / 0.08297 of the size).
 * The arc length is set from code (win-progress-ring.ts).
 *
 * Both start at 12 o'clock and run clockwise: the circle is turned -90 deg, since an SVG
 * circle starts at 3 o'clock.
 *
 * Foreground ProgressRingForegroundThemeBrush = AccentFillColorDefault (#0067C0 /
 * #4CC2FF, HC Highlight), taken as currentColor so `color` restyles the arc as WinUI's
 * Foreground does. Background ProgressRingBackgroundThemeBrush = transparent (HC
 * ButtonFace): the track part, the full ring under the arc.
 */
export const progressRingStyles = css`
  :host {
    display: inline-block;
    vertical-align: middle;
    width: 32px;
    height: 32px;
    min-width: 16px;
    min-height: 16px;
    color: ${brush('progress-ring-foreground-theme-brush', 'accent-fill-color-default')};
    --_track: ${brush('progress-ring-background-theme-brush', 'control-fill-color-transparent')};
  }
  :host([hidden]) {
    display: none;
  }

  .base {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }
  /* IsActive false: LayoutRoot opacity 0, the player stopped, the size kept. */
  :host([inactive]) .base {
    opacity: 0;
  }

  .track,
  .arc {
    fill: none;
    stroke-linecap: round;
    transform-box: fill-box;
    transform-origin: center;
    transform: rotate(-90deg);
  }
  .track {
    stroke: var(--_track);
  }
  .arc {
    stroke: currentColor;
  }

  .indeterminate .arc {
    stroke-dasharray: 0.021991 219.9115;
    animation: win-progress-ring-spin 2s linear infinite;
  }
  :host([inactive]) .indeterminate .arc {
    animation-play-state: paused;
  }
  @keyframes win-progress-ring-spin {
    0% {
      transform: rotate(-90deg);
      stroke-dasharray: 0.021991 219.9115;
      stroke-dashoffset: 0;
    }
    50% {
      transform: rotate(360deg);
      stroke-dasharray: 109.95574 219.9115;
      stroke-dashoffset: 0;
    }
    100% {
      transform: rotate(810deg);
      stroke-dasharray: 0 219.9115;
      stroke-dashoffset: -109.95574;
    }
  }

  /* Reduced motion: the half-ring frame, still, says "working" without the spin. */
  @media (prefers-reduced-motion: reduce) {
    .indeterminate .arc {
      animation: none;
      transform: rotate(360deg);
      stroke-dasharray: 109.95574 219.9115;
    }
  }

  @media (forced-colors: active) {
    :host {
      forced-color-adjust: none;
      color: Highlight;
      --_track: ButtonFace;
    }
  }
`;
