import { isFree } from './base/define.js';
import { WinSplitButton } from './split-button/win-split-button.js';
import './menu-flyout.js';

export { WinSplitButton } from './split-button/win-split-button.js';

if (isFree('win-split-button', WinSplitButton)) customElements.define('win-split-button', WinSplitButton);
