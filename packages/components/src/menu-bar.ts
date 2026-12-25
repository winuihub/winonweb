import { isFree } from './base/define.js';
import { WinMenuBar } from './menu-bar/win-menu-bar.js';
import { WinMenuBarItem } from './menu-bar/win-menu-bar-item.js';
import './menu-flyout.js';

export { WinMenuBar } from './menu-bar/win-menu-bar.js';
export { WinMenuBarItem } from './menu-bar/win-menu-bar-item.js';

// The items first, so that a bar finds them upgraded.
if (isFree('win-menu-bar-item', WinMenuBarItem)) customElements.define('win-menu-bar-item', WinMenuBarItem);
if (isFree('win-menu-bar', WinMenuBar)) customElements.define('win-menu-bar', WinMenuBar);
