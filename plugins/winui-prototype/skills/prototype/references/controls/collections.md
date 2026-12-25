# Collections

For WinOnWeb 0.1.0-beta.5. Written by a script: do not edit.

## GridView

Use a grid view when people know the items by how they look, such as photos, covers or apps. All items have the size of the first one, and as many are next to each other as fit. For items that are mostly text, use a ListView.

### `<win-grid-view>`

- property `items`: The items, in order, those in groups too.
- property `selectedItem`: The selected item, the first one if there are several.
- property `selectedItems`: All selected items, in the order of the grid.
- `selection-mode`: `single` (default), `multiple` (with check boxes), `extended` (with Ctrl and Shift) or `none`.
- `selected-index`: Index of the selected item, the first one if there are several; -1 (default) for none. Setting it selects only that item. Default -1.
- `item-click-enabled`: Clicking an item fires `itemclick`.
- `no-check-boxes`: Whether `selection-mode="multiple"` has check boxes. Default true; the `no-check-boxes` attribute removes them.
- `no-selection-follows-focus`: Whether the arrow keys select in the single mode. Default true; the `no-selection-follows-focus` attribute turns it off.
- `no-item-transitions`: Whether items move when others are added or removed. Default true; the `no-item-transitions` attribute turns it off.
- method `selectAll()`: Select every item that is not disabled, in the multiple and the extended mode.
- method `deselectAll()`: Select nothing.
- method `focus(options)`: Focus the item where Tab stops: the selected one, the one that had focus last, or the first.
- event `selectionchanged`: Other items are selected, by the user or by script. `detail`: `{ item, previous, added, removed }`.
- event `itemclick`: With `item-click-enabled`: an item was clicked, or Enter or Space pressed on it. It comes before the selection changes. `detail`: `{ item }`.
- content: The items: `win-grid-view-item` elements, or `win-grid-view-group` elements with items.
- slot `header`: Above the items. It scrolls with them.
- slot `footer`: Below the items.

### `<win-grid-view-item>`

- `selected`: Whether this item is selected. Set it to select the item.
- `value`: Free for the page to use: an id, for example.
- content: The item's content: a picture, text, or any elements. A click on a button or a link inside it does not select the item. Give a picture an `alt` text: it is the item's name for screen readers.

### `<win-grid-view-group>`

- property `items`: The items of the group, in order.
- `header`: The text of the header. Use the `header` slot for more than text.
- content: The items: `win-grid-view-item` elements.
- slot `header`: The header, for more than text. Its text is the group's name for screen readers.

```html
<div>
  <win-grid-view aria-label="Photos" selection-mode="multiple">
    <win-grid-view-item>
      <div class="photo" role="img" aria-label="Lake" style="background: linear-gradient(#8ec5fc, #2b6cb0)"></div>
    </win-grid-view-item>
    <win-grid-view-item>
      <div class="photo" role="img" aria-label="Sunset" style="background: linear-gradient(#fbd786, #c6426e)"></div>
    </win-grid-view-item>
    <win-grid-view-item>
      <div class="photo" role="img" aria-label="Forest" style="background: linear-gradient(#a8e063, #2f6b3a)"></div>
    </win-grid-view-item>
    <win-grid-view-item>
      <div class="photo" role="img" aria-label="Dunes" style="background: linear-gradient(#fceabb, #c79a4b)"></div>
    </win-grid-view-item>
    <win-grid-view-item>
      <div class="photo" role="img" aria-label="Night" style="background: linear-gradient(#45526e, #141e30)"></div>
    </win-grid-view-item>
    <win-grid-view-item>
      <div class="photo" role="img" aria-label="Heather" style="background: linear-gradient(#dcb0f2, #6a3093)"></div>
    </win-grid-view-item>
  </win-grid-view>
  <p><output>Nothing is selected.</output></p>
</div>
```

```js
const grid = document.querySelector('win-grid-view');

grid.addEventListener('selectionchanged', () => {
  const count = grid.selectedItems.length;
  document.querySelector('output').textContent = count ? count + ' selected' : 'Nothing is selected.';
});
```

## ListView

Use a list view for things of the same kind, one below the other, such as messages, files or people. People can choose one or more, or press one to open it. For a few fixed choices, use RadioButtons or a ComboBox.

### `<win-list-view>`

- property `items`: The items, in order, those in groups too.
- property `selectedItem`: The selected item, the first one if there are several.
- property `selectedItems`: All selected items, in the order of the list.
- `selection-mode`: `single` (default), `multiple` (with check boxes), `extended` (with Ctrl and Shift) or `none`.
- `selected-index`: Index of the selected item, the first one if there are several; -1 (default) for none. Setting it selects only that item. Default -1.
- `item-click-enabled`: Clicking an item fires `itemclick`.
- `no-check-boxes`: Whether `selection-mode="multiple"` has check boxes. Default true; the `no-check-boxes` attribute removes them.
- `no-selection-follows-focus`: Whether the arrow keys select in the single mode. Default true; the `no-selection-follows-focus` attribute turns it off.
- `no-item-transitions`: Whether items move when others are added or removed. Default true; the `no-item-transitions` attribute turns it off.
- method `selectAll()`: Select every item that is not disabled, in the multiple and the extended mode.
- method `deselectAll()`: Select nothing.
- method `focus(options)`: Focus the item where Tab stops: the selected one, the one that had focus last, or the first.
- event `selectionchanged`: Other items are selected, by the user or by script. `detail`: `{ item, previous, added, removed }`.
- event `itemclick`: With `item-click-enabled`: an item was clicked, or Enter or Space pressed on it. It comes before the selection changes. `detail`: `{ item }`.
- content: The items: `win-list-view-item` elements, or `win-list-view-group` elements with items.
- slot `header`: Above the items. It scrolls with them.
- slot `footer`: Below the items.

### `<win-list-view-item>`

- `selected`: Whether this item is selected. Set it to select the item.
- `value`: Free for the page to use: an id, for example.
- content: The item's content: text, or any elements. A click on a button or a link inside it does not select the item.

### `<win-list-view-group>`

- property `items`: The items of the group, in order.
- `header`: The text of the header. Use the `header` slot for more than text.
- content: The items: `win-list-view-item` elements.
- slot `header`: The header, for more than text. Its text is the group's name for screen readers.

```html
<div>
  <win-list-view aria-label="Fruit">
    <win-list-view-item>Apple</win-list-view-item>
    <win-list-view-item>Banana</win-list-view-item>
    <win-list-view-item>Cherry</win-list-view-item>
    <win-list-view-item disabled>Mango (sold out)</win-list-view-item>
    <win-list-view-item>Orange</win-list-view-item>
  </win-list-view>
  <p><output>Nothing is selected.</output></p>
</div>
```

```js
const list = document.querySelector('win-list-view');

list.addEventListener('selectionchanged', () => {
  const names = list.selectedItems.map((item) => item.textContent);
  document.querySelector('output').textContent = names.length
    ? 'Selected: ' + names.join(', ')
    : 'Nothing is selected.';
});
```

## TableView

Use a table view when things have several values that people compare, such as files with a date and a size. When each is one text or one picture, use a ListView or a GridView.

### `<win-table-view>`

- property `itemsSource`: The items, one for each row.
- property `selectedItem`: The selected item, or null. Set it to select one.
- `selection-mode`: `single` (default) or `none`.
- `headers-visibility`: `column` (default), or `none` for a table without headers.
- `grid-lines-visibility`: The lines between the cells: `all` (default), `horizontal`, `vertical` or `none`.
- `density`: How high the rows are: `standard` (default, 40), `compact` (30) or `comfortable` (48).
- `no-resize`: Whether the user can resize columns. Default true; the `no-resize` attribute turns it off.
- `no-sort`: Whether the user can sort. Default true; the `no-sort` attribute turns it off.
- property `strings`: What a screen reader is told after sorting and resizing, for another language: `sortedAscending`, `sortedDescending`, `sortCleared` and `columnWidth`.
- property `columns`: The columns, in order, hidden ones too.
- property `sortedItems`: The items in the order in which they show.
- property `selectedIndex`: The place of the selected item among the rows as they are sorted, or -1.
- method `deselectAll()`: Select nothing.
- method `sortByColumn(column, direction)`: Sort by a column, or with `none` go back to the order of the items. Returns whether it did: `sorting` can be cancelled.
- method `toggleSortDirection(column)`: Sort by a column as a click on its header does, following its `sortCycle`.
- method `clearSort()`: Go back to the order of the items.
- method `focus(options)`: Focus where Tab stops: a header, or a row when there are no headers to use.
- event `selectionchanged`: Another item is selected, or none; `detail` is `{ item, previous, index }`.
- event `sorting`: The table is about to be sorted; `detail` is `{ column, direction }`. Cancel it with `preventDefault()` to keep the order.
- event `sorted`: The table has been sorted; `detail` is `{ column, direction }`.
- event `columnresized`: The user has resized a column; `detail` is `{ column, width }`. This is the time to save the width.
- content: `win-table-view-column` elements.
- slot `empty`: What to show in place of the rows when there are none.

### `<win-table-view-column>`

- `header`: The text of the header.
- `binding`: Which value of an item to show: the name of a property, or a path such as `address.city`.
- `width`: In pixels (default 120), `auto` for as wide as the content, or `*`, `2*` and so on for a share of what is left. When the user resizes the column, this becomes its new width in pixels.
- `min-width`: The column gets no narrower than this. Default 20. Default 20.
- `max-width`: The column gets no wider than this. No limit by default.
- `no-resize`: Whether the user can resize the column. Default true; the `no-resize` attribute turns it off.
- `no-sort`: Whether the user can sort by the column. Default true; the `no-sort` attribute turns it off.
- `sort-direction`: `ascending` or `descending` when the table is sorted by this column, otherwise `none` (default). Set it to sort.
- `sort-cycle`: What each click on the header does in turn: `ascending-descending` (default), `descending-ascending`, or one of them with `-none` at the end, which goes back to the order of the items. One of `ascending-descending`, `ascending-descending-none`, `descending-ascending`, `descending-ascending-none`.
- `sort-member-path`: Which value to sort by, when it is not the one that shows.
- property `customSortComparer`: Compares two items for sorting: less than 0 when the first comes first, more than 0 when the second does.
- property `cellTemplate`: What the cell of an item shows, instead of the plain value: a text, a new element, or a template of Lit.
- property `actualWidth`: How wide the column is now, in pixels.

```html
<div class="people">
  <win-table-view aria-label="People">
    <win-table-view-column header="Name" binding="name" width="*" sort-direction="ascending"></win-table-view-column>
    <win-table-view-column header="City" binding="home.city" width="*"></win-table-view-column>
    <win-table-view-column header="Age" binding="age" width="80"></win-table-view-column>
  </win-table-view>
  <p><output>Nobody is selected.</output></p>
</div>
```

```js
const table = document.querySelector('win-table-view');

table.itemsSource = [
  { name: 'Emma', home: { city: 'Oslo' }, age: 34 },
  { name: 'Liam', home: { city: 'Lisbon' }, age: 28 },
  { name: 'Olivia', home: { city: 'Berlin' }, age: 41 },
  { name: 'Noah', home: { city: 'Madrid' }, age: 19 },
  { name: 'Ava', home: { city: 'Zagreb' }, age: 56 },
];
table.addEventListener('selectionchanged', (e) => {
  const person = e.detail.item;
  document.querySelector('output').textContent = person ? person.name + ' is selected.' : 'Nobody is selected.';
});
```

## TreeView

Use a tree view when things are in other things, several levels deep, and people need to see where they are. For one level, use a ListView. For the pages of an app, use a NavigationView.

### `<win-tree-view>`

- `selection-mode`: `single` (default), `multiple` (with check boxes) or `none`.
- property `items`: The items at the top, in order. Each has the ones below it in its own `items`.
- property `selectedItem`: The selected item, the first one if there are several. Setting it selects only that item.
- property `selectedItems`: All selected items, from the top. An item of which only some children are selected is not one of them.
- method `selectAll()`: Select every item, in the multiple mode.
- method `deselectAll()`: Select nothing.
- method `focus(options)`: Focus the item where Tab stops: the selected one, the one that had focus last, or the first.
- event `iteminvoked`: An item was clicked, or Enter or Space pressed on it. It comes before the selection changes. `detail`: `{ item }`.
- event `selectionchanged`: Other items are selected, by the user or by script. `detail`: `{ item, previous, added, removed }`.
- event `expanding`: An item is about to show its children. `detail`: `{ item }`.
- event `collapsed`: An item hid its children. `detail`: `{ item }`.
- content: The items at the top: `win-tree-view-item` elements.

### `<win-tree-view-item>`

- `expanded`: Whether the children show.
- `selected`: Whether this item is selected. In the multiple mode its descendants follow, and its ancestors when all of their children are.
- `has-unrealized-children`: Shows the chevron before there are children: fill them in on the tree's `expanding` event, and then remove this.
- `value`: Free for the page to use: an id or a path, for example.
- property `items`: Its children, in order.
- property `parentItem`: The item it is in, or null at the top of the tree.
- property `isPartlySelected`: Whether some of its descendants are selected and not all, in the multiple mode.
- content: The label, text or any elements, and the item's children: `win-tree-view-item` elements. A click on a button or a link in the label does not select the item.

```html
<div>
  <win-tree-view aria-label="Documents">
    <win-tree-view-item expanded>
      Work
      <win-tree-view-item expanded>
        Budget
        <win-tree-view-item>2025</win-tree-view-item>
        <win-tree-view-item>2026</win-tree-view-item>
      </win-tree-view-item>
      <win-tree-view-item>Plan</win-tree-view-item>
    </win-tree-view-item>
    <win-tree-view-item>
      Personal
      <win-tree-view-item>Photos</win-tree-view-item>
      <win-tree-view-item>Recipes</win-tree-view-item>
    </win-tree-view-item>
    <win-tree-view-item>Read me</win-tree-view-item>
  </win-tree-view>
  <p><output>Nothing is selected.</output></p>
</div>
```

```js
const tree = document.querySelector('win-tree-view');

tree.addEventListener('selectionchanged', () => {
  const count = tree.selectedItems.length;
  document.querySelector('output').textContent = count ? count + ' selected' : 'Nothing is selected.';
});
```
