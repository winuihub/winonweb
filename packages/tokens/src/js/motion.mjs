/**
 * WinUI's page transitions, for the element whose content changes when someone navigates. The values
 * are those of NavigationThemeTransition (ThemeTransitions.cpp in microsoft-ui-xaml), and a film of
 * the running WinUI shows the same.
 */

const IN = 'cubic-bezier(0.1, 0.9, 0.2, 1)';
const OUT = 'cubic-bezier(0.7, 0, 1, 0.5)';
const FADE = 'cubic-bezier(0.17, 0.17, 0, 1)';

const x = (px) => ({ translate: `${px}px 0` });
const y = (px) => ({ translate: `0 ${px}px` });
const REST = { translate: '0 0' };

/** Pages that slide take no clicks on the way. */
const animation = (frames, duration, easing = 'linear', inert = false) => [
  inert ? frames.map((frame) => ({ ...frame, pointerEvents: 'none' })) : frames,
  { duration, easing, fill: 'both' },
];

/** XAML's ExponentialEase with an exponent of 6. CSS has no such curve, so it is 20 straight pieces. */
const exponential = (from, to, easeOut, until = 1) =>
  Array.from({ length: 21 }, (_, i) => {
    const t = (i / 20) * until;
    const eased = (Math.exp(6 * (easeOut ? 1 - t : t)) - 1) / (Math.exp(6) - 1);
    return y(from + (to - from) * (easeOut ? 1 - eased : eased));
  });

/** Sideways: the old page goes 150 one way, and the new one comes the last 200 from the other side. */
function sideways(sign, back) {
  const [out, from] = back ? [-200 * sign, 150 * sign] : [150 * sign, -200 * sign];
  return {
    out: [animation([REST, x(out)], 150, OUT, true)],
    in: [animation([x(from), REST], 300, IN, true)],
  };
}

const scale = (from, to, duration, easing) => animation([{ scale: from }, { scale: to }], duration, easing);
const fade = (from, to, duration, easing) => animation([{ opacity: from }, { opacity: to }], duration, easing);

const TRANSITIONS = {
  entrance: (back) =>
    back
      ? { out: [animation([REST, y(140)], 150, OUT)], in: [fade(0, 1, 300, IN)] }
      : { out: [fade(1, 0, 150, OUT)], in: [animation([y(140), REST], 300, IN)] },
  // WinUI shows both pages at once, for the 100 ms that the old one takes to fade.
  'drill-in': (back) =>
    back
      ? {
          out: [scale(1, 0.96, 100, IN), fade(1, 0, 100, FADE)],
          in: [scale(1.06, 1, 333, 'cubic-bezier(0.12, 0, 0, 1)'), fade(0, 1, 333, FADE)],
        }
      : {
          out: [scale(1, 1.04, 100, IN), fade(1, 0, 100, FADE)],
          in: [scale(0.94, 1, 783, IN), fade(0, 1, 333, FADE)],
        },
  'from-left': (back) => sideways(1, back),
  'from-right': (back) => sideways(-1, back),
  // The old page waits for 250 ms, or starts on a way of 600 ms, of which only the first 250 show.
  'from-bottom': (back) =>
    back
      ? { out: [animation(exponential(0, 200, false, 250 / 600), 250, 'linear', true)], in: [] }
      : {
          out: [animation([REST, REST], 250, 'linear', true)],
          in: [animation(exponential(200, 0, true), 350, 'linear', true)],
        },
};

/** The transition each element is in. */
const running = new WeakMap();

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Change the page in `element` the way WinUI navigates: the old content leaves, `update` puts the new
 * content in place, and that comes in. `update` may return a promise, and nothing shows until it is
 * settled. For people who ask their system for less motion, only `update` runs.
 *
 * A transition that starts during another one takes its place. Every `update` runs, in order.
 */
export async function pageTransition(element, update, { transition = 'entrance', back = false } = {}) {
  const before = running.get(element);
  const steps = TRANSITIONS[transition]?.(back);
  if (!steps || reduced() || document.hidden || typeof element.animate !== 'function') {
    before?.skip();
    running.delete(element);
    await update();
    return;
  }

  let animations = [];
  let skip;
  const skipped = new Promise((resolve) => (skip = resolve));
  const run = {
    /** The old page is out of sight, or on its way, so the next transition has nothing to take away. */
    leaving: true,
    skip() {
      skip();
      run.change();
      for (const a of animations) a.cancel();
    },
    /** `update`, once. */
    change() {
      return (run.changed ??= (async () => update())());
    },
  };
  const play = (list) => (animations = list.map(([frames, timing]) => element.animate(frames, timing)));
  const ended = () => Promise.race([skipped, Promise.allSettled(animations.map((a) => a.finished))]);

  const leaving = before?.leaving;
  before?.skip();
  running.set(element, run);
  try {
    if (leaving) play([fade(0, 0, 0)]);
    else {
      play(steps.out);
      await ended();
      if (running.get(element) !== run) return await run.changed;
      const gone = element.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 0, fill: 'both' });
      for (const a of animations) a.cancel();
      animations = [gone];
    }
    await run.change();
    if (running.get(element) !== run) return;
    run.leaving = false;
    const hidden = animations;
    play(steps.in);
    for (const a of hidden) a.cancel();
    await ended();
  } finally {
    // Also when `update` fails: the page does not stay hidden.
    for (const a of animations) a.cancel();
    if (running.get(element) === run) running.delete(element);
  }
}
