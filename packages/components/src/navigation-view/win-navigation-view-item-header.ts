import { html } from 'lit';
import { WinElement } from '../base/win-element.js';
import { navigationViewItemHeaderStyles } from './navigation-view-item.styles.js';
import type { NavigationEntry, NavigationEntryLayout } from './navigation-view-types.js';
import { INDENT } from './win-navigation-view-item.js';

/**
 * A heading over a group of items in a `<win-navigation-view>` (WinUI
 * NavigationViewItemHeader). It collapses with a closed compact pane.
 *
 * @summary Names a group of items in a navigation view's pane.
 *
 * @slot - The heading's text.
 */
export class WinNavigationViewItemHeader extends WinElement implements NavigationEntry {
  static override styles = [WinElement.styles, navigationViewItemHeaderStyles];

  /** @internal */
  applyLayout(layout: NavigationEntryLayout): void {
    this.setState('top', layout.position === 'top');
    this.setState('overflow', layout.position === 'overflow');
    this.setState('compact', layout.closedCompact);
    const indent = `${layout.depth * INDENT}px`;
    if (this.style.getPropertyValue('--_indent') !== indent) this.style.setProperty('--_indent', indent);
  }

  override render() {
    return html`<span class="text"><slot></slot></span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-navigation-view-item-header': WinNavigationViewItemHeader;
  }
}
