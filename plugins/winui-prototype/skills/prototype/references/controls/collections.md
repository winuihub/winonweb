# Collections

For WinOnWeb 0.1.0-beta.4. Written by a script: do not edit.

## ListView

Use a list view for things of the same kind, one below the other, such as messages, files or people. People can choose one or more, or press one to open it. For a few fixed choices, use RadioButtons or a ComboBox.

### `<win-list-view>`

- `selection-mode`: `single` (default), `multiple` (with check boxes), `extended` (with Ctrl and Shift) or `none`.
- `selected-index`: Index of the selected item, the first one if there are several; -1 (default) for none. Setting it selects only that item. Default -1.
- `item-click-enabled`: Clicking an item fires `itemclick`.
- `no-check-boxes`: Whether `selection-mode="multiple"` has check boxes. Default true; the `no-check-boxes` attribute removes them.
- `no-selection-follows-focus`: Whether the arrow keys select in the single mode. Default true; the `no-selection-follows-focus` attribute turns it off.
- `no-item-transitions`: Whether items move when others are added or removed. Default true; the `no-item-transitions` attribute turns it off.
- property `items`: The items, in order, those in groups too.
- property `selectedItem`: The selected item, the first one if there are several.
- property `selectedItems`: All selected items, in the order of the list.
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

- `header`: The text of the header. Use the `header` slot for more than text.
- property `items`: The items of the group, in order.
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
