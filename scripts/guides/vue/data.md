# Lists and tables, in Vue

For WinOnWeb {{version}}.

| Show | With |
| --- | --- |
| things to open or choose, one below the other | `ListView` |
| tiles, such as photos | `GridView` |
| things with several values to compare or sort | `TableView` |
| things in things | `TreeView` |

**All items are in the page**: there is no virtualization yet. About 1000 rows of a table and a few thousand short items of a
list are fine. Beyond that show a part: search, filters, pages, or a "Show more" button at the end.

## A list to open things from

```vue
<script setup lang="ts">
import { ListView, ListViewItem } from '@winonweb/vue';

defineProps<{ customers: { id: string; name: string }[] }>();
const emit = defineEmits<{ open: [id: string] }>();
</script>

<template>
  <ListView aria-label="Customers" selection-mode="none" item-click-enabled @item-click="emit('open', $event.detail.item.value!)">
    <ListViewItem v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }}</ListViewItem>
  </ListView>
</template>
```

- Give every item a `key` that stays its own, not its index: the items move when others are added or removed.
- To choose instead of open: `selection-mode`, and keep the ids of `$event.currentTarget.selectedItems` (`item.value`).
  `v-model` is an index, which is about another item once the list is filtered or sorted.
- The text of an item starts 16px from the edge of the list. `margin-inline: -16px` on the list lines it up with the page.
- More than one line in an item needs padding of its own: `padding: 8px 0` on what is inside.

## A table

The rows are an array, and the columns say what to show. Sorting is built in, and leaves your array as it is.

```vue
<script setup lang="ts">
import { TableView, TableViewColumn } from '@winonweb/vue';

interface Order { id: number; customer: string; quantity: number; due: string }

defineProps<{ orders: Order[] }>();
const selected = defineModel<Order | null>('selected', { default: null });
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
const due = (order: Order) => date.format(new Date(`${order.due}T00:00`));
</script>

<template>
  <TableView v-model="selected" aria-label="Orders" style="max-height: 480px" :items-source="orders">
    <TableViewColumn header="Customer" binding="customer" width="*" />
    <TableViewColumn header="Quantity" binding="quantity" width="auto" />
    <TableViewColumn header="Due" binding="due" :cell-template="due" width="auto" />
    <template #empty><p>No orders yet.</p></template>
  </TableView>
</template>
```

- **A new array for every change**, in a `shallowRef`: `orders.value = [...orders.value, order]`. The table does not see a `push`.
  With `ref`, Vue hands out copies of the objects (proxies), and the selected one is no longer the one in your array.
- **`cell-template` returns a text or a DOM element**, not a Vue component. The column still sorts by `binding`: keep that a
  number or a date text, and only the cell formatted.
- One row can be selected. There is no editing in cells, no grouping and no frozen columns yet: edit in a dialog, or beside the table.

## Loading, empty, error

Each needs something to look at, and they are not the same:

```vue
<script setup lang="ts">
import { Button, InfoBar, ProgressRing } from '@winonweb/vue';

defineProps<{ data: unknown[] | null; error: string }>();
const emit = defineEmits<{ retry: [] }>();
</script>

<template>
  <InfoBar v-if="error" open severity="error" heading="This did not load" :message="error" :closable="false">
    <template #action><Button @click="emit('retry')">Try again</Button></template>
  </InfoBar>
  <ProgressRing v-else-if="!data" label="Loading" />
  <p v-else-if="!data.length" class="win-text-secondary">Nothing here yet.</p>
  <slot v-else />
</template>
```

- A ring for a wait of unknown length, a `ProgressBar` with a `value` when you know how far it is.
- Something that happened, such as "Saved", is an `InfoBar` in the page. There is no toast in WinOnWeb.
- After deleting an item put the focus on the next one, or people with a keyboard start again at the top.

## Search

`AutoSuggestBox` with `query-icon="&#xE721;"`. To filter what is on the page, use `v-model` and pass no suggestions. For
suggestions from a server, handle `@text-changed`, which waits until people stop typing.
