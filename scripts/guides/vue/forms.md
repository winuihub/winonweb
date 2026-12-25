# Forms, in Vue

For WinOnWeb {{version}}.

## Fields

`v-model` binds the value of each:

| Field | `v-model` is | Empty |
| --- | --- | --- |
| `TextBox`, `PasswordBox`, `AutoSuggestBox` | a text, at every key | `''` |
| `NumberBox` | a number, when the box is left or Enter pressed | `NaN` |
| `ComboBox`, `RadioButtons` | the `value` of the item | `''` |
| `CheckBox`, `ToggleSwitch` | on or off | `false` |
| `CalendarDatePicker`, `DatePicker` | a text such as `2027-03-14` | `''` |
| `TimePicker` | a text such as `07:30` | `''` |
| `Slider` | a number, while it moves | |

`Number.isNaN(value)` is the test for an empty NumberBox: `!value` is also true for 0. For the day of a date text, use
``new Date(`${value}T00:00`)``: without the time it is midnight UTC, which is the day before in America.

## Errors

- **Check when the button is pressed**, not on every key, and leave the button enabled: a disabled one does not say why.
- **The text goes in the `description` slot**, on TextBox, PasswordBox, NumberBox, AutoSuggestBox, ComboBox and
  CalendarDatePicker. Screen readers then read it with the field. Put `v-if` on the template: an empty one takes room.
- **Other fields have no such slot.** Put the text below, and point to it: `<CheckBox aria-describedby="terms-error">`.
- There is no error look for the box itself, as in WinUI. The text in `--win-system-fill-color-critical` is what shows it.
- After a check that failed, put the focus on the first field with an error: `field.value.$el.focus()`.

## A form in a dialog

`ContentDialog` closes when a button is pressed, unless the handler calls `preventDefault()`. So it can stay open for errors and
while it saves:

```vue
<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { CalendarDatePicker, ContentDialog, NumberBox, TextBox } from '@winonweb/vue';

const empty = () => ({ customer: '', quantity: 1, due: '' });
type Order = ReturnType<typeof empty>;

const open = defineModel<boolean>('open', { required: true });
const props = defineProps<{ save: (order: Order) => Promise<void> }>();

const order = reactive(empty());
const checked = ref(false);
const saving = ref(false);
const failed = ref('');
const customer = ref<InstanceType<typeof TextBox>>();

const errors = computed(() => ({
  customer: order.customer.trim() ? '' : 'Enter a name.',
  quantity: order.quantity >= 1 ? '' : 'Enter 1 or more.', // Also for NaN.
  due: order.due ? '' : 'Pick a date.',
}));

const submit = async () => {
  checked.value = true;
  if (Object.values(errors.value).some(Boolean)) {
    if (errors.value.customer) customer.value?.$el.focus();
    return;
  }
  saving.value = true;
  failed.value = '';
  try {
    await props.save({ ...order });
    open.value = false;
  } catch {
    failed.value = 'The order was not saved. Try again.';
  } finally {
    saving.value = false;
  }
};
const reset = () => {
  Object.assign(order, empty());
  checked.value = false;
};
</script>

<template>
  <ContentDialog
    v-model:open="open"
    heading="New order"
    :primary-button-text="saving ? 'Saving' : 'Add'"
    :primary-button-disabled="saving"
    close-button-text="Cancel"
    default-button="primary"
    @primary-button-click.prevent="submit"
    @closed="reset"
  >
    <div style="display: grid; gap: 16px">
      <TextBox ref="customer" v-model="order.customer" header="Customer">
        <template v-if="checked && errors.customer" #description><span class="error">{{ errors.customer }}</span></template>
      </TextBox>
      <NumberBox v-model="order.quantity" header="Quantity" spin-buttons="inline">
        <template v-if="checked && errors.quantity" #description><span class="error">{{ errors.quantity }}</span></template>
      </NumberBox>
      <CalendarDatePicker v-model="order.due" header="Due">
        <template v-if="checked && errors.due" #description><span class="error">{{ errors.due }}</span></template>
      </CalendarDatePicker>
      <p v-if="failed" role="alert">{{ failed }}</p>
    </div>
  </ContentDialog>
</template>

<style scoped>
.error { color: var(--win-system-fill-color-critical); }
</style>
```

Only one dialog can be open. To ask "Discard?" from inside one, close it first.

## A question

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Button, ContentDialog } from '@winonweb/vue';

const emit = defineEmits<{ delete: [] }>();
const dialog = ref<InstanceType<typeof ContentDialog>>();
const ask = async () => {
  if ((await dialog.value!.$el.show()) === 'primary') emit('delete');
};
</script>

<template>
  <Button @click="ask">Delete</Button>
  <ContentDialog ref="dialog" heading="Delete this order?" primary-button-text="Delete" close-button-text="Cancel" default-button="close">
    You cannot undo this.
  </ContentDialog>
</template>
```

`default-button="close"`, so that Enter does not delete.

## In a `<form>`

The fields take part in one: `name`, `required`, `new FormData(form)`, `form.reset()` and `form.checkValidity()`, and a
`<Button type="submit">`. Then the browser shows its own messages. Use them, or your own as above, not both (`novalidate`).

Form libraries work where they give a value for `v-model`. What spreads the attributes of an `<input>` does not.
