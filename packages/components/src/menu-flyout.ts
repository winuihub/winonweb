import { isFree } from './base/define.js';
import { WinMenuFlyout } from './menu-flyout/win-menu-flyout.js';
import { WinMenuFlyoutItem } from './menu-flyout/win-menu-flyout-item.js';
import { WinMenuFlyoutSeparator } from './menu-flyout/win-menu-flyout-separator.js';
import { WinMenuFlyoutSubItem } from './menu-flyout/win-menu-flyout-sub-item.js';

export { WinMenuFlyout } from './menu-flyout/win-menu-flyout.js';
export type { MenuFlyoutPlacement, MenuFlyoutShowOptions } from './menu-flyout/win-menu-flyout.js';
export { WinMenuFlyoutItem } from './menu-flyout/win-menu-flyout-item.js';
export type { MenuFlyoutItemType } from './menu-flyout/win-menu-flyout-item.js';
export { WinMenuFlyoutSubItem } from './menu-flyout/win-menu-flyout-sub-item.js';
export { WinMenuFlyoutSeparator } from './menu-flyout/win-menu-flyout-separator.js';
export { WinMenuFlyoutItemBase } from './menu-flyout/menu-flyout-item-base.js';

// Items first: a menu that upgrades finds its children already upgraded.
if (isFree('win-menu-flyout-item', WinMenuFlyoutItem)) customElements.define('win-menu-flyout-item', WinMenuFlyoutItem);
if (isFree('win-menu-flyout-separator', WinMenuFlyoutSeparator)) customElements.define('win-menu-flyout-separator', WinMenuFlyoutSeparator);
if (isFree('win-menu-flyout-sub-item', WinMenuFlyoutSubItem)) customElements.define('win-menu-flyout-sub-item', WinMenuFlyoutSubItem);
if (isFree('win-menu-flyout', WinMenuFlyout)) customElements.define('win-menu-flyout', WinMenuFlyout);
