import './menu-flyout.js';
import { isFree } from './base/define.js';
import { WinBreadcrumbBarItem } from './breadcrumb-bar/win-breadcrumb-bar-item.js';
import { WinBreadcrumbBar } from './breadcrumb-bar/win-breadcrumb-bar.js';

export { WinBreadcrumbBar } from './breadcrumb-bar/win-breadcrumb-bar.js';
export { WinBreadcrumbBarItem } from './breadcrumb-bar/win-breadcrumb-bar-item.js';
export type { BreadcrumbBarItemClickDetail } from './breadcrumb-bar/win-breadcrumb-bar.js';

// The items first, so that the bar finds them upgraded.
if (isFree('win-breadcrumb-bar-item', WinBreadcrumbBarItem)) customElements.define('win-breadcrumb-bar-item', WinBreadcrumbBarItem);
if (isFree('win-breadcrumb-bar', WinBreadcrumbBar)) customElements.define('win-breadcrumb-bar', WinBreadcrumbBar);
