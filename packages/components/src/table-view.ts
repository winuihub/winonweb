import { isFree } from './base/define.js';
import { WinTableViewColumn } from './table-view/win-table-view-column.js';
import { WinTableView } from './table-view/win-table-view.js';

export { WinTableView } from './table-view/win-table-view.js';
export { WinTableViewColumn } from './table-view/win-table-view-column.js';
export type {
  TableViewColumnResizedDetail,
  TableViewDensity,
  TableViewGridLinesVisibility,
  TableViewHeadersVisibility,
  TableViewSelectionChangedDetail,
  TableViewSelectionMode,
  TableViewSortDetail,
  TableViewStrings,
} from './table-view/win-table-view.js';
export type { TableViewCellContent, TableViewSortCycle, TableViewSortDirection } from './table-view/win-table-view-column.js';

// The columns first, so that the table finds them upgraded.
if (isFree('win-table-view-column', WinTableViewColumn)) customElements.define('win-table-view-column', WinTableViewColumn);
if (isFree('win-table-view', WinTableView)) customElements.define('win-table-view', WinTableView);
