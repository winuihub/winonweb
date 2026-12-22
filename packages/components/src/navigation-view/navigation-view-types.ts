import type { WinNavigationViewItem } from './win-navigation-view-item.js';

/** How the pane shows (WinUI NavigationViewPaneDisplayMode). */
export type NavigationViewPaneDisplayMode = 'auto' | 'left' | 'top' | 'left-compact' | 'left-minimal';

/** The layout in effect (WinUI NavigationViewDisplayMode). `top` is `minimal`, as in WinUI. */
export type NavigationViewDisplayMode = 'minimal' | 'compact' | 'expanded';

/** Whether the back button shows (WinUI NavigationViewBackButtonVisible). */
export type NavigationViewBackButton = 'auto' | 'visible' | 'collapsed';

/**
 * Which presenter draws an entry: in the left pane (and the flyouts that open from it), in
 * the top pane's bar, or in a menu that drops from the top pane.
 */
export type NavigationEntryPosition = 'left' | 'top' | 'overflow';

/** @internal What the view tells each entry about where it is. */
export interface NavigationEntryLayout {
  position: NavigationEntryPosition;
  /** Levels below the top of its list; a flyout starts again at 0. */
  depth: number;
  /** A top-level entry of a closed compact pane: icon only, headers collapsed. */
  closedCompact: boolean;
  /** Its children open in a flyout rather than in place. */
  childrenInFlyout: boolean;
}

export const DEFAULT_LAYOUT: NavigationEntryLayout = {
  position: 'left',
  depth: 0,
  closedCompact: false,
  childrenInFlyout: false,
};

export const sameLayout = (a: NavigationEntryLayout, b: NavigationEntryLayout): boolean =>
  a.position === b.position &&
  a.depth === b.depth &&
  a.closedCompact === b.closedCompact &&
  a.childrenInFlyout === b.childrenInFlyout;

/** @internal What an item asks of the view it belongs to. */
export interface NavigationItemOwner {
  /** The item was pressed (or Enter, or Space). */
  invokeItem(item: WinNavigationViewItem): void;
  /** `selected` changed. */
  itemSelectedChanged(item: WinNavigationViewItem): void;
  /** `expanded` changed; the item has not rendered it yet. */
  itemExpanding(item: WinNavigationViewItem): void;
  /** The item has rendered its new `expanded`. */
  itemExpanded(item: WinNavigationViewItem): void;
  /** The item's label, icon or children changed. */
  itemContentChanged(item: WinNavigationViewItem): void;
  /** A key on the item that it does not handle itself. */
  itemKeyDown(item: WinNavigationViewItem, e: KeyboardEvent): void;
  itemFocused(item: WinNavigationViewItem): void;
}

/** @internal An element that lives in the pane's lists: an item, a header or a separator. */
export interface NavigationEntry extends HTMLElement {
  applyLayout(layout: NavigationEntryLayout, owner: NavigationItemOwner | null): void;
  readonly updateComplete: Promise<boolean>;
}

export const isNavigationEntry = (el: unknown): el is NavigationEntry =>
  el instanceof HTMLElement && typeof (el as Partial<NavigationEntry>).applyLayout === 'function';

/** The navigation entries among an element's children with the given `slot`. */
export const entriesIn = (parent: Element, slot: string): NavigationEntry[] =>
  [...parent.children].filter((el): el is NavigationEntry => el.slot === slot && isNavigationEntry(el));

export const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** SelectionIndicator, icons and panes move along the page's direction. */
export const isRtl = (el: Element): boolean => getComputedStyle(el).direction === 'rtl';
