import { isFree } from './base/define.js';
import { WinInfoBadge } from './info-badge/win-info-badge.js';

export { WinInfoBadge } from './info-badge/win-info-badge.js';
export type { InfoBadgeSeverity } from './info-badge/win-info-badge.js';

if (isFree('win-info-badge', WinInfoBadge)) customElements.define('win-info-badge', WinInfoBadge);
