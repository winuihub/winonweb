import { svg } from 'lit';

/**
 * AnimatedChevronDownSmallVisualSource (microsoft-ui-xaml AnimatedVisuals), the 12x12
 * chevron of DropDownButton and SplitButton: the path of its one shape, in DIP about the
 * centre of the icon. The Lottie draws it at 4x in a 48x48 composition that AnimatedIcon
 * scales to 12x12, so the coordinates carry over.
 */
export const CHEVRON_PATH =
  'M-3.854-2.104C-3.659-2.299-3.341-2.299-3.146-2.104L0 1.043L3.146-2.104' +
  'C3.341-2.299 3.659-2.299 3.854-2.104C4.049-1.909 4.049-1.591 3.854-1.396' +
  'L0.354 2.104C0.159 2.299-0.159 2.299-0.354 2.104L-3.854-1.396' +
  'C-4.049-1.591-4.049-1.909-3.854-2.104Z';

/** The chevron as SVG content for a `viewBox="-6 -6 12 12"` box. */
export const chevronPath = svg`<path fill="currentColor" d=${CHEVRON_PATH}></path>`;

/**
 * The chevron's press and release, from the same visual source (29 frames at 60 fps).
 * Its offset runs 24 -> 31.5 of the 48 composition units (1.875 DIP down) by frame 9
 * on a press, and on release (PressedToNormal, frames 10.05-29) back up past rest to 21
 * (0.75 DIP up) at frame 15 and down to 24. NormalToPointerOver has no motion.
 */
export const CHEVRON_PRESS = { offset: 1.875, duration: 150, easing: 'cubic-bezier(0.167, 0.167, 0.65, 1)' };
export const CHEVRON_RELEASE = {
  overshoot: -0.75,
  duration: ((29 - 10.05) / 60) * 1000,
  at: (15 - 10.05) / (29 - 10.05),
  easeUp: 'cubic-bezier(0.55, 0, 0.75, 1)',
  easeSettle: 'cubic-bezier(0.35, 0, 0, 1)',
};

const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Play the press (`down`) or the release on a chevron element. Returns the animation,
 * which the caller cancels before the next one; null where Web Animations is missing.
 */
export function animateChevron(chevron: Element | null | undefined, down: boolean): Animation | null {
  if (!chevron || typeof chevron.animate !== 'function') return null;
  const still = reducedMotion();
  const y = (dip: number): string => `translateY(${dip}px)`;
  return down
    ? chevron.animate([{ transform: y(0) }, { transform: y(CHEVRON_PRESS.offset) }], {
        duration: still ? 0 : CHEVRON_PRESS.duration,
        easing: CHEVRON_PRESS.easing,
        fill: 'forwards',
      })
    : chevron.animate(
        [
          { transform: y(CHEVRON_PRESS.offset), easing: CHEVRON_RELEASE.easeUp },
          { transform: y(CHEVRON_RELEASE.overshoot), offset: CHEVRON_RELEASE.at, easing: CHEVRON_RELEASE.easeSettle },
          { transform: y(0) },
        ],
        { duration: still ? 0 : CHEVRON_RELEASE.duration },
      );
}
