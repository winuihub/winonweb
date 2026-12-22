import { isFree } from './base/define.js';
import { WinToggleSplitButton } from './toggle-split-button/win-toggle-split-button.js';
import './menu-flyout.js';

export { WinToggleSplitButton } from './toggle-split-button/win-toggle-split-button.js';

if (isFree('win-toggle-split-button', WinToggleSplitButton)) customElements.define('win-toggle-split-button', WinToggleSplitButton);
