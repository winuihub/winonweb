import { isFree } from './base/define.js';
import { WinButton } from './button/win-button.js';

export { WinButton } from './button/win-button.js';
export type { ButtonAppearance, ButtonType } from './button/win-button.js';

if (isFree('win-button', WinButton)) customElements.define('win-button', WinButton);
