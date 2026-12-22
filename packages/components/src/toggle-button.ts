import { isFree } from './base/define.js';
import { WinToggleButton } from './toggle-button/win-toggle-button.js';

export { WinToggleButton } from './toggle-button/win-toggle-button.js';

if (isFree('win-toggle-button', WinToggleButton)) customElements.define('win-toggle-button', WinToggleButton);
