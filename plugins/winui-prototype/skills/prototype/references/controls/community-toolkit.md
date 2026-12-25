# Community Toolkit

For WinOnWeb 0.1.0-beta.5. Written by a script: do not edit.

## ContentSizer

Use a content sizer to let people resize one element, such as a panel at the side. Between two columns of a grid use a GridSplitter, and for a size that is in a property a PropertySizer. From the Windows Community Toolkit.

### `<win-content-sizer>`

- `orientation`: A `vertical` bar changes the width, and a `horizontal` one the height. Default 'vertical'.
- `drag-inverted`: The other way around, for an element that is after the bar.
- `for`: Id of the element to resize, in the same document or shadow root.
- property `targetControl`: The element to resize, for when it has no id. It goes before `for`.
- `drag-increment`: The steps of a drag, in pixels, such as 16 to snap to 16, 32 and so on. Default 1.
- `keyboard-increment`: How far an arrow key moves it, in pixels. Default 8.
- `no-thumb`: Whether the grip in the middle shows. `no-thumb` hides it.
- event `input`: It moved a bit.
- event `change`: It was let go in another place, or moved with a key. This is the time to save the size.

```html
<div class="app">
  <div id="panel" class="pane">120 to 320 wide</div>
  <win-content-sizer for="panel" aria-label="Width of the panel"></win-content-sizer>
  <div class="pane page">The page</div>
</div>
```

## GridSplitter

Use a grid splitter between two parts of a page that share the room, such as a list and what is chosen in it. Give the columns a minmax(), so that neither gets too small. From the Windows Community Toolkit.

### `<win-grid-splitter>`

- `resize-direction`: What it resizes. `auto` sees it by its shape: one that is higher than it is wide resizes columns. One of `auto`, `columns`, `rows`. Default 'auto'.
- `resize-behavior`: Which two it resizes: those next to its own column, or its own column and one next to it. `based-on-alignment` is the first, unless `justify-self` puts it at the `start` or the `end` of a column. One of `based-on-alignment`, `current-and-next`, `previous-and-current`, `previous-and-next`. Default 'based-on-alignment'.
- `drag-increment`: The steps of a drag, in pixels, such as 16 to snap to 16, 32 and so on. Default 1.
- `keyboard-increment`: How far an arrow key moves it, in pixels. Default 8.
- `no-thumb`: Whether the grip in the middle shows. `no-thumb` hides it.
- event `input`: It moved a bit.
- event `change`: It was let go in another place, or moved with a key. This is the time to save the size.

```html
<div class="app">
  <div class="pane">At least 100</div>
  <win-grid-splitter aria-label="Width of the first column"></win-grid-splitter>
  <div class="pane">The rest</div>
</div>
```

## PropertySizer

Use a property sizer for a control that has its size in a property, such as the pane of a NavigationView. From the Windows Community Toolkit.

### `<win-property-sizer>`

- `orientation`: A `vertical` bar is dragged to the side, and a `horizontal` one up and down. Default 'vertical'.
- `drag-inverted`: The other way around, for what is after the bar.
- `value`: The size, in pixels. Default 0.
- `min`: The least the value can be.
- `max`: The most the value can be.
- `drag-increment`: The steps of a drag, in pixels, such as 16 to snap to 16, 32 and so on. Default 1.
- `keyboard-increment`: How far an arrow key moves it, in pixels. Default 8.
- `no-thumb`: Whether the grip in the middle shows. `no-thumb` hides it.
- event `input`: The value changed while it is dragged, or with a key.
- event `change`: It was let go with another value, or moved with a key. This is the time to save the size.

```html
<div class="app">
  <win-navigation-view label="Pages" pane-display-mode="left" open-pane-length="200" no-settings no-pane-toggle back-button="collapsed">
    <win-navigation-view-item slot="menu" icon="&#xE80F;" selected>Home</win-navigation-view-item>
    <win-navigation-view-item slot="menu" icon="&#xE715;">Mail</win-navigation-view-item>
    <win-property-sizer value="200" min="140" max="320" aria-label="Width of the pane"></win-property-sizer>
  </win-navigation-view>
</div>
```

```js
const sizer = document.querySelector('win-property-sizer');

sizer.addEventListener('input', () => {
  document.querySelector('win-navigation-view').openPaneLength = sizer.value;
});
```

## Segmented

Use a segmented control for a few choices that belong together, such as the layout of a list or the style of a text. For the views of a page, a SelectorBar is lighter. From the Windows Community Toolkit.

### `<win-segmented>`

- `appearance`: `standard` (default), `pivot` (no background, for the views of a page: the toolkit's PivotSegmentedStyle) or `button` (an accent fill: ButtonSegmentedStyle).
- `selection-mode`: `single` (default), or `multiple`: each item can be turned on and off.
- property `selectedItems`: All selected items, in order. With `selection-mode="multiple"` there can be several.
- `selected-index`: Index of the selected item; -1 (default) for none. Default -1.
- property `items`: The items, in order.
- property `selectedItem`: The selected item.
- method `focus(options)`: Focus the selected item, or the first one that takes focus.
- event `selectionchanged`: Another item is selected, by the user or by script. `detail`: `{ item, previous, added, removed }`.
- content: The items: `win-segmented-item` elements.

### `<win-segmented-item>`

- `icon`: A glyph of the icon font, for example `\uE823`. For anything else use the `icon` slot.
- `selected`: Whether this item is selected. Set it to select the item.
- `value`: Free for the page to use: the name of the view, for example.
- content: The label.
- slot `icon`: A 16px icon, when a glyph from the `icon` attribute will not do.

```html
<div>
  <win-segmented aria-label="View" selected-index="0">
    <win-segmented-item icon="&#xE8FD;">Items</win-segmented-item>
    <win-segmented-item icon="&#xF0E2;">Layouts</win-segmented-item>
    <win-segmented-item icon="&#xE8BF;">Data</win-segmented-item>
  </win-segmented>
  <p>Items</p>
</div>
```

```js
document.querySelector('win-segmented').addEventListener('selectionchanged', (e) => {
  document.querySelector('p').textContent = e.detail.item.textContent;
});
```

## SettingsCard

Use settings cards as Windows Settings does: what the setting is on one side, its control on the other. From the Windows Community Toolkit.

### `<win-settings-card>`

- `header`: The header text. For anything richer use the `header` slot.
- `description`: Smaller text under the header. For anything richer use the `description` slot.
- `icon`: A glyph of the icon font, for example `\uE80F`. For anything else use the `icon` slot.
- `click-enabled`: Makes the whole card a button.
- `content-alignment`: Where the content goes: `right`, at the end of the row (default); `left`, alone and without header, for a checkbox; or `vertical`, under the header. Default 'right'.
- `horizontal-content-alignment`: Where vertical content goes across the card: `right` (default), `left`, `center` or `stretch`. Default 'right'.
- `action-icon`: The glyph at the end of a card that can be clicked. A chevron by default.
- `no-action-icon`: Whether a card that can be clicked has the action icon. The `no-action-icon` attribute hides it.
- method `focus(options)`: Focus the card, if it can be clicked.
- event `invoked`: The card was clicked, or Enter or Space was pressed on it. Needs `click-enabled`.
- content: The content: usually one control, or text.
- slot `header`: Rich header content; overrides the `header` attribute.
- slot `icon`: An icon of up to 20px, when a glyph from the `icon` attribute will not do.
- slot `action-icon`: An icon of up to 13px instead of the `action-icon` glyph.

```html
<win-settings-card icon="&#xE790;" header="Night light" description="Warmer colors in the evening">
  <win-toggle-switch></win-toggle-switch>
</win-settings-card>
```

## SettingsExpander

Use a settings expander for a setting with others under it. From the Windows Community Toolkit.

### `<win-settings-expander>`

- `description`: Smaller text under the header. For anything richer use the `description` slot.
- `icon`: A glyph of the icon font, for example `\uE80F`. For anything else use the `icon` slot.
- `header`: The header text. For anything richer use the `header` slot.
- `expanded`: Whether the content shows.
- method `focus(options)`: Focus the header, the expander's one tab stop of its own.
- event `expanding`: The items are about to show. Not cancelable; fill lazy items here.
- event `collapsed`: The expander was closed; the items are sliding out.
- content: The content of the header: usually one control, or text.
- slot `header`: Rich header content; overrides the `header` attribute.
- slot `icon`: An icon of up to 20px, when a glyph from the `icon` attribute will not do.
- slot `items`: The settings that show when it is expanded: `win-settings-card` elements.
- slot `items-header`: Content above the items, such as an info bar.
- slot `items-footer`: Content below the items.

```html
<win-settings-expander icon="&#xE91B;" header="Background" description="What is behind your windows" expanded>
  <win-combo-box aria-label="Background">
    <win-combo-box-item selected>Picture</win-combo-box-item>
    <win-combo-box-item>Solid color</win-combo-box-item>
  </win-combo-box>
  <win-settings-card slot="items" header="Choose a photo">
    <win-button>Browse photos</win-button>
  </win-settings-card>
  <win-settings-card slot="items" header="Show it on the lock screen">
    <win-toggle-switch></win-toggle-switch>
  </win-settings-card>
</win-settings-expander>
```
