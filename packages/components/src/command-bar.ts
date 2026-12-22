import { isFree } from './base/define.js';
import { WinAppBarButton } from './command-bar/win-app-bar-button.js';
import { WinAppBarSeparator } from './command-bar/win-app-bar-separator.js';
import { WinAppBarToggleButton } from './command-bar/win-app-bar-toggle-button.js';
import { WinCommandBar } from './command-bar/win-command-bar.js';

export { WinCommandBar } from './command-bar/win-command-bar.js';
export { WinAppBarButton } from './command-bar/win-app-bar-button.js';
export { WinAppBarToggleButton } from './command-bar/win-app-bar-toggle-button.js';
export { WinAppBarSeparator } from './command-bar/win-app-bar-separator.js';
export type {
  CommandBarClosedDisplayMode,
  CommandBarLabelPosition,
  CommandBarOverflowButtonVisibility,
} from './command-bar/win-command-bar.js';
export type { AppBarLabelPosition } from './command-bar/win-app-bar-button.js';

import './tooltip.js';

// The commands first, so that the bar finds them upgraded.
if (isFree('win-app-bar-button', WinAppBarButton)) customElements.define('win-app-bar-button', WinAppBarButton);
if (isFree('win-app-bar-toggle-button', WinAppBarToggleButton)) customElements.define('win-app-bar-toggle-button', WinAppBarToggleButton);
if (isFree('win-app-bar-separator', WinAppBarSeparator)) customElements.define('win-app-bar-separator', WinAppBarSeparator);
if (isFree('win-command-bar', WinCommandBar)) customElements.define('win-command-bar', WinCommandBar);
