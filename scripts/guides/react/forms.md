# Forms, in React

For WinOnWeb {{version}}.

## Fields

| Field | Value | Empty | Handler |
| --- | --- | --- | --- |
| `TextBox`, `PasswordBox`, `AutoSuggestBox` | `value`, a text | `''` | `onInput` |
| `NumberBox` | `value`, a number | `NaN` | `onChange`: the number is not ready at `onInput` |
| `ComboBox`, `RadioButtons` | `value`, that of the item | `''` | `onChange` |
| `CheckBox`, `ToggleSwitch` | `checked` | `false` | `onChange` |
| `CalendarDatePicker`, `DatePicker` | `value`, a text such as `2027-03-14` | `''` | `onChange` |
| `TimePicker` | `value`, a text such as `07:30` | `''` | `onChange` |
| `Slider` | `value`, a number | | `onInput` |

`Number.isNaN(value)` is the test for an empty NumberBox: `!value` is also true for 0. For the day of a date text, use
``new Date(`${value}T00:00`)``: without the time it is midnight UTC, which is the day before in America.

## Errors

- **Check when the button is pressed**, not on every key, and leave the button enabled: a disabled one does not say why.
- **The text goes in the `description` slot**, on TextBox, PasswordBox, NumberBox, AutoSuggestBox, ComboBox and
  CalendarDatePicker. Screen readers then read it with the field. Render it only when there is an error: an empty one takes room.
- **Other fields have no such slot.** Put the text below, and point to it: `<CheckBox aria-describedby="terms-error">`.
- There is no error look for the box itself, as in WinUI. The text in `--win-system-fill-color-critical` is what shows it.
- After a check that failed, put the focus on the first field with an error: `ref.current.focus()`.

## A form in a dialog

`ContentDialog` closes when a button is pressed, unless the handler calls `e.preventDefault()`. So it can stay open for errors and
while it saves:

```tsx
import { useRef, useState } from 'react';
import { CalendarDatePicker, ContentDialog, NumberBox, TextBox, type WinTextBox } from '@winonweb/react';

const EMPTY = { customer: '', quantity: 1, due: '' };
type Order = typeof EMPTY;

export function NewOrder({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (order: Order) => Promise<void> }) {
  const [order, setOrder] = useState(EMPTY);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState('');
  const customer = useRef<WinTextBox>(null);
  const set = (change: Partial<Order>) => setOrder((old) => ({ ...old, ...change }));

  const errors = {
    customer: order.customer.trim() ? '' : 'Enter a name.',
    quantity: order.quantity >= 1 ? '' : 'Enter 1 or more.', // Also for NaN.
    due: order.due ? '' : 'Pick a date.',
  };
  const error = (field: keyof Order) =>
    checked && errors[field] ? (
      <span slot="description" style={{ color: 'var(--win-system-fill-color-critical)' }}>
        {errors[field]}
      </span>
    ) : null;

  const save = async () => {
    setChecked(true);
    if (Object.values(errors).some(Boolean)) {
      if (errors.customer) customer.current?.focus();
      return;
    }
    setSaving(true);
    setFailed('');
    try {
      await onSave(order);
      onClose();
    } catch {
      setFailed('The order was not saved. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ContentDialog
      open={open}
      heading="New order"
      primaryButtonText={saving ? 'Saving' : 'Add'}
      primaryButtonDisabled={saving}
      closeButtonText="Cancel"
      defaultButton="primary"
      onPrimaryButtonClick={(e) => {
        e.preventDefault(); // `save` closes it, when that worked.
        void save();
      }}
      onClosed={() => {
        onClose(); // Also after Escape or Cancel.
        setOrder(EMPTY);
        setChecked(false);
      }}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        <TextBox ref={customer} header="Customer" value={order.customer} onInput={(e) => set({ customer: e.currentTarget.value })}>
          {error('customer')}
        </TextBox>
        <NumberBox header="Quantity" spinButtons="inline" value={order.quantity} onChange={(e) => set({ quantity: e.currentTarget.value })}>
          {error('quantity')}
        </NumberBox>
        <CalendarDatePicker header="Due" value={order.due} onChange={(e) => set({ due: e.currentTarget.value })}>
          {error('due')}
        </CalendarDatePicker>
        {failed && <p role="alert">{failed}</p>}
      </div>
    </ContentDialog>
  );
}
```

Only one dialog can be open. To ask "Discard?" from inside one, close it first.

## A question

```tsx
import { useRef } from 'react';
import { Button, ContentDialog, type WinContentDialog } from '@winonweb/react';

export function DeleteOrder({ onDelete }: { onDelete: () => void }) {
  const dialog = useRef<WinContentDialog>(null);
  const ask = async () => {
    if ((await dialog.current!.show()) === 'primary') onDelete();
  };
  return (
    <>
      <Button onClick={ask}>Delete</Button>
      <ContentDialog ref={dialog} heading="Delete this order?" primaryButtonText="Delete" closeButtonText="Cancel" defaultButton="close">
        You cannot undo this.
      </ContentDialog>
    </>
  );
}
```

`defaultButton="close"`, so that Enter does not delete.

## In a `<form>`

The fields take part in one: `name`, `required`, `new FormData(form)`, `form.reset()` and `form.checkValidity()`, and a
`<Button type="submit">`. Then the browser shows its own messages. Use them, or your own as above, not both (`noValidate`).

## With a form library

React Hook Form's `register` expects an `<input>`. Use `Controller`, with the property and handler of the table:

```jsx
<Controller
  name="quantity"
  control={control}
  render={({ field }) => (
    <NumberBox ref={field.ref} header="Quantity" value={field.value} onChange={(e) => field.onChange(e.currentTarget.value)} onBlur={field.onBlur} />
  )}
/>
```
