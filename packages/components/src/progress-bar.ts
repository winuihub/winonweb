import { isFree } from './base/define.js';
import { WinProgressBar } from './progress-bar/win-progress-bar.js';

export { WinProgressBar } from './progress-bar/win-progress-bar.js';

if (isFree('win-progress-bar', WinProgressBar)) customElements.define('win-progress-bar', WinProgressBar);
