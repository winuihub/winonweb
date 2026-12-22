import { isFree } from './base/define.js';
import { WinInfoBar } from './info-bar/win-info-bar.js';

export { WinInfoBar } from './info-bar/win-info-bar.js';
export type { InfoBarSeverity, InfoBarCloseReason } from './info-bar/win-info-bar.js';

if (isFree('win-info-bar', WinInfoBar)) customElements.define('win-info-bar', WinInfoBar);
