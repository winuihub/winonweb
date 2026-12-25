# Menus and toolbars

For WinOnWeb 0.1.0-beta.5. Written by a script: do not edit.

## CommandBar

Use a command bar for the commands of a page or of what is selected in it. The main commands are buttons in the bar; the others go in its "..." menu, and so do the main ones that do not fit. Choosing a command closes the bar.

### `<win-command-bar>`

- `open`: Whether the bar is open: labels under the icons, and the "..." menu showing.
- `sticky`: A press outside does not close it.
- `closed-display-mode`: What a closed bar shows: the commands (`compact`), only the "..." button in a 24px strip (`minimal`), or nothing (`hidden`). Default 'compact'.
- `default-label-position`: Where the labels of the commands in the bar go: `bottom` (only while open), `right` or `collapsed`. Default 'bottom'.
- `overflow-button-visibility`: Whether the "..." button shows: `auto` when there is something to show, `visible` or `collapsed`. Default 'auto'.
- `no-dynamic-overflow`: Commands that do not fit move into the "..." menu. The `no-dynamic-overflow` attribute turns this off.
- property `primaryCommands`: The commands in the bar, wherever they are shown now.
- property `secondaryCommands`: The commands in the "..." menu.
- property `overflowedCommands`: The commands of the bar that are in the "..." menu now, because they did not fit.
- event `open`: The bar opened.
- event `close`: The bar closed.
- content: The commands in the bar.
- slot `secondary`: The commands in the "..." menu.
- slot `content`: Anything else, at the start of the bar.

### `<win-app-bar-button>`

- `label`: The text of the command. It is also its accessible name.
- `icon`: A Segoe Fluent Icons glyph, such as `&#xE710;` for Add. The `icon` slot overrides it.
- `accelerator`: Shortcut text, such as "Ctrl+N": shown in the "..." menu, and in a tooltip on the bar, "Add (Ctrl+N)", unless the command has a tooltip of its own. It is display only.
- `label-position`: `collapsed` hides the label in the bar whatever the bar's `default-label-position`. One of `default`, `collapsed`. Default 'default'.
- `dynamic-overflow-order`: When the bar is too narrow, the order in which commands go into the "..." menu: 1 first, then 2, and so on; commands with the same number go together. Commands without one go last, from the end of the bar.
- event `click`: The command was chosen, by pointer, Enter or Space. A command bar closes.
- slot `icon`: An icon of your own (an `<svg>` or `<img>`, 16 by 16) in place of the `icon` glyph.

### `<win-app-bar-toggle-button>`

- `checked`: On.
- `value`: Submitted as `name=value` while checked, in a form. Defaults to `on`. Default 'on'.
- method `toggle()`: Turn it on or off as a click would, and fire input and change.
- `label`: The text of the command. It is also its accessible name.
- `icon`: A Segoe Fluent Icons glyph, such as `&#xE710;` for Add. The `icon` slot overrides it.
- `accelerator`: Shortcut text, such as "Ctrl+N": shown in the "..." menu, and in a tooltip on the bar, "Add (Ctrl+N)", unless the command has a tooltip of its own. It is display only.
- `label-position`: `collapsed` hides the label in the bar whatever the bar's `default-label-position`. One of `default`, `collapsed`. Default 'default'.
- `dynamic-overflow-order`: When the bar is too narrow, the order in which commands go into the "..." menu: 1 first, then 2, and so on; commands with the same number go together. Commands without one go last, from the end of the bar.
- event `input`: The user turned it on or off.
- event `change`: The user turned it on or off.
- event `click`: The command was chosen; `checked` has already changed. A command bar closes.
- slot `icon`: An icon of your own (an `<svg>` or `<img>`, 16 by 16) in place of the `icon` glyph.

### `<win-app-bar-separator>`

- `dynamic-overflow-order`: As on a command: when it goes into the "..." menu, where it is not shown.

```html
<win-command-bar aria-label="Document">
  <win-app-bar-button icon="&#xE710;" label="Add" accelerator="Ctrl+N"></win-app-bar-button>
  <win-app-bar-button icon="&#xE70F;" label="Edit" accelerator="Ctrl+E"></win-app-bar-button>
  <win-app-bar-button icon="&#xE72D;" label="Share"></win-app-bar-button>
  <win-app-bar-separator></win-app-bar-separator>
  <win-app-bar-toggle-button icon="&#xE8DD;" label="Bold"></win-app-bar-toggle-button>
  <win-app-bar-button slot="secondary" icon="&#xE713;" label="Settings" accelerator="Ctrl+I"></win-app-bar-button>
  <win-app-bar-button slot="secondary" icon="&#xE74D;" label="Delete" accelerator="Del"></win-app-bar-button>
  <win-app-bar-separator slot="secondary"></win-app-bar-separator>
  <win-app-bar-toggle-button slot="secondary" label="Show hidden files" checked></win-app-bar-toggle-button>
</win-command-bar>
<output>Choose a command.</output>
```

```js
const bar = document.querySelector('win-command-bar');
const said = document.querySelector('output');
bar.addEventListener('click', (e) => {
  if (e.target === bar) return;
  const checked = 'checked' in e.target ? (e.target.checked ? ' (on)' : ' (off)') : '';
  said.textContent = e.target.label + checked;
});
```

## MenuBar

Use a menu bar when an app has more commands than fit in a command bar, such as an editor. Put it at the top of the window. While one menu is open, the pointer or the Left and Right arrow keys open the others.

### `<win-menu-bar>`

- property `items`: The menus, in order.
- property `openItem`: The item whose menu is open.
- method `focus(options)`: Focus the item that had the focus last, or the first one.
- content: The menus: `win-menu-bar-item` elements.

### `<win-menu-bar-item>`

- `text`: What the menu is called, in the bar.
- property `isOpen`: Whether the menu is open.
- method `showMenu()`: Open the menu under the item, and close the bar's other one.
- method `hideMenu()`: Close the menu.
- content: The commands: `win-menu-flyout-item`, `win-menu-flyout-sub-item` and `win-menu-flyout-separator` elements.

```html
<win-menu-bar aria-label="Notes">
  <win-menu-bar-item text="File">
    <win-menu-flyout-item value="new">New</win-menu-flyout-item>
    <win-menu-flyout-item value="open">Open...</win-menu-flyout-item>
    <win-menu-flyout-item value="save">Save</win-menu-flyout-item>
    <win-menu-flyout-item value="exit">Exit</win-menu-flyout-item>
  </win-menu-bar-item>
  <win-menu-bar-item text="Edit">
    <win-menu-flyout-item value="undo">Undo</win-menu-flyout-item>
    <win-menu-flyout-item value="cut">Cut</win-menu-flyout-item>
    <win-menu-flyout-item value="copy">Copy</win-menu-flyout-item>
    <win-menu-flyout-item value="paste">Paste</win-menu-flyout-item>
  </win-menu-bar-item>
  <win-menu-bar-item text="Help">
    <win-menu-flyout-item value="about">About</win-menu-flyout-item>
  </win-menu-bar-item>
</win-menu-bar>
<output>Choose a command.</output>
```

```js
const said = document.querySelector('output');
document.querySelector('win-menu-bar').addEventListener('click', (e) => {
  if (e.target.localName === 'win-menu-flyout-item') said.textContent = 'You chose ' + e.target.value;
});
```

## MenuFlyout

Use a menu for commands that do not need to be in view all the time. Items can also be switches, or one of a group.

### `<win-menu-flyout>`

- property `items`: The menu's items, in order.
- `open`: Whether the flyout is showing. Setting it opens beside the `anchor` element.
- `anchor`: The id of the element that opens the flyout and that it is placed against.
- `placement`: Where it opens beside its anchor. Unset means `top`, WinUI's default; a drop-down button opens it `bottom-start`. One of `top`, `bottom`, `left`, `right`, `top-start`, `top-end`, `bottom-start`, `bottom-end`, `left-start`, `left-end`, `right-start`, `right-end`.
- `trigger`: What opens it from the anchor: `click` (a button's Flyout) or `contextmenu` (ContextFlyout). Default 'click'.
- method `showAt(anchor, options)`: Open beside `anchor` (default: the `anchor` attribute's element), or at a point with `{ x, y }`.
- method `show()`: Open beside the `anchor` element.
- method `hide()`: Close it.
- event `open`: The menu opened.
- event `close`: The menu closed.
- content: `win-menu-flyout-item`, `win-menu-flyout-sub-item` and `win-menu-flyout-separator` elements.

### `<win-menu-flyout-item>`

- `type`: `normal` (MenuFlyoutItem), `toggle` (ToggleMenuFlyoutItem) or `radio` (RadioMenuFlyoutItem). Default 'normal'.
- `checked`: Whether a toggle or radio item is on.
- `group`: The radio group. Radio items with the same group in one menu are exclusive; items with no group are grouped with their ungrouped radio siblings.
- `accelerator`: Shortcut text shown at the end of the row, e.g. "Ctrl+S". It is display only.
- `value`: A value for the click handler to read. Not used by the menu.
- `icon`: A Segoe Fluent Icons glyph shown in the icon column, e.g. "&#xE74E;". For any other icon, put an element in the `icon` slot.
- event `click`: The item was chosen, by pointer or by Enter/Space.
- event `change`: A toggle or radio item changed `checked` because the user chose it.
- content: The item's text.
- slot `icon`: An icon for the icon column; overrides the `icon` attribute.

### `<win-menu-flyout-sub-item>`

- `text`: The row's text. The element's children are the sub-menu.
- property `subMenuOpen`: Whether the sub-menu is showing.
- method `openSubMenu(focusFirst)`: Show the sub-menu beside the item; with `focusFirst`, move focus to its first item.
- method `closeSubMenu()`: Hide the sub-menu, and any sub-menu it has open.
- `icon`: A Segoe Fluent Icons glyph shown in the icon column, e.g. "&#xE74E;". For any other icon, put an element in the `icon` slot.
- content: The sub-menu's items: `win-menu-flyout-item`, `win-menu-flyout-sub-item` and `win-menu-flyout-separator`.
- slot `icon`: An icon for the icon column; overrides the `icon` attribute.

### `<win-menu-flyout-separator>`

Nothing to set.

```html
<win-button id="options-menu">Options</win-button>
<win-menu-flyout anchor="options-menu" label="Options" placement="bottom-start">
  <win-menu-flyout-item icon="&#xE72C;" accelerator="Ctrl+R">Reset</win-menu-flyout-item>
  <win-menu-flyout-separator></win-menu-flyout-separator>
  <win-menu-flyout-item type="toggle" checked>Repeat</win-menu-flyout-item>
  <win-menu-flyout-item type="toggle">Shuffle</win-menu-flyout-item>
  <win-menu-flyout-separator></win-menu-flyout-separator>
  <win-menu-flyout-sub-item text="Send to">
    <win-menu-flyout-item>Bluetooth</win-menu-flyout-item>
    <win-menu-flyout-item>Desktop</win-menu-flyout-item>
  </win-menu-flyout-sub-item>
</win-menu-flyout>
```
