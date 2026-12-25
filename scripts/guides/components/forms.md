# Forms

For WinOnWeb {{version}}.

## Fields

| Field | Value | Empty | Event |
| --- | --- | --- | --- |
| `win-text-box`, `win-password-box`, `win-auto-suggest-box` | `value`, a text | `''` | `input` |
| `win-number-box` | `value`, a number | `NaN` | `change`: the number is not ready at `input` |
| `win-combo-box`, `win-radio-group` | `value`, that of the item | `''` | `change` |
| `win-checkbox`, `win-toggle-switch` | `checked` | `false` | `change` |
| `win-calendar-date-picker`, `win-date-picker` | `value`, a text such as `2027-03-14` | `''` | `change` |
| `win-time-picker` | `value`, a text such as `07:30` | `''` | `change` |
| `win-slider` | `value`, a number | | `input` |

`Number.isNaN(value)` is the test for an empty number box: `!value` is also true for 0. For the day of a date text, use
``new Date(`${value}T00:00`)``: without the time it is midnight UTC, which is the day before in America.

They take part in a `<form>` like HTML's own: `name`, `required`, `new FormData(form)`, `form.reset()`, `form.checkValidity()`, and a
`<win-button type="submit">`. `new FormData` has only the fields with a `name`.

## Errors

- **Check when the button is pressed**, not on every key, and leave the button enabled: a disabled one does not say why.
- **The text goes in the `description` slot**, on the text boxes, the number box, the auto suggest box, the combo box and the
  calendar date picker. Screen readers then read it with the field. Add it only when there is an error: an empty one takes room.
- **Other fields have no such slot.** Put the text below, and point to it: `<win-checkbox aria-describedby="terms-error">`.
- There is no error look for the box itself, as in WinUI. The text in `--win-system-fill-color-critical` is what shows it.
- After a check that failed, put the focus on the first field with an error: `field.focus()`.
- Or let the browser show its own messages, in a `<form>` without `novalidate`. Use one of the two, not both.

## A form in a dialog

The dialog closes when a button is pressed, unless the handler calls `preventDefault()`. So it can stay open for errors and while it
saves:

```html
<win-content-dialog id="new-order" heading="New order" primary-button-text="Add" close-button-text="Cancel" default-button="primary">
  <form novalidate style="display: grid; gap: 16px">
    <win-text-box name="customer" header="Customer" required></win-text-box>
    <win-number-box name="quantity" header="Quantity" value="1" min="1" spin-buttons="inline" required></win-number-box>
    <win-calendar-date-picker name="due" header="Due" required></win-calendar-date-picker>
    <p id="failed" role="alert" hidden>The order was not saved. Try again.</p>
  </form>
</win-content-dialog>
```

```js
import '@winonweb/components/calendar-date-picker.js';
import '@winonweb/components/content-dialog.js';
import '@winonweb/components/number-box.js';
import '@winonweb/components/text-box.js';
import { save } from './orders.js';

const dialog = document.querySelector('#new-order');
const form = dialog.querySelector('form');
const failed = dialog.querySelector('#failed');
const messages = { customer: 'Enter a name.', quantity: 'Enter 1 or more.', due: 'Pick a date.' };

/** Shows an error below a field, or takes it away. */
function setError(field, text) {
  field.querySelector('[slot="description"]')?.remove();
  if (!text) return;
  const error = document.createElement('span');
  error.slot = 'description';
  error.style.color = 'var(--win-system-fill-color-critical)';
  error.textContent = text;
  field.append(error);
}

dialog.addEventListener('primarybuttonclick', async (e) => {
  e.preventDefault(); // It closes below, when saving worked.
  const wrong = Object.keys(messages).map((name) => form.querySelector(`[name="${name}"]`)).filter((field) => !field.checkValidity());
  for (const field of form.querySelectorAll('[name]')) setError(field, wrong.includes(field) ? messages[field.getAttribute('name')] : '');
  if (wrong.length) return wrong[0].focus();

  dialog.primaryButtonDisabled = true;
  failed.hidden = true;
  try {
    await save(Object.fromEntries(new FormData(form))); // All values are texts here.
    dialog.hide();
  } catch {
    failed.hidden = false;
  } finally {
    dialog.primaryButtonDisabled = false;
  }
});
dialog.addEventListener('closed', () => {
  form.reset();
  failed.hidden = true;
  for (const field of form.querySelectorAll('[name]')) setError(field, '');
});
```

Only one dialog can be open. To ask "Discard?" from inside one, close it first.

## A question

```js
if ((await dialog.show()) === 'primary') remove(order);
```

With `default-button="close"`, so that Enter does not delete.
