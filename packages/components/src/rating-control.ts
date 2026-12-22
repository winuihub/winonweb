import { isFree } from './base/define.js';
import { WinRatingControl } from './rating-control/win-rating-control.js';

export { WinRatingControl } from './rating-control/win-rating-control.js';

if (isFree('win-rating-control', WinRatingControl)) customElements.define('win-rating-control', WinRatingControl);
