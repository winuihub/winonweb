# Lists and tables, in React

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

```tsx
import { ListView, ListViewItem } from '@winonweb/react';

export function Customers({ customers, onOpen }: { customers: { id: string; name: string }[]; onOpen: (id: string) => void }) {
  return (
    <ListView aria-label="Customers" selectionMode="none" itemClickEnabled onItemClick={(e) => onOpen(e.detail.item.value!)}>
      {customers.map((c) => (
        <ListViewItem key={c.id} value={c.id}>
          {c.name}
        </ListViewItem>
      ))}
    </ListView>
  );
}
```

- Give every item a `key` that stays its own, not its index: the items move when others are added or removed.
- To choose instead of open: `selectionMode`, and keep the ids of `e.currentTarget.selectedItems` (`item.value`) in your state. An
  index is about another item once the list is filtered or sorted.
- The text of an item starts 16px from the edge of the list. `marginInline: -16` on the list lines it up with the page.
- More than one line in an item needs padding of its own: `padding: '8px 0'` on what is inside.

## A table

The rows are an array, and the columns say what to show. Sorting is built in, and leaves your array as it is.

```tsx
import { TableView, TableViewColumn } from '@winonweb/react';

interface Order { id: number; customer: string; quantity: number; due: string }

// Outside the component: a new function would draw every cell again.
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
const due = (order: Order) => date.format(new Date(`${order.due}T00:00`));

export function Orders({ orders, selected, onSelect }: { orders: Order[]; selected: Order | null; onSelect: (order: Order | null) => void }) {
  return (
    <TableView
      aria-label="Orders"
      style={{ maxHeight: 480 }}
      itemsSource={orders}
      selectedItem={selected}
      onSelectionChanged={(e) => onSelect(e.detail.item as Order | null)}
    >
      <TableViewColumn header="Customer" binding="customer" width="*" />
      <TableViewColumn header="Quantity" binding="quantity" width="auto" />
      <TableViewColumn header="Due" binding="due" cellTemplate={due} width="auto" />
      <p slot="empty">No orders yet.</p>
    </TableView>
  );
}
```

- **A new array for every change**: `setOrders([...orders, order])`. The table does not see a `push`.
- **`cellTemplate` returns a text or a DOM element, not JSX.** The column still sorts by `binding`: keep that a number or a date
  text, and only the cell formatted.
- `selectedItem` is one of the objects in the array. After loading them again, find the same one by its id.
- One row can be selected. There is no editing in cells, no grouping and no frozen columns yet: edit in a dialog, or beside the table.

## Loading, empty, error

Each needs something to look at, and they are not the same:

```tsx
import type { ReactNode } from 'react';
import { Button, InfoBar, ProgressRing } from '@winonweb/react';

export function Loaded<T>({ data, error, retry, children }: { data: T[] | null; error: string; retry: () => void; children: (data: T[]) => ReactNode }) {
  if (error) {
    return (
      <InfoBar open severity="error" heading="This did not load" message={error} closable={false}>
        <Button slot="action" onClick={retry}>Try again</Button>
      </InfoBar>
    );
  }
  if (!data) return <ProgressRing label="Loading" />;
  if (!data.length) return <p className="win-text-secondary">Nothing here yet.</p>;
  return children(data);
}
```

- A ring for a wait of unknown length, a `ProgressBar` with a `value` when you know how far it is.
- Something that happened, such as "Saved", is an `InfoBar` in the page. There is no toast in WinOnWeb.
- After deleting an item put the focus on the next one, or people with a keyboard start again at the top.

## Search

`AutoSuggestBox` with `queryIcon={'\uE721'}`. To filter what is on the page, handle `onInput` and pass no suggestions. For
suggestions from a server, handle `onTextChanged`, which waits until people stop typing.
