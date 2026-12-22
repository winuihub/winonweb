import { isFree } from './base/define.js';
import { WinFlyout } from './flyout/win-flyout.js';

export { WinFlyout } from './flyout/win-flyout.js';
export type { FlyoutPlacement, FlyoutShowOptions } from './flyout/win-flyout.js';

if (isFree('win-flyout', WinFlyout)) customElements.define('win-flyout', WinFlyout);
