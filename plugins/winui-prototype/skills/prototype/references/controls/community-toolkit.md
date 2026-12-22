# Community Toolkit

For WinOnWeb 0.1.0-beta.3. Written by a script: do not edit.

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
