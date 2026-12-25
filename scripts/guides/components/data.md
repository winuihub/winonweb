# Lists and tables

For WinOnWeb {{version}}.

| Show | With |
| --- | --- |
| things to open or choose, one below the other | `win-list-view` |
| tiles, such as photos | `win-grid-view` |
| things with several values to compare or sort | `win-table-view` |
| things in things | `win-tree-view` |

**All items are in the page**: there is no virtualization yet. About 1000 rows of a table and a few thousand short items of a
list are fine. Beyond that show a part: search, filters, pages, or a "Show more" button at the end.

## A list to open things from

```html
<win-list-view aria-label="Customers" selection-mode="none" item-click-enabled></win-list-view>
```

```js
import '@winonweb/components/list-view.js';

const list = document.querySelector('win-list-view');

function show(customers) {
  list.replaceChildren(
    ...customers.map(({ id, name }) => {
      const item = document.createElement('win-list-view-item');
      item.value = id;
      item.textContent = name;
      return item;
    }),
  );
}
list.addEventListener('itemclick', (e) => {
  location.hash = `/customers/${e.detail.item.value}`;
});
```

- After one change, add or remove that one item instead of making all of them again: the others stay as they are, and move to their place.
- To choose instead of open: `selection-mode`, and `list.selectedItems`. Keep the ids (`item.value`), not an index: that is
  about another item once the list is filtered or sorted.
- The text of an item starts 16px from the edge of the list. `margin-inline: -16px` on the list lines it up with the page.
- More than one line in an item needs padding of its own: `padding: 8px 0` on what is inside.

## A table

The rows are an array, and the columns say what to show. Sorting is built in, and leaves your array as it is.

```html
<win-table-view aria-label="Orders" style="max-height: 480px">
  <win-table-view-column header="Customer" binding="customer" width="*"></win-table-view-column>
  <win-table-view-column header="Quantity" binding="quantity" width="auto"></win-table-view-column>
  <win-table-view-column id="due" header="Due" binding="due" width="auto"></win-table-view-column>
  <p slot="empty">No orders yet.</p>
</win-table-view>
```

```js
import '@winonweb/components/table-view.js';
import { load } from './orders.js';

const table = document.querySelector('win-table-view');
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

document.querySelector('#due').cellTemplate = (order) => date.format(new Date(`${order.due}T00:00`));
table.itemsSource = await load();
table.addEventListener('selectionchanged', (e) => console.log(e.detail.item)); // The object from the array, or null.
```

- **A new array for every change**: `table.itemsSource = [...table.itemsSource, order]`. The table does not see a `push`.
- **`cellTemplate` returns a text or an element.** The column still sorts by `binding`: keep that a number or a date text, and only the cell formatted.
- One row can be selected. There is no editing in cells, no grouping and no frozen columns yet: edit in a dialog, or beside the table.

## Loading, empty, error

Each needs something to look at, and they are not the same:

```js
import '@winonweb/components/info-bar.js';
import '@winonweb/components/progress-ring.js';

/** Shows a ring while `load` runs, then what `show` makes of the data, or an error with a button to try again. */
export async function loadInto(place, load, show) {
  const ring = document.createElement('win-progress-ring');
  ring.label = 'Loading';
  place.replaceChildren(ring);
  try {
    place.replaceChildren(show(await load()));
  } catch {
    const bar = document.createElement('win-info-bar');
    Object.assign(bar, { open: true, severity: 'error', heading: 'This did not load', message: 'The server did not answer.', closable: false });
    const again = document.createElement('win-button');
    again.slot = 'action';
    again.textContent = 'Try again';
    again.addEventListener('click', () => loadInto(place, load, show));
    bar.append(again);
    place.replaceChildren(bar);
  }
}
```

- A ring for a wait of unknown length, a `win-progress-bar` with a `value` when you know how far it is.
- Something that happened, such as "Saved", is a `win-info-bar` in the page. There is no toast in WinOnWeb.
- After deleting an item put the focus on the next one, or people with a keyboard start again at the top.

## Search

`win-auto-suggest-box` with `query-icon="&#xE721;"`. To filter what is on the page, handle `input` and pass no suggestions. For
suggestions from a server, handle `textchanged`, which waits until people stop typing.
