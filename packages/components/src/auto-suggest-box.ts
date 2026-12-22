import { isFree } from './base/define.js';
import { WinAutoSuggestBoxItem } from './auto-suggest-box/win-auto-suggest-box-item.js';
import { WinAutoSuggestBox } from './auto-suggest-box/win-auto-suggest-box.js';

export { WinAutoSuggestBox } from './auto-suggest-box/win-auto-suggest-box.js';
export { WinAutoSuggestBoxItem } from './auto-suggest-box/win-auto-suggest-box-item.js';
export type {
  AutoSuggestBoxQuerySubmittedDetail,
  AutoSuggestBoxSuggestionChosenDetail,
  AutoSuggestBoxTextChangedDetail,
  AutoSuggestBoxTextChangeReason,
} from './auto-suggest-box/win-auto-suggest-box.js';

// The items first, so that a box finds them upgraded.
if (isFree('win-auto-suggest-box-item', WinAutoSuggestBoxItem)) customElements.define('win-auto-suggest-box-item', WinAutoSuggestBoxItem);
if (isFree('win-auto-suggest-box', WinAutoSuggestBox)) customElements.define('win-auto-suggest-box', WinAutoSuggestBox);
