import { reducedMotion } from './navigation-view-types.js';

/**
 * NavigationView::AnimateSelectionChanged: the old item's indicator and the new one's play
 * the same 600ms move, so that it reads as a single bar that stretches to the new item in
 * the first third and then pulls itself in behind it. Between items at different
 * indentations there is no path to stretch along: one shrinks while the other grows.
 */
const DURATION = 600;
const STEP = 1 / 3;
/** c_frame1point1, c_frame1point2 and c_frame2point1, c_frame2point2. */
const EASE_OUT = 'cubic-bezier(0.9, 0.1, 1, 0.2)';
const EASE_IN = 'cubic-bezier(0.1, 0.9, 0.2, 1)';

export interface IndicatorPlace {
  element: HTMLElement;
  /** Where it was when the selection changed: a flyout may have closed since. */
  rect: DOMRect;
  horizontal: boolean;
}

const visible = (r: DOMRect): boolean => r.width > 0 && r.height > 0;

/** One per view: the move in progress. */
export class SelectionIndicator {
  #target: HTMLElement | null = null;
  #animations: Animation[] = [];

  /**
   * Move the indicator. `from` is the old one, if it was on screen. The animations do not
   * fill: `to` must already show its indicator, and `from` must have hidden its own.
   */
  move(from: IndicatorPlace | null, to: IndicatorPlace): void {
    if (this.#target === to.element && this.#animations.some((a) => a.playState === 'running')) return;
    this.finish();
    if (reducedMotion() || typeof to.element.animate !== 'function' || !visible(to.rect)) return;
    if (!from || from.element === to.element || !visible(from.rect)) return;

    const { horizontal } = to;
    const cross = (r: DOMRect): number => (horizontal ? r.top : r.left);
    const main = (r: DOMRect): number => (horizontal ? r.left : r.top);
    const size = (r: DOMRect): number => (horizontal ? r.width : r.height);
    const sameLine = from.horizontal === horizontal && Math.abs(cross(from.rect) - cross(to.rect)) < 0.5;
    const distance = main(to.rect) - main(from.rect);
    this.#target = to.element;
    this.#animations = sameLine
      ? [
          stretch(from.element, 0, distance, size(from.rect), 1, size(to.rect) / size(from.rect), horizontal, true),
          stretch(to.element, -distance, 0, size(to.rect), size(from.rect) / size(to.rect), 1, horizontal, false),
        ]
      : [
          grow(from.element, distance > 0 ? 'end' : 'start', from.horizontal, true),
          grow(to.element, distance > 0 ? 'start' : 'end', horizontal, false),
        ];
  }

  finish(): void {
    for (const a of this.#animations) a.finish();
    this.#animations = [];
    this.#target = null;
  }
}

/** PlayIndicatorAnimations, with the CenterPoint's jump folded into the offset. */
function stretch(
  el: HTMLElement,
  from: number,
  to: number,
  size: number,
  beginScale: number,
  endScale: number,
  horizontal: boolean,
  outgoing: boolean,
): Animation {
  const forward = from < to;
  const reach = Math.abs(to - from) / size;
  const peak = reach + (forward ? endScale : beginScale);
  // `edge` holds still during a segment; `far` says it is the bottom (or right) one.
  const at = (edge: number, far: boolean, scale: number): string => {
    const start = far ? edge - size * scale : edge;
    return horizontal ? `translateX(${start}px) scaleX(${scale})` : `translateY(${start}px) scaleY(${scale})`;
  };
  const first = forward ? { edge: from, far: false } : { edge: from + size * beginScale, far: true };
  const second = forward ? { edge: to + size * endScale, far: true } : { edge: to, far: false };
  return el.animate(
    [
      { offset: 0, transformOrigin: '0 0', opacity: 1, transform: at(first.edge, first.far, beginScale), easing: EASE_OUT },
      { offset: STEP, transformOrigin: '0 0', opacity: 1, transform: at(first.edge, first.far, peak) },
      { offset: STEP, transformOrigin: '0 0', opacity: 1, transform: at(second.edge, second.far, peak), easing: EASE_IN },
      { offset: 1, transformOrigin: '0 0', opacity: outgoing ? 0 : 1, transform: at(second.edge, second.far, endScale) },
    ],
    { duration: DURATION },
  );
}

/**
 * PlayIndicatorNonSameLevelAnimations, and ...TopPrimaryAnimation for horizontal ones. Their
 * key frames name no easing, and the compositor's default is not documented: this uses the
 * other move's second half.
 */
function grow(el: HTMLElement, edge: 'start' | 'end', horizontal: boolean, outgoing: boolean): Animation {
  const scale = horizontal ? 'scaleX' : 'scaleY';
  const transformOrigin = horizontal ? '50% 50%' : edge === 'start' ? '50% 0' : '50% 100%';
  const [a, b] = outgoing ? [1, 0] : [0, 1];
  return el.animate(
    [
      { opacity: 1, transformOrigin, transform: `${scale}(${a})` },
      { opacity: 1, transformOrigin, transform: `${scale}(${b})` },
    ],
    { duration: DURATION, easing: EASE_IN },
  );
}
