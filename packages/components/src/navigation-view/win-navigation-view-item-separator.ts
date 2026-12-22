import { nothing } from 'lit';
import { WinElement } from '../base/win-element.js';
import { navigationViewItemSeparatorStyles } from './navigation-view-item.styles.js';
import type { NavigationEntry, NavigationEntryLayout } from './navigation-view-types.js';
import { INDENT } from './win-navigation-view-item.js';

/**
 * A line between items in a `<win-navigation-view>` (WinUI NavigationViewItemSeparator):
 * horizontal in a list, vertical in the top pane.
 *
 * @summary Separates groups of items in a navigation view's pane.
 */
export class WinNavigationViewItemSeparator extends WinElement implements NavigationEntry {
  static override styles = [WinElement.styles, navigationViewItemSeparatorStyles];

  constructor() {
    super();
    this.internals.role = 'separator';
  }

  /** @internal */
  applyLayout(layout: NavigationEntryLayout): void {
    const top = layout.position === 'top';
    this.setState('top', top);
    this.internals.ariaOrientation = top ? 'vertical' : 'horizontal';
    const indent = `${layout.depth * INDENT}px`;
    if (this.style.getPropertyValue('--_indent') !== indent) this.style.setProperty('--_indent', indent);
  }

  override render() {
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-navigation-view-item-separator': WinNavigationViewItemSeparator;
  }
}
