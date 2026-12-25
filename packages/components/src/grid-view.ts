import { isFree } from './base/define.js';
import { WinGridViewGroup } from './grid-view/win-grid-view-group.js';
import { WinGridViewItem } from './grid-view/win-grid-view-item.js';
import { WinGridView } from './grid-view/win-grid-view.js';

export { WinGridView } from './grid-view/win-grid-view.js';
export { WinGridViewGroup } from './grid-view/win-grid-view-group.js';
export { WinGridViewItem } from './grid-view/win-grid-view-item.js';
export type {
  GridViewItemClickDetail,
  GridViewSelectionChangedDetail,
  GridViewSelectionMode,
} from './grid-view/win-grid-view.js';

// The items first, so that the groups and the grid find them upgraded.
if (isFree('win-grid-view-item', WinGridViewItem)) customElements.define('win-grid-view-item', WinGridViewItem);
if (isFree('win-grid-view-group', WinGridViewGroup)) customElements.define('win-grid-view-group', WinGridViewGroup);
if (isFree('win-grid-view', WinGridView)) customElements.define('win-grid-view', WinGridView);
