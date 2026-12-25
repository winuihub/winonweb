import './tooltip.js';
import { isFree } from './base/define.js';
import { WinTitleBar } from './title-bar/win-title-bar.js';

export { WinTitleBar } from './title-bar/win-title-bar.js';

if (isFree('win-title-bar', WinTitleBar)) customElements.define('win-title-bar', WinTitleBar);
