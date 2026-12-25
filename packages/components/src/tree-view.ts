import './checkbox.js';
import { isFree } from './base/define.js';
import { WinTreeViewItem } from './tree-view/win-tree-view-item.js';
import { WinTreeView } from './tree-view/win-tree-view.js';

export { WinTreeView } from './tree-view/win-tree-view.js';
export { WinTreeViewItem } from './tree-view/win-tree-view-item.js';
export type { TreeViewItemDetail, TreeViewSelectionChangedDetail, TreeViewSelectionMode } from './tree-view/win-tree-view.js';

// The items first, so that the tree finds them upgraded.
if (isFree('win-tree-view-item', WinTreeViewItem)) customElements.define('win-tree-view-item', WinTreeViewItem);
if (isFree('win-tree-view', WinTreeView)) customElements.define('win-tree-view', WinTreeView);
