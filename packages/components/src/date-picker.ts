import { isFree } from './base/define.js';
import { WinDatePicker } from './date-picker/win-date-picker.js';

export { WinDatePicker } from './date-picker/win-date-picker.js';
export type { DatePickerDayFormat, DatePickerMonthFormat, DatePickerYearFormat } from './date-picker/win-date-picker.js';

if (isFree('win-date-picker', WinDatePicker)) customElements.define('win-date-picker', WinDatePicker);
