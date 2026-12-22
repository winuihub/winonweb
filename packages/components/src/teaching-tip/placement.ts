/**
 * TeachingTip placement (TeachingTip.cpp: GetPlacementFallbackOrder,
 * DetermineEffectivePlacementTargeted, PositionTargetedPopup, PositionUntargetedPopup).
 *
 * All sizes are the tip's whole box, including the 8 DIP gutter around the visible body
 * that the tail is drawn in.
 */

/** Where the tip sits (WinUI TeachingTipPlacementMode). */
export type TeachingTipPlacement =
  | 'auto'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'left-top'
  | 'left-bottom'
  | 'right-top'
  | 'right-bottom'
  | 'center';

export type EffectivePlacement = Exclude<TeachingTipPlacement, 'auto'>;

export interface Size {
  width: number;
  height: number;
}

export interface TargetRect extends Size {
  left: number;
  top: number;
}

export interface HeroInfo {
  /** The hero content's height, and that of the text and buttons beside it. */
  height: number;
  contentHeight: number;
  placement: 'auto' | 'top' | 'bottom';
}

/** The gutter around the body (TeachingTipTailShortSideLength). */
export const GUTTER = 8;
/** The body's edge to the middle of a tail near its corner (MinimumTipEdgeToTailCenter): 8 + 10 + 10. */
export const EDGE_TO_TAIL_CENTER = 28;
/** The tail's long side. */
const TAIL_LONG_SIDE = 20;
/** An untargeted tip's distance from the window's edges (s_untargetedTipWindowEdgeMargin). */
const WINDOW_EDGE_MARGIN = 24;

const DEFAULT_ORDER: readonly EffectivePlacement[] = [
  'top',
  'bottom',
  'left',
  'right',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
  'left-top',
  'left-bottom',
  'right-top',
  'right-bottom',
  'center',
];

/** Every placement, the preferred one first. */
export function fallbackOrder(preferred: TeachingTipPlacement): EffectivePlacement[] {
  const order = [...DEFAULT_ORDER];
  if (preferred === 'auto') return order;
  const swap = (a: number, b: number): void => {
    [order[a], order[b]] = [order[b], order[a]];
  };
  const horizontal = preferred.startsWith('left') || preferred.startsWith('right');
  if (horizontal) {
    // Left and right before top and bottom.
    swap(0, 2);
    swap(1, 3);
    swap(4, 8);
    swap(5, 9);
    swap(6, 10);
    swap(7, 11);
  }
  if (preferred.startsWith('bottom') || preferred.startsWith('right')) {
    // The preferred side before the opposite one.
    swap(0, 1);
    swap(4, 6);
    swap(5, 7);
  }
  return [preferred, ...order.filter((p) => p !== preferred)];
}

/** The first placement in the fallback order that the tip fits in, or null. */
export function choosePlacement(
  tip: Size,
  target: TargetRect,
  view: Size,
  preferred: TeachingTipPlacement,
  hero: HeroInfo | null = null,
): EffectivePlacement | null {
  const out = new Set<EffectivePlacement>();
  const rule = (no: boolean, ...placements: EffectivePlacement[]): void => {
    if (no) for (const p of placements) out.add(p);
  };
  const tops = ['top', 'top-left', 'top-right'] as const;
  const bottoms = ['bottom', 'bottom-left', 'bottom-right'] as const;
  const lefts = ['left', 'left-top', 'left-bottom'] as const;
  const rights = ['right', 'right-top', 'right-bottom'] as const;

  // Keep the tail off the hero content.
  if (hero) {
    rule(hero.height > hero.contentHeight - TAIL_LONG_SIDE, 'left', 'right');
    rule(hero.placement === 'bottom', ...tops, 'right-top', 'left-top', 'center');
    rule(hero.placement === 'top', ...bottoms, 'right-bottom', 'left-bottom');
  }

  const { width: w, height: h } = tip;
  const halfW = target.width / 2;
  const halfH = target.height / 2;
  const space = {
    left: target.left,
    top: target.top,
    right: view.width - (target.left + target.width),
    bottom: view.height - (target.top + target.height),
  };

  // An edge of the target, or its middle, is outside the window.
  rule(space.left < 0, ...lefts);
  rule(space.right < 0, ...rights);
  rule(space.top < 0, ...tops);
  rule(space.bottom < 0, ...bottoms);
  rule(space.left < -halfW || space.right < -halfW, ...tops, ...bottoms, 'center');
  rule(space.top < -halfH || space.bottom < -halfH, ...lefts, ...rights, 'center');

  // Too tall.
  rule(h + GUTTER > space.top, ...tops);
  rule(h + GUTTER > space.top + halfH, 'center');
  rule(h - EDGE_TO_TAIL_CENTER > space.top + halfH, 'right-top', 'left-top');
  rule(h / 2 > space.top + halfH || h / 2 > space.bottom + halfH, 'left', 'right');
  rule(h - EDGE_TO_TAIL_CENTER > space.bottom + halfH, 'right-bottom', 'left-bottom');
  rule(h + GUTTER > space.bottom, ...bottoms);

  // Too wide.
  rule(w + GUTTER > space.left, ...lefts);
  rule(w - EDGE_TO_TAIL_CENTER > space.left + halfW, 'top-left', 'bottom-left');
  rule(w / 2 > space.left + halfW || w / 2 > space.right + halfW, 'top', 'bottom', 'center');
  rule(w - EDGE_TO_TAIL_CENTER > space.right + halfW, 'top-right', 'bottom-right');
  rule(w + GUTTER > space.right, ...rights);

  return fallbackOrder(preferred).find((p) => !out.has(p)) ?? null;
}

/** The tip's top left corner beside its target. */
export function targetedPosition(
  tip: Size,
  target: TargetRect,
  placement: EffectivePlacement,
  margin: number,
): { left: number; top: number } {
  const { width: w, height: h } = tip;
  const cx = target.left + target.width / 2;
  const cy = target.top + target.height / 2;
  const above = target.top - h - margin;
  const below = target.top + target.height + margin;
  const before = target.left - w - margin;
  const after = target.left + target.width + margin;
  switch (placement) {
    case 'top':
      return { left: cx - w / 2, top: above };
    case 'top-right':
      return { left: cx - EDGE_TO_TAIL_CENTER, top: above };
    case 'top-left':
      return { left: cx - w + EDGE_TO_TAIL_CENTER, top: above };
    case 'bottom':
      return { left: cx - w / 2, top: below };
    case 'bottom-right':
      return { left: cx - EDGE_TO_TAIL_CENTER, top: below };
    case 'bottom-left':
      return { left: cx - w + EDGE_TO_TAIL_CENTER, top: below };
    case 'left':
      return { left: before, top: cy - h / 2 };
    case 'left-top':
      return { left: before, top: cy - h + EDGE_TO_TAIL_CENTER };
    case 'left-bottom':
      return { left: before, top: cy - EDGE_TO_TAIL_CENTER };
    case 'right':
      return { left: after, top: cy - h / 2 };
    case 'right-top':
      return { left: after, top: cy - h + EDGE_TO_TAIL_CENTER };
    case 'right-bottom':
      return { left: after, top: cy - EDGE_TO_TAIL_CENTER };
    case 'center':
      return { left: cx - w / 2, top: cy - h - margin };
  }
}

/** The tip's top left corner without a target: at that edge or corner of the window. */
export function untargetedPosition(
  tip: Size,
  view: Size,
  preferred: TeachingTipPlacement,
  margin: number,
): { left: number; top: number } {
  const near = WINDOW_EDGE_MARGIN + margin;
  const farX = view.width - tip.width - near;
  const farY = view.height - tip.height - near;
  const middleX = (view.width - tip.width) / 2;
  const middleY = (view.height - tip.height) / 2;
  switch (preferred) {
    case 'auto':
    case 'bottom':
      return { left: middleX, top: farY };
    case 'top':
      return { left: middleX, top: near };
    case 'left':
      return { left: near, top: middleY };
    case 'right':
      return { left: farX, top: middleY };
    case 'top-left':
    case 'left-top':
      return { left: near, top: near };
    case 'top-right':
    case 'right-top':
      return { left: farX, top: near };
    case 'bottom-left':
    case 'left-bottom':
      return { left: near, top: farY };
    case 'bottom-right':
    case 'right-bottom':
      return { left: farX, top: farY };
    case 'center':
      return { left: middleX, top: middleY };
  }
}

/** The placement mirrored for a right-to-left page (GetFlowDirectionAdjustedPlacement). */
export function mirrored(placement: TeachingTipPlacement): TeachingTipPlacement {
  return placement.replace(/left|right/, (side) => (side === 'left' ? 'right' : 'left')) as TeachingTipPlacement;
}

/** Which edge of the body the tail is on, and where along it. */
export function tailOf(placement: EffectivePlacement): {
  edge: 'top' | 'bottom' | 'left' | 'right';
  align: 'center' | 'near' | 'far';
} {
  const [side, corner] = (placement === 'center' ? 'top' : placement).split('-') as [
    'top' | 'bottom' | 'left' | 'right',
    'top' | 'bottom' | 'left' | 'right' | undefined,
  ];
  const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
  // `top-right` extends to the right of the target, so its tail is near the left end.
  const align = !corner ? 'center' : corner === 'right' || corner === 'bottom' ? 'near' : 'far';
  return { edge: opposite[side], align };
}

/** The point the tip grows from and shrinks to (the center points of its scale animations). */
export function growthOrigin(placement: EffectivePlacement, tip: Size): { x: number; y: number } {
  const { width: w, height: h } = tip;
  // The gutter, the 10 between it and a tail near a corner, and 1.
  const corner = 19;
  const { edge, align } = tailOf(placement);
  const along = (length: number): number =>
    align === 'center' ? length / 2 : align === 'near' ? corner : length - corner;
  switch (edge) {
    case 'bottom':
      return { x: along(w), y: h - GUTTER };
    case 'top':
      return { x: along(w), y: GUTTER };
    case 'right':
      return { x: w - GUTTER, y: along(h) };
    case 'left':
      return { x: GUTTER, y: along(h) };
  }
}
