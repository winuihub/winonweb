import './button.js';
import './tooltip.js';
import { isFree } from './base/define.js';
import { WinTeachingTip } from './teaching-tip/win-teaching-tip.js';

export { WinTeachingTip } from './teaching-tip/win-teaching-tip.js';
export type {
  TeachingTipCloseReason,
  TeachingTipHeroPlacement,
  TeachingTipPlacement,
  TeachingTipTail,
} from './teaching-tip/win-teaching-tip.js';

if (isFree('win-teaching-tip', WinTeachingTip)) customElements.define('win-teaching-tip', WinTeachingTip);
