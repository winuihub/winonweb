# Date and time

For WinOnWeb 0.1.0-beta.5. Written by a script: do not edit.

## CalendarDatePicker

Use a calendar date picker for a single date where the day of the week or the days around it matter, such as a deadline or a trip. Choosing a day closes the calendar; choosing the same day again clears it.

### `<win-calendar-date-picker>`

- `header`: Text above the box.
- `description`: Text below the box.
- `placeholder`: Shown while there is no date. Defaults to "select a date".
- `open`: Whether the calendar is open.
- `min`: The first date the calendar has, `YYYY-MM-DD`. Defaults to a hundred years ago.
- `max`: The last date the calendar has, `YYYY-MM-DD`. Defaults to a hundred years ahead.
- `date-style`: How the date shows: `short` (3/14/26, the default), `medium`, `long` or `full`. Default 'short'.
- `display-mode`: The calendar's view when it opens: `month`, `year` or `decade`. Default 'month'.
- `first-day-of-week`: The calendar's first column, `sunday` to `saturday`. Defaults to the user's. One of `sunday`, `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday`.
- `no-today-highlight`: Whether today stands out in the calendar. `no-today-highlight` turns it off.
- `no-out-of-scope`: Whether days of other months are dimmed. `no-out-of-scope` turns it off.
- `group-labels`: Labels the first day of each month in the calendar.
- property `blackout`: Days that cannot be picked, struck through. Called with each day, at local midnight.
- `value`: The date as `YYYY-MM-DD`, '' for none. The attribute is the one to start with.
- property `date`: The date as a `Date` at local midnight, or null.
- method `setDisplayDate(date)`: Show the month of this date in the calendar, without picking it.
- event `input`: The user picked or cleared a date.
- event `change`: The user picked or cleared a date.
- event `open`: The calendar opened.
- event `close`: The calendar closed.
- slot `header`: Rich header content; overrides the `header` attribute.

```html
<win-calendar-date-picker header="Due date" placeholder="Pick a date"></win-calendar-date-picker>
<output>No date yet.</output>
```

```js
const picker = document.querySelector('win-calendar-date-picker');
picker.addEventListener('change', () => {
  document.querySelector('output').textContent = `Value: ${picker.value || 'none'}`;
});
```

## CalendarView

Use a calendar view where the calendar should always be in view, or where people pick several dates. Click the month above the days to go up to the year, and again for the decade. For one date in a form, a calendar date picker takes less room.

### `<win-calendar-view>`

- `display-mode`: `month` (days), `year` (months) or `decade` (years). Default 'month'.
- `selection-mode`: `single` (the default), `multiple` or `none`. Default 'single'.
- `min`: The first date it shows, `YYYY-MM-DD`. Defaults to a hundred years ago.
- `max`: The last date it shows, `YYYY-MM-DD`. Defaults to a hundred years ahead.
- `first-day-of-week`: The first column, `sunday` to `saturday`. Defaults to the user's. One of `sunday`, `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday`.
- `no-today-highlight`: Whether today stands out. The attribute `no-today-highlight` turns it off.
- `no-out-of-scope`: Whether days of other months are dimmed. The attribute `no-out-of-scope` turns it off.
- `group-labels`: Labels the first day of each month and the first month of each year.
- property `blackout`: Days that cannot be selected, struck through. Called with each day shown, at local midnight.
- `value`: The selected date as `YYYY-MM-DD`, '' for none; with `selection-mode="multiple"`, the first. The attribute is the one to start with (several, separated by commas or spaces).
- property `selectedDates`: The selected dates as `YYYY-MM-DD`, in the order they were selected.
- method `setDisplayDate(date)`: Show the month (or year, or decade) of this date.
- event `displaychanged`: The view or the month it shows changed.
- event `input`: The user selected or deselected a date.
- event `change`: The user selected or deselected a date.

```html
<win-calendar-view label="Dates"></win-calendar-view>
<output>No date yet.</output>
```

```js
const calendar = document.querySelector('win-calendar-view');
calendar.addEventListener('change', () => {
  document.querySelector('output').textContent = calendar.selectedDates.join(', ') || 'No date yet.';
});
```

## DatePicker

Use a date picker for a date that people know, such as a birthday, where seeing a calendar does not help. The columns follow the order in which the page’s language writes a date, and nothing changes until Accept.

### `<win-date-picker>`

- `min-year`: The first year in the flyout. Defaults to a hundred years ago.
- `max-year`: The last year in the flyout. Defaults to a hundred years ahead.
- `no-day`: Whether the day shows. The attribute `no-day` hides it.
- `no-month`: Whether the month shows. The attribute `no-month` hides it.
- `no-year`: Whether the year shows. The attribute `no-year` hides it.
- `day-format`: `integer` (14), or `weekday` (14 Sat). Default 'integer'.
- `month-format`: `full` (March), `abbreviated` (Mar) or `integer` (3). Default 'full'.
- `year-format`: `full` (2026) or `abbreviated` (26). Default 'full'.
- `value`: The date as `YYYY-MM-DD`, '' for none. The attribute is the one to start with.
- property `selectedDate`: The date as a `Date` at local midnight, or null.
- `open`: Whether the flyout is showing. Setting it opens or closes the flyout without accepting.
- `header`: Text above the button; it labels the picker.
- event `input`: The user accepted a different date.
- event `change`: The user accepted a different date.
- event `open`: The flyout opened.
- event `close`: The flyout closed.
- slot `header`: Rich header content; overrides the `header` attribute.

```html
<win-date-picker header="Pick a date"></win-date-picker>
<output>No date yet.</output>
```

```js
const picker = document.querySelector('win-date-picker');
picker.addEventListener('change', () => {
  document.querySelector('output').textContent = `Value: ${picker.value}`;
});
```

## TimePicker

Use a time picker for a single time of day, such as an alarm or a meeting. It shows a 12-hour or a 24-hour clock, as the page’s language does, and nothing changes until Accept.

### `<win-time-picker>`

- `clock-identifier`: `12HourClock` or `24HourClock`. Without it, the page's language decides.
- `minute-increment`: The minutes in the flyout go up by this much, 1 to 59. Default 1.
- `value`: The time as `HH:MM`, '' for none. The attribute is the one to start with.
- `open`: Whether the flyout is showing. Setting it opens or closes the flyout without accepting.
- `header`: Text above the button; it labels the picker.
- event `input`: The user accepted a different time.
- event `change`: The user accepted a different time.
- event `open`: The flyout opened.
- event `close`: The flyout closed.
- slot `header`: Rich header content; overrides the `header` attribute.

```html
<win-time-picker header="Pick a time"></win-time-picker>
<output>No time yet.</output>
```

```js
const picker = document.querySelector('win-time-picker');
picker.addEventListener('change', () => {
  document.querySelector('output').textContent = `Value: ${picker.value}`;
});
```
