import { isFree } from './base/define.js';
import { WinTooltip } from './tooltip/win-tooltip.js';

export { WinTooltip } from './tooltip/win-tooltip.js';
export type { TooltipPlacement } from './tooltip/win-tooltip.js';

if (isFree('win-tooltip', WinTooltip)) customElements.define('win-tooltip', WinTooltip);
