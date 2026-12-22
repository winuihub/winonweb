import { isFree } from './base/define.js';
import { WinTextBox } from './text-box/win-text-box.js';

export { WinTextBox } from './text-box/win-text-box.js';
export type { TextBoxType } from './text-box/win-text-box.js';

if (isFree('win-text-box', WinTextBox)) customElements.define('win-text-box', WinTextBox);
