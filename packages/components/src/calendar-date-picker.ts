import './calendar-view.js';
import './flyout.js';
import { isFree } from './base/define.js';
import { WinCalendarDatePicker } from './calendar-date-picker/win-calendar-date-picker.js';

export { WinCalendarDatePicker } from './calendar-date-picker/win-calendar-date-picker.js';
export type { CalendarDatePickerDateStyle } from './calendar-date-picker/win-calendar-date-picker.js';

if (isFree('win-calendar-date-picker', WinCalendarDatePicker)) customElements.define('win-calendar-date-picker', WinCalendarDatePicker);
