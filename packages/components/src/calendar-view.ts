import { isFree } from './base/define.js';
import { WinCalendarView } from './calendar-view/win-calendar-view.js';

export { WinCalendarView } from './calendar-view/win-calendar-view.js';
export type { CalendarDayOfWeek, CalendarViewDisplayMode, CalendarViewSelectionMode } from './calendar-view/win-calendar-view.js';

if (isFree('win-calendar-view', WinCalendarView)) customElements.define('win-calendar-view', WinCalendarView);
