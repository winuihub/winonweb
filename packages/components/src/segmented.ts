import { isFree } from './base/define.js';
import { WinSegmentedItem } from './segmented/win-segmented-item.js';
import { WinSegmented } from './segmented/win-segmented.js';

export { WinSegmented } from './segmented/win-segmented.js';
export { WinSegmentedItem } from './segmented/win-segmented-item.js';
export type { SegmentedSelectionChangedDetail } from './segmented/win-segmented.js';
export type { SegmentedAppearance } from './segmented/win-segmented-item.js';

// The items first, so that the control finds them upgraded.
if (isFree('win-segmented-item', WinSegmentedItem)) customElements.define('win-segmented-item', WinSegmentedItem);
if (isFree('win-segmented', WinSegmented)) customElements.define('win-segmented', WinSegmented);
