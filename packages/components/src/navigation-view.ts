import './tooltip.js';
import { isFree } from './base/define.js';
import { WinNavigationView } from './navigation-view/win-navigation-view.js';
import { WinNavigationViewItem } from './navigation-view/win-navigation-view-item.js';
import { WinNavigationViewItemHeader } from './navigation-view/win-navigation-view-item-header.js';
import { WinNavigationViewItemSeparator } from './navigation-view/win-navigation-view-item-separator.js';

export { WinNavigationView } from './navigation-view/win-navigation-view.js';
export { WinNavigationViewItem } from './navigation-view/win-navigation-view-item.js';
export { WinNavigationViewItemHeader } from './navigation-view/win-navigation-view-item-header.js';
export { WinNavigationViewItemSeparator } from './navigation-view/win-navigation-view-item-separator.js';
export type {
  NavigationViewItemInvokedDetail,
  NavigationViewSelectionChangedDetail,
} from './navigation-view/win-navigation-view.js';
export type {
  NavigationViewBackButton,
  NavigationViewDisplayMode,
  NavigationViewPaneDisplayMode,
} from './navigation-view/navigation-view-types.js';

// The view asks its children what they are, and an item its own: leaves first. Each on a line
// of its own: the manifest's analyzer does not see elements that a loop defines.
if (isFree('win-navigation-view-item-header', WinNavigationViewItemHeader)) {
  customElements.define('win-navigation-view-item-header', WinNavigationViewItemHeader);
}
if (isFree('win-navigation-view-item-separator', WinNavigationViewItemSeparator)) {
  customElements.define('win-navigation-view-item-separator', WinNavigationViewItemSeparator);
}
if (isFree('win-navigation-view-item', WinNavigationViewItem)) {
  customElements.define('win-navigation-view-item', WinNavigationViewItem);
}
if (isFree('win-navigation-view', WinNavigationView)) customElements.define('win-navigation-view', WinNavigationView);
