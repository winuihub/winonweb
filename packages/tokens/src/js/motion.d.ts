/**
 * How a page comes in, by WinUI's names:
 *
 * - `entrance`: from below (EntranceNavigationTransitionInfo), what a Frame does unless told otherwise.
 * - `drill-in`: from a list to one of its items (DrillInNavigationTransitionInfo).
 * - `from-left`, `from-right`: to the page beside it, as with tabs (SlideNavigationTransitionInfo).
 * - `from-bottom`: a page over the others (SlideNavigationTransitionInfo).
 * - `none`: at once (SuppressNavigationTransitionInfo).
 */
export type PageTransition = 'entrance' | 'drill-in' | 'from-left' | 'from-right' | 'from-bottom' | 'none';

export interface PageTransitionOptions {
  /** Defaults to `entrance`. */
  transition?: PageTransition;
  /** Going back plays it the other way: give the transition that the page came in with. */
  back?: boolean;
}

/**
 * Change the page in `element` the way WinUI navigates: the old content leaves, `update` puts the new
 * content in place, and that comes in. `update` may return a promise, and nothing shows until it is
 * settled. For people who ask their system for less motion, only `update` runs.
 *
 * A transition that starts during another one takes its place. Every `update` runs, in order.
 */
export declare function pageTransition(
  element: HTMLElement,
  update: () => unknown,
  options?: PageTransitionOptions,
): Promise<void>;
