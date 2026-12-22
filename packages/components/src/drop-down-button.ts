import { isFree } from './base/define.js';
import { WinDropDownButton } from './drop-down-button/win-drop-down-button.js';
import './menu-flyout.js';

export { WinDropDownButton } from './drop-down-button/win-drop-down-button.js';

if (isFree('win-drop-down-button', WinDropDownButton)) customElements.define('win-drop-down-button', WinDropDownButton);
