import { isFree } from './base/define.js';
import { WinSelectorBarItem } from './selector-bar/win-selector-bar-item.js';
import { WinSelectorBar } from './selector-bar/win-selector-bar.js';

export { WinSelectorBar } from './selector-bar/win-selector-bar.js';
export { WinSelectorBarItem } from './selector-bar/win-selector-bar-item.js';
export type { SelectorBarSelectionChangedDetail } from './selector-bar/win-selector-bar.js';

// The items first, so that a bar finds them upgraded.
if (isFree('win-selector-bar-item', WinSelectorBarItem)) customElements.define('win-selector-bar-item', WinSelectorBarItem);
if (isFree('win-selector-bar', WinSelectorBar)) customElements.define('win-selector-bar', WinSelectorBar);
