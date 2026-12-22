import { isFree } from './base/define.js';
import { WinTimePicker } from './time-picker/win-time-picker.js';

export { WinTimePicker } from './time-picker/win-time-picker.js';
export type { TimePickerClock } from './time-picker/win-time-picker.js';

if (isFree('win-time-picker', WinTimePicker)) customElements.define('win-time-picker', WinTimePicker);
