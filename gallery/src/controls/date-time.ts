import { attrs } from '../code.js';
import type { Category, Control } from '../types.js';

const calendarDatePicker: Control = {
  id: 'calendar-date-picker',
  name: 'CalendarDatePicker',
  isNew: true,
  glyph: 0xe787,
  summary: 'A box that shows a date and opens a calendar to pick one.',
  about:
    'Use a calendar date picker for a single date where the day of the week or the days around it matter, such as a deadline or a trip. Choosing a day closes the calendar; choosing the same day again clears it.',
  tags: ['win-calendar-date-picker'],
  keywords: 'date day month calendar picker due deadline',
  examples: [
    {
      title: 'A calendar date picker with a header',
      options: [
        { name: 'header', label: 'Header', type: 'text', value: 'Due date' },
        { name: 'placeholder', label: 'Placeholder', type: 'text', value: 'Pick a date' },
        { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-calendar-date-picker${attrs({ header: v.header, placeholder: v.placeholder, disabled: v.disabled })}></win-calendar-date-picker>
        <output>No date yet.</output>
      `,
      js: `
        const picker = document.querySelector('win-calendar-date-picker');
        picker.addEventListener('change', () => {
          document.querySelector('output').textContent = \`Value: \${picker.value || 'none'}\`;
        });
      `,
    },
    {
      title: 'How the date shows',
      options: [
        {
          name: 'style',
          label: 'Date style',
          type: 'choice',
          value: 'long',
          choices: ['short', 'medium', 'long', 'full'],
        },
      ],
      html: (v) => `
        <win-calendar-date-picker header="Departure" value="2026-03-14"${attrs({
          'date-style': v.style !== 'short' && v.style,
        })}></win-calendar-date-picker>
      `,
    },
    {
      title: 'Between two dates, and no weekends',
      html: () => `
        <win-calendar-date-picker header="Appointment" value="2026-03-12"
          min="2026-03-02" max="2026-04-24"></win-calendar-date-picker>
      `,
      js: `
        const picker = document.querySelector('win-calendar-date-picker');
        picker.blackout = (day) => day.getDay() === 0 || day.getDay() === 6;
      `,
    },
  ],
};

const calendarView: Control = {
  id: 'calendar-view',
  name: 'CalendarView',
  isNew: true,
  glyph: 0xe787,
  summary: 'A calendar to pick one or more dates from, with a year and a decade view.',
  about:
    'Use a calendar view where the calendar should always be in view, or where people pick several dates. Click the month above the days to go up to the year, and again for the decade. For one date in a form, a calendar date picker takes less room.',
  tags: ['win-calendar-view'],
  keywords: 'calendar date dates day month year decade range blackout',
  examples: [
    {
      title: 'A calendar',
      options: [
        {
          name: 'selection',
          label: 'Selection',
          type: 'choice',
          value: 'single',
          choices: ['single', 'multiple', 'none'],
        },
        { name: 'today', label: 'Highlight today', type: 'boolean', value: true },
        { name: 'scope', label: 'Dim other months', type: 'boolean', value: true },
        { name: 'labels', label: 'Month labels', type: 'boolean', value: false },
        { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-calendar-view label="Dates"${attrs({
          'selection-mode': v.selection !== 'single' && v.selection,
          'no-today-highlight': !v.today,
          'no-out-of-scope': !v.scope,
          'group-labels': v.labels,
          disabled: v.disabled,
        })}></win-calendar-view>
        <output>No date yet.</output>
      `,
      js: `
        const calendar = document.querySelector('win-calendar-view');
        calendar.addEventListener('change', () => {
          document.querySelector('output').textContent = calendar.selectedDates.join(', ') || 'No date yet.';
        });
      `,
    },
    {
      title: 'Days that cannot be picked: its blackout function strikes them through',
      html: () => `
        <win-calendar-view label="Appointment" value="2026-03-12" min="2026-03-02" max="2026-04-24"></win-calendar-view>
      `,
      js: `
        const calendar = document.querySelector('win-calendar-view');
        calendar.blackout = (day) => day.getDay() === 0 || day.getDay() === 6;
      `,
    },
    {
      title: 'Another first day and language',
      options: [
        {
          name: 'first',
          label: 'First day of the week',
          type: 'choice',
          value: 'monday',
          choices: [
            ['monday', 'Monday'],
            ['saturday', 'Saturday'],
            ['sunday', 'Sunday'],
          ],
        },
        {
          name: 'lang',
          label: 'Language',
          type: 'choice',
          value: 'de',
          choices: [
            ['de', 'German'],
            ['ja', 'Japanese'],
            ['ar-EG', 'Arabic'],
            ['en-US', 'English (United States)'],
          ],
        },
      ],
      html: (v) => `
        <div lang="${v.lang}"${v.lang.startsWith('ar') ? ' dir="rtl"' : ''}>
          <win-calendar-view aria-label="Date" value="2026-03-14" first-day-of-week="${v.first}"></win-calendar-view>
        </div>
      `,
    },
  ],
};

const datePicker: Control = {
  id: 'date-picker',
  name: 'DatePicker',
  isNew: true,
  glyph: 0xe787,
  summary: 'Picks a date from columns of days, months and years.',
  about:
    'Use a date picker for a date that people know, such as a birthday, where seeing a calendar does not help. The columns follow the order in which the page’s language writes a date, and nothing changes until Accept.',
  tags: ['win-date-picker'],
  keywords: 'date day month year birthday calendar picker',
  examples: [
    {
      title: 'A date picker with a header',
      options: [
        { name: 'header', label: 'Header', type: 'text', value: 'Pick a date' },
        { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-date-picker${attrs({ header: v.header, disabled: v.disabled })}></win-date-picker>
        <output>No date yet.</output>
      `,
      js: `
        const picker = document.querySelector('win-date-picker');
        picker.addEventListener('change', () => {
          document.querySelector('output').textContent = \`Value: \${picker.value}\`;
        });
      `,
    },
    {
      title: 'With a date, and a range of years',
      options: [
        { name: 'min', label: 'First year', type: 'number', value: 1950, step: 10 },
        { name: 'max', label: 'Last year', type: 'number', value: 2010, step: 10 },
      ],
      html: (v) => `
        <win-date-picker header="Date of birth" value="1990-05-21"${attrs({ 'min-year': v.min, 'max-year': v.max })}></win-date-picker>
      `,
    },
    {
      title: 'Only some of the fields',
      options: [
        {
          name: 'fields',
          label: 'Fields',
          type: 'choice',
          value: 'no-day',
          choices: [
            ['no-day', 'Month and year'],
            ['no-year', 'Day and month'],
            ['', 'All three'],
          ],
        },
        {
          name: 'month',
          label: 'Month format',
          type: 'choice',
          value: 'full',
          choices: ['full', 'abbreviated', 'integer'],
        },
      ],
      html: (v) => `
        <win-date-picker header="Expiry date" value="2027-08-01"${attrs({
          [v.fields]: !!v.fields,
          'month-format': v.month !== 'full' && v.month,
        })}></win-date-picker>
      `,
    },
    {
      title: 'In another language',
      options: [
        {
          name: 'lang',
          label: 'Language',
          type: 'choice',
          value: 'de',
          choices: [
            ['de', 'German'],
            ['ja', 'Japanese'],
            ['ar-EG', 'Arabic'],
            ['en-US', 'English (United States)'],
          ],
        },
      ],
      html: (v) => `
        <div lang="${v.lang}"${v.lang.startsWith('ar') ? ' dir="rtl"' : ''}>
          <win-date-picker value="2026-03-14" aria-label="Date"></win-date-picker>
        </div>
      `,
    },
  ],
};

const timePicker: Control = {
  id: 'time-picker',
  name: 'TimePicker',
  isNew: true,
  glyph: 0xe823,
  summary: 'Picks a time of day from columns of hours and minutes.',
  about:
    'Use a time picker for a single time of day, such as an alarm or a meeting. It shows a 12-hour or a 24-hour clock, as the page’s language does, and nothing changes until Accept.',
  tags: ['win-time-picker'],
  keywords: 'time hour minute clock alarm picker',
  examples: [
    {
      title: 'A time picker with a header',
      options: [
        { name: 'header', label: 'Header', type: 'text', value: 'Pick a time' },
        { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-time-picker${attrs({ header: v.header, disabled: v.disabled })}></win-time-picker>
        <output>No time yet.</output>
      `,
      js: `
        const picker = document.querySelector('win-time-picker');
        picker.addEventListener('change', () => {
          document.querySelector('output').textContent = \`Value: \${picker.value}\`;
        });
      `,
    },
    {
      title: 'A 24-hour clock, in steps of minutes',
      options: [
        {
          name: 'clock',
          label: 'Clock',
          type: 'choice',
          value: '24HourClock',
          choices: [
            ['24HourClock', '24 hours'],
            ['12HourClock', '12 hours'],
          ],
        },
        { name: 'increment', label: 'Minute increment', type: 'number', value: 15, min: 1, max: 59 },
      ],
      html: (v) => `
        <win-time-picker header="Meeting" value="13:45"${attrs({
          'clock-identifier': v.clock,
          'minute-increment': v.increment !== 1 && v.increment,
        })}></win-time-picker>
      `,
    },
  ],
};

export const dateTime: Category = {
  id: 'date-time',
  name: 'Date and time',
  glyph: 0xec92,
  controls: [calendarDatePicker, calendarView, datePicker, timePicker],
};
