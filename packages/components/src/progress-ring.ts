import { isFree } from './base/define.js';
import { WinProgressRing } from './progress-ring/win-progress-ring.js';

export { WinProgressRing, progressRingTrim } from './progress-ring/win-progress-ring.js';

if (isFree('win-progress-ring', WinProgressRing)) customElements.define('win-progress-ring', WinProgressRing);
