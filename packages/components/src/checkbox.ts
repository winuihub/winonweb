import { isFree } from './base/define.js';
import { WinCheckbox } from './checkbox/win-checkbox.js';

export { WinCheckbox } from './checkbox/win-checkbox.js';

if (isFree('win-checkbox', WinCheckbox)) customElements.define('win-checkbox', WinCheckbox);
