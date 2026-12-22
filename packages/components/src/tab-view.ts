import './tooltip.js';
import { isFree } from './base/define.js';
import { WinTabViewItem } from './tab-view/win-tab-view-item.js';
import { WinTabView } from './tab-view/win-tab-view.js';

export { WinTabView } from './tab-view/win-tab-view.js';
export { WinTabViewItem } from './tab-view/win-tab-view-item.js';
export type {
  TabViewCloseButtonOverlayMode,
  TabViewSelectionChangedDetail,
  TabViewTabCloseRequestedDetail,
  TabViewTabReorderDetail,
  TabViewWidthMode,
} from './tab-view/win-tab-view.js';

// The items first, so that a view finds them upgraded.
if (isFree('win-tab-view-item', WinTabViewItem)) customElements.define('win-tab-view-item', WinTabViewItem);
if (isFree('win-tab-view', WinTabView)) customElements.define('win-tab-view', WinTabView);
