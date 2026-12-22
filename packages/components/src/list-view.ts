import { isFree } from './base/define.js';
import { WinListViewGroup } from './list-view/win-list-view-group.js';
import { WinListViewItem } from './list-view/win-list-view-item.js';
import { WinListView } from './list-view/win-list-view.js';

export { WinListView } from './list-view/win-list-view.js';
export { WinListViewGroup } from './list-view/win-list-view-group.js';
export { WinListViewItem } from './list-view/win-list-view-item.js';
export type {
  ListViewItemClickDetail,
  ListViewSelectionChangedDetail,
  ListViewSelectionMode,
} from './list-view/win-list-view.js';

// The items first, so that the groups and the list find them upgraded.
if (isFree('win-list-view-item', WinListViewItem)) customElements.define('win-list-view-item', WinListViewItem);
if (isFree('win-list-view-group', WinListViewGroup)) customElements.define('win-list-view-group', WinListViewGroup);
if (isFree('win-list-view', WinListView)) customElements.define('win-list-view', WinListView);
