# Navigation

For WinOnWeb 0.1.0-beta.4. Written by a script: do not edit.

## BreadcrumbBar

Use a breadcrumb bar when pages or folders are nested more than two levels deep. When the path does not fit, its first steps move into a menu.

### `<win-breadcrumb-bar>`

- property `items`: The items, from the first step of the path to the last.
- method `focus(options)`: Focus the first item in view.
- event `itemclick`: An item was chosen. `detail`: `{ item, index }`. With `preventDefault()` an item with an `href` does not navigate.
- content: The steps of the path, from the first: `win-breadcrumb-bar-item` elements.

### `<win-breadcrumb-bar-item>`

- `value`: A value of your own, to tell the items apart.
- `href`: The URL to navigate to. Without it the control is a plain button.
- `target`: Where to open `href`, as on `<a>`: `_self` (default), `_blank`, a frame name.
- `rel`: Link relationship, as on `<a>` (e.g. `noopener noreferrer`).
- `download`: Download `href` instead of navigating, as on `<a download>`.
- event `click`: On every activation, before navigation. Call `preventDefault()` to stop the navigation.
- content: The text. It can have an icon beside it; the menu of hidden items shows only the text.

```html
<win-breadcrumb-bar aria-label="Path">
  <win-breadcrumb-bar-item href="#/">Home</win-breadcrumb-bar-item>
  <win-breadcrumb-bar-item href="#/category/navigation">Navigation</win-breadcrumb-bar-item>
  <win-breadcrumb-bar-item>BreadcrumbBar</win-breadcrumb-bar-item>
</win-breadcrumb-bar>
```

## NavigationView

Use a navigation view around the pages of an app.

### `<win-navigation-view>`

- `pane-display-mode`: `auto` (default) follows the width; `left`, `left-compact`, `left-minimal` and `top` fix the layout. Default 'auto'.
- `pane-closed`: Whether the pane is open. Reflects as the inverted `pane-closed` attribute.
- `no-pane`: Whether there is a pane at all. The `no-pane` attribute hides it.
- `no-pane-toggle`: Whether the menu button shows. `no-pane-toggle` hides it.
- `pane-title`: The app's name, beside the menu button.
- `no-settings`: Whether the settings item shows. `no-settings` hides it.
- `back-button`: `auto` and `visible` show the back button, `collapsed` hides it. Default 'auto'.
- `back-enabled`: Whether there is a page to go back to.
- `header`: The page's title. For anything richer use the `header` slot.
- `no-always-show-header`: Whether the header shows in every layout, or only in minimal, where it names the page.
- `open-pane-length`: Width of the open pane: 320. Default 320.
- `compact-pane-length`: Width of the strip of icons: 48. Default 48.
- `compact-mode-threshold-width`: In `auto`, the width from which the strip of icons shows: 641. Default 641.
- `expanded-mode-threshold-width`: In `auto`, the width from which the pane is open: 1008. Default 1008.
- `selection-follows-focus`: Arrow keys select the item they move to.
- property `displayMode`: The layout in effect. It is `minimal` with the pane on top. One of `minimal`, `compact`, `expanded`.
- property `selectedItem`: The selected item, or null. The settings item is `settingsItem`.
- property `settingsItem`: The settings item. It exists, and can be selected, while `settingsVisible`.
- event `iteminvoked`: An item was pressed, selected or not. `detail`: `{ item, isSettings }`.
- event `selectionchanged`: Another item is selected. `detail`: `{ item, previous, isSettings, transition }`, the last for `pageTransition()` of `@winonweb/tokens/motion`.
- event `backrequested`: The back button was pressed.
- event `displaymodechanged`: The layout in effect changed. `detail`: `{ displayMode }`.
- event `paneopening`: The pane is about to open.
- event `paneopened`: The pane has opened.
- event `paneclosing`: The pane is about to close. Cancelable, unless the width or the mode closes it.
- event `paneclosed`: The pane has closed.
- event `expanding`: An item is about to show its children. `detail`: `{ item }`.
- event `collapsed`: An item hid its children. `detail`: `{ item }`.
- content: The page.
- slot `menu`: The pane's items, headers and separators.
- slot `footer-menu`: Items at the end of the pane.
- slot `header`: Rich header content; overrides the `header` attribute.
- slot `auto-suggest-box`: A search box for the pane.
- slot `pane-header`: Beside the menu button, or before the items on top.
- slot `pane-custom-content`: Between the pane's header and its items.
- slot `pane-footer`: Above the footer items. Items here are never selected: handle their `click`.

### `<win-navigation-view-item>`

- `icon`: A glyph of the icon font, for example `\uE80F`. For anything else use the `icon` slot.
- `selected`: Whether this is the view's selected item. Setting it selects it; the view keeps one at a time.
- `expanded`: Whether the children show.
- `no-select`: Whether invoking the item selects it. The `no-select` attribute turns it off, for a command.
- `has-unrealized-children`: Shows the chevron before there are children: fill them in on the view's `expanding` event.
- `value`: Free for the page to use: a route, for example.
- method `click()`: Invoke the item, as a click on it does.
- content: The label. Plain text also names the item and its tooltip.
- slot `icon`: A 16px icon, when a glyph from the `icon` attribute will not do.
- slot `info-badge`: A badge at the end of the row.
- slot `menu`: Child items, headers and separators.

### `<win-navigation-view-item-header>`

- content: The heading's text.

### `<win-navigation-view-item-separator>`

Nothing to set.

```html
<win-navigation-view pane-display-mode="left-compact" label="Pages" header="Home" back-button="collapsed" open-pane-length="220">
  <win-navigation-view-item slot="menu" icon="&#xE80F;" selected>Home</win-navigation-view-item>
  <win-navigation-view-item slot="menu" icon="&#xE715;">Mail</win-navigation-view-item>
  <win-navigation-view-item slot="menu" icon="&#xE787;">Calendar</win-navigation-view-item>
</win-navigation-view>
```

```js
const view = document.querySelector('win-navigation-view');
view.addEventListener('selectionchanged', (e) => {
  view.header = e.detail.item?.label ?? 'Settings';
});
```

## SelectorBar

Use a selector bar for a small, fixed number of views, such as recent, shared and favorite files. For pages that people open and close, use a TabView.

### `<win-selector-bar>`

- `selected-index`: Index of the selected item; -1 (default) for none. Default -1.
- property `items`: The items, in order.
- property `selectedItem`: The selected item.
- method `focus(options)`: Focus the selected item, or the first one that takes focus.
- event `selectionchanged`: Another item is selected, by the user or by script. `detail`: `{ item, previous }`.
- content: The items: `win-selector-bar-item` elements.

### `<win-selector-bar-item>`

- `icon`: A glyph of the icon font, for example `\uE823`. For anything else use the `icon` slot.
- `selected`: Whether this item is selected. Set it to select the item.
- `value`: Free for the page to use: the name of the view, for example.
- content: The label.
- slot `icon`: A 16px icon, when a glyph from the `icon` attribute will not do.

```html
<div>
  <win-selector-bar aria-label="Files">
    <win-selector-bar-item icon="&#xE823;" selected>Recent</win-selector-bar-item>
    <win-selector-bar-item icon="&#xE72D;">Shared</win-selector-bar-item>
    <win-selector-bar-item icon="&#xE734;">Favorites</win-selector-bar-item>
  </win-selector-bar>
  <p>Recent files</p>
</div>
```

```js
document.querySelector('win-selector-bar').addEventListener('selectionchanged', (e) => {
  document.querySelector('p').textContent = `${e.detail.item.textContent} files`;
});
```

## TabView

Use a tab view when people decide what is open, as in a browser or an editor. For views that are always there, use a SelectorBar.

### `<win-tab-view>`

- `selected-index`: Index of the selected tab; -1 for none. Default 0.
- `tab-width-mode`: `equal` (default), `size-to-content` or `compact`. Default 'equal'.
- `close-button-overlay-mode`: Which tabs show a close button: all with `auto` (default); with `pointer-over` the selected one and the one under the pointer. Default 'auto'.
- `no-add-tab-button`: Whether there is an add button. `no-add-tab-button` hides it.
- `no-reorder`: Whether tabs can be dragged to another place. `no-reorder` turns it off.
- property `items`: The tabs, in order.
- property `selectedItem`: The selected tab.
- method `focus(options)`: Focus the selected tab.
- event `tabcloserequested`: A tab asks to be closed. `detail`: `{ item, index }`. The item fires `closerequested` after it.
- event `selectionchanged`: Another tab is selected. `detail`: `{ item, previous }`.
- event `tabreorder`: A tab is about to move to another place. `detail`: `{ item, from, to }`. Cancelable, to reorder a list of your own.
- event `addtabbuttonclick`: The add button was clicked.
- content: The tabs: `win-tab-view-item` elements.
- slot `tab-strip-header`: Before the tabs.
- slot `tab-strip-footer`: After the add button, filling the strip.

### `<win-tab-view-item>`

- `header`: The tab's title.
- `icon`: A glyph of the icon font, for example `\uE8A5`.
- `icon-src`: The URL of an image to show as the icon, 16px in size.
- `header-slot`: Name of a slot of the tab view whose content shows in place of the title.
- `icon-slot`: Name of a slot of the tab view whose content shows in place of the icon, up to 16px.
- `no-close`: Whether the tab can be closed. The `no-close` attribute takes its close button away.
- `selected`: Whether this is the tab view's selected tab. Set it to select the tab.
- `tooltip`: The tab's tooltip. Its title by default; an empty string for none.
- method `requestClose()`: Ask to close the tab, as its close button does.
- event `closerequested`: The tab's close button, a middle click or Ctrl+F4 asks to close it. Nothing closes by itself: remove the element.
- content: The page.

```html
<win-tab-view label="Documents">
  <win-tab-view-item header="Document 1" icon="&#xE8A5;"><p>Document 1</p></win-tab-view-item>
  <win-tab-view-item header="Document 2" icon="&#xE8A5;"><p>Document 2</p></win-tab-view-item>
  <win-tab-view-item header="Document 3" icon="&#xE8A5;"><p>Document 3</p></win-tab-view-item>
</win-tab-view>
```

```js
// The view asks; the page decides what opens and closes.
const view = document.querySelector('win-tab-view');
let count = 3;
view.addEventListener('tabcloserequested', (e) => e.detail.item.remove());
view.addEventListener('addtabbuttonclick', () => {
  count++;
  view.insertAdjacentHTML('beforeend', `
    <win-tab-view-item header="Document ${count}" icon="&#xE8A5;">
      <p>Document ${count}</p>
    </win-tab-view-item>`);
  view.selectedItem = view.lastElementChild;
});
```
