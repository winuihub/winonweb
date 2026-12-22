import { isFree } from './base/define.js';
import { WinNumberBox } from './number-box/win-number-box.js';

export { WinNumberBox, defaultNumberFormatter } from './number-box/win-number-box.js';
export type { NumberBoxFormatter, NumberBoxSpinButtons, NumberBoxValidation } from './number-box/win-number-box.js';

if (isFree('win-number-box', WinNumberBox)) customElements.define('win-number-box', WinNumberBox);
