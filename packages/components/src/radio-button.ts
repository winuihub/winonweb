import { isFree } from './base/define.js';
import { WinRadioButton } from './radio-button/win-radio-button.js';
import { WinRadioGroup } from './radio-button/win-radio-group.js';

export { WinRadioButton } from './radio-button/win-radio-button.js';
export { WinRadioGroup } from './radio-button/win-radio-group.js';

if (isFree('win-radio-group', WinRadioGroup)) customElements.define('win-radio-group', WinRadioGroup);
if (isFree('win-radio-button', WinRadioButton)) customElements.define('win-radio-button', WinRadioButton);
