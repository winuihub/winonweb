/**
 * Motion: WinUI's control animation durations and easing curves. Durations collapse to
 * 0ms under `prefers-reduced-motion: reduce`, matching Windows' "Animation effects" off.
 */
import { duration, metric } from './define.mjs';

const durations = [
  { name: 'duration-faster', value: duration('ControlFasterAnimationDuration'), winui: 'ControlFasterAnimationDuration',
    description: 'Micro feedback: pressed states, glyph swaps.' },
  { name: 'duration-fast', value: duration('ControlFastAnimationDuration'), winui: 'ControlFastAnimationDuration',
    description: 'Most control state transitions.' },
  { name: 'duration-normal', value: duration('ControlNormalAnimationDuration'), winui: 'ControlNormalAnimationDuration',
    description: 'Larger movements: expanders, flyout entrance.' },
  { name: 'duration-slow', value: '333ms', description: 'Page-level transitions.' },
  { name: 'duration-slower', value: '500ms', description: 'Large, infrequent transitions.' },
].map((t) => ({ group: ['motion', 'duration'], type: 'duration', reducedMotion: '0ms', ...t }));

const easings = [
  { name: 'easing-fast-out-slow-in', value: metric('ControlFastOutSlowInKeySpline').split(',').map(Number),
    winui: 'ControlFastOutSlowInKeySpline', description: 'Entering and point-to-point motion (decelerate).' },
  { name: 'easing-slow-out-fast-in', value: [1, 0, 1, 1], description: 'Exiting motion (accelerate).' },
  { name: 'easing-linear', value: [0, 0, 1, 1], description: 'Opacity fades and progress.' },
].map((t) => ({ group: ['motion', 'easing'], type: 'cubicBezier', ...t }));

export default [...durations, ...easings];
