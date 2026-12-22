import { isFree } from './base/define.js';
import { WinToggleSwitch } from './toggle-switch/win-toggle-switch.js';

export { WinToggleSwitch } from './toggle-switch/win-toggle-switch.js';

if (isFree('win-toggle-switch', WinToggleSwitch)) customElements.define('win-toggle-switch', WinToggleSwitch);
