import { svg } from 'lit';

/**
 * AnimatedChevronUpDownSmallVisualSource (microsoft-ui-xaml AnimatedVisuals), the 12x12
 * chevron of Expander that turns over as it opens: an open path with a 1 DIP round
 * stroke, in DIP about the centre of the icon. The Lottie draws it at 4x in a 48x48
 * composition that AnimatedIcon scales to 12x12. Its "On" states show the path rotated
 * by 180 degrees (pointing up), its "Off" states as it is (pointing down).
 */
export const UP_DOWN_CHEVRON_PATH = 'M-3.543-1.793L0.02 1.707L3.489-1.715';

/** The chevron, pointing down, as SVG content for a `viewBox="-6 -6 12 12"` box. */
export const upDownChevronPath = svg`<path
  fill="none"
  stroke="currentColor"
  stroke-width="1"
  stroke-linecap="round"
  stroke-linejoin="round"
  d=${UP_DOWN_CHEVRON_PATH}
></path>`;

/** A frame of the 60 fps composition, in milliseconds. */
const FRAME = 1000 / 60;
const EASE_PRESS = 'cubic-bezier(0.167, 0.167, 0, 1)';
const EASE_SETTLE = 'cubic-bezier(0.35, 0, 0, 1)';

const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const canAnimate = (el: Element | null | undefined): el is Element =>
  !!el && typeof el.animate === 'function' && !reducedMotion();

const y = (dip: number): string => `0 ${dip}px`;

/**
 * The press: 0.5 DIP the way the chevron points, held until the release
 * (NormalOffToPressedOff, frames 90-99; NormalOnToPressedOn, frames 40-49).
 */
export function pressUpDownChevron(chevron: Element | null | undefined, up: boolean): Animation[] {
  if (!canAnimate(chevron)) return [];
  return [
    chevron.animate([{ translate: y(0) }, { translate: y(up ? 0.5 : -0.5) }], {
      duration: 9 * FRAME,
      easing: EASE_PRESS,
      fill: 'forwards',
    }),
  ];
}

/**
 * The turn to pointing `up` or down. It dips, swings 1.5 DIP past rest while it rotates,
 * and settles. After a press it starts from the pressed offset (PressedOffToNormalOn,
 * frames 240-259; PressedOnToNormalOff, 190-209); otherwise the dip comes first
 * (NormalOffToNormalOn, 50-79; NormalOnToNormalOff, 0-29).
 *
 * The element's own `rotate` must already be the new one: the animations do not fill.
 */
export function turnUpDownChevron(chevron: Element | null | undefined, up: boolean, pressed: boolean): Animation[] {
  if (!canAnimate(chevron)) return [];
  const lead = pressed ? 0 : 10;
  const frames = 19 + lead;
  const at = (frame: number): number => (lead + frame) / frames;
  const dip = up ? -0.5 : 0.5;
  const [from, to] = up ? ['0deg', '180deg'] : ['180deg', '0deg'];
  const easeSwing = up ? 'cubic-bezier(0.85, 0, 0.45, 1)' : 'cubic-bezier(0.85, 0, 0.75, 1)';

  const offsets: Keyframe[] = pressed ? [] : [{ offset: 0, translate: y(0), easing: EASE_PRESS }];
  offsets.push(
    { offset: at(0), translate: y(dip), easing: easeSwing },
    { offset: at(5), translate: y(-3 * dip), easing: EASE_SETTLE },
    { offset: 1, translate: y(0) },
  );
  const options = { duration: frames * FRAME };
  return [
    chevron.animate(offsets, options),
    chevron.animate(
      [
        { offset: 0, rotate: from },
        { offset: at(5), rotate: from, easing: EASE_PRESS },
        { offset: at(15), rotate: to },
        { offset: 1, rotate: to },
      ],
      options,
    ),
  ];
}
