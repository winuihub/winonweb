# Changelog

The packages `@winonweb/tokens`, `@winonweb/components`, `@winonweb/react` and `@winonweb/vue` are
released together, with the same version. [todo.md](todo.md#versioning) says what the numbers mean.

## 0.1.0-beta.5 (December 25, 2026)

Eight new controls, which makes 47: a menu bar, a title bar, a grid and a tree of items, a table, and three to resize
the parts of a page. Also guides for coding agents, in the packages. Nothing is renamed or removed.

- **TableView** (`win-table-view`, `win-table-view-column`): WinUI's new table, which is still experimental in the Windows
  App SDK. Rows from an array, sorting, columns that can be resized, one selected row, three densities and grid lines,
  all with the keyboard too. A column's `cellTemplate` puts other controls in the cells. Editing, grouping and frozen
  columns are not there yet.
- **TreeView** (`win-tree-view`, `win-tree-view-item`): items in items. One can be selected, or several with check boxes that
  follow what is in them. Items can be added when their parent opens.
- **GridView** (`win-grid-view`, with items and groups): tiles in rows, with all that ListView has: selection, groups,
  items that can be pressed, and motion when they change.
- **MenuBar** (`win-menu-bar`, `win-menu-bar-item`): File, Edit and Help over an app, with the items of a MenuFlyout.
- **TitleBar** (`win-title-bar`): the top row of an app, with a back button, a pane button, the name and room for a search
  box. In an installed web app with `window-controls-overlay` it is made to be the window's own title bar.
- **GridSplitter**, **ContentSizer** and **PropertySizer** (`win-grid-splitter`, `win-content-sizer`, `win-property-sizer`), from
  the Windows Community Toolkit: drag, or use the arrow keys, to resize the columns of a grid, an element or a value.
- **Icons** outside Windows: five more, for the new controls and their examples.
- **Guides for coding agents** in `@winonweb/react`, `@winonweb/vue` and `@winonweb/components`, in the folder `guides`: setup, the
  shell of an app, forms, lists, styling, testing, and each control, with the names of that package and that version.
- **A plugin for coding agents**, `winonweb`, with the skill `build-app`. It uses those guides to build real web apps. The
  plugin `winui-prototype` stays for trying an idea, and for the way to a native app.

## 0.1.0-beta.4 (December 23, 2026)

Restyling by WinUI's names for every control, WinUI's motion for pages and lists, and long lists that show many times
faster. Nothing is renamed or removed. The items of a ListView now move when others are added or removed.

- **Restyling a control** by WinUI's names works for every control: 805 names, where beta.3 had 177.
  `CheckBoxCheckBackgroundFillChecked` is `--win-check-box-check-background-fill-checked`. The gallery lists them on each
  control's API page, and its search finds them. The colors without them are the same as before.
- **Page transitions**: `pageTransition()` of `@winonweb/tokens/motion` changes a page the way WinUI navigates:
  `entrance`, `drill-in` and the slides, forward and back. NavigationView's `selectionchanged` says which one fits, in
  `detail.transition`.
- **ListView**: when items are added or removed, the others move to their new places, the new ones fade in and the removed
  ones fade out, with WinUI's timing. The attribute `no-item-transitions` turns it off. For a tenth of a second a copy
  of a removed item is still a child of the list, in the slot `win-leaving`: use `list.items` rather than its children.
- **ListView** shows long lists many times faster: each row was measured on its own, which laid out the whole list again
  for every row. 5000 rows of text took ten seconds in Chromium, and take less than half a second now.
- **SelectorBar** that scrolls shows all of its last item when that is selected at first. A pixel of it was cut off.
- **High contrast** ignores these names on every control. In beta.3 a few still came through, as the fill of a text box
  under the pointer.
- **High contrast**: an item of a ComboBox has the highlight behind it under the pointer, as in WinUI. The text of a pressed
  item of a Segmented and of a disabled tab under the pointer can be read.
- **ListView**: the check mark is a little lighter while an item is pressed, as in WinUI.
- **SettingsCard**: a disabled card that can be clicked no longer lights up under the pointer.

## 0.1.0-beta.3 (December 23, 2026)

More of WinUI than its controls: border brushes, restyling by WinUI's names and a theme that is remembered. Also a
plugin for coding agents, and the first fixes to the controls. Nothing is renamed or removed.

- **Border brushes** for elements of your own, as classes: `win-control-elevation-border`,
  `win-accent-control-elevation-border`, `win-text-control-elevation-border`, with the accent edge while it has the
  focus, and `win-circle-elevation-border`.
- **Restyling a control** by WinUI's names (lightweight styling): `ButtonBackgroundPointerOver` is
  `--win-button-background-pointer-over`, on one control, a part of the page or the whole app. 177 names, for the
  buttons, the text boxes and NavigationView. Other controls follow.
- **Light, dark or system, remembered**: `@winonweb/tokens/theme` has `applyTheme`, `savedTheme`, `actualTheme`,
  `onThemeChange` and `themeScript`, which keeps the wrong theme from flashing while a page loads.
- **The gallery** has a section Design: color, borders, typography, materials, corners and shadows, spacing, motion,
  icons and restyling. The search finds every theme resource by its CSS or its XAML name, to copy for either.
- **A plugin for coding agents**, `winui-prototype`, from this repository: its skill `prototype` turns an idea
  into a clickable page, and `build-native` turns that page into a WinUI 3 app. See the
  [README](README.md#from-a-web-prototype-to-native-winui).
- **A theme on a part of the page** (`data-win-theme` on any element) works in production builds. Vite, Next and Nuxt
  rewrite the tokens for older browsers, and it did nothing there, nor in the file for CDNs or in the gallery's
  "Show in dark". If you set your own value for a color token on `:root`, set it on such an element too.
- **CommandBar**: WinUI's tooltips. The "..." button says "See more" or "See less" (`see-more-label` and
  `see-less-label`), and a command in the bar with an `accelerator` says it too: "Add (Ctrl+N)". A tooltip of your
  own on a command goes first.
- **Flyouts, menus, ComboBox, CommandBar, DatePicker, TimePicker and NavigationView's menus** close on a scroll only
  when it moves what they belong to. Opened by script right after a scroll (`scrollIntoView()`, then `open`), they
  no longer close at once, and a list that scrolls elsewhere on the page does not close them.
- **CheckBox and RadioButton**: the lines of a wrapped label are as close as WinUI's (18.6 pixels, not 20), and the
  CheckBox's box is centered on them.
- **MenuFlyout, ComboBox and NumberBox**: the shadow shows through the border of the menu, list or popup, as in
  WinUI. The border is now part of its shadow, so `::part(menu)`, `::part(listbox)` and `::part(popup)` have a
  `box-shadow` where they had a `border`.
- **NavigationView**: text in the slots `pane-header`, `pane-custom-content` and `pane-footer` no longer disappears
  while the pane is open over the page.
- **InfoBar and TeachingTip**: the corners of the close button's focus ring are as round as WinUI's.

## 0.1.0-beta.2 (December 22, 2026)

New pages on npm. The controls and the tokens are the same as in beta.1.

- **READMEs** that start with what each package is, how to install it and which controls it has, with
  examples that were tried.
- **Corrected**: the size of all controls together (132 kB gzipped), and the list of what `v-model` binds
  in Vue.
- **npm's `latest`** is the newest beta until there is a stable version, so that a plain `npm install` gets it.

## 0.1.0-beta.1 (December 22, 2026)

The first beta. Names and APIs may still change.

- **Tokens**: WinUI 3's colors, type, shape, elevation and motion as CSS custom properties, in light,
  dark and high contrast, with any accent color. Also as typed JavaScript and as JSON.
- **39 controls** as web components, in HTML or any framework: 36 of WinUI 3, and Segmented,
  SettingsCard and SettingsExpander of the Windows Community Toolkit.
- **React and Vue packages** with XAML's names, typed properties and events, and `v-model` in Vue.
- **Server rendering** works in Next.js, Nuxt and Angular, each tried with all or most of the controls.
- **Accessibility**: every control is checked with axe in light, dark and high contrast, also with its menu,
  list or dialog open. Not yet tried with a real screen reader.
- **Icons on every system**: WinUI's own on Windows, and Microsoft's Fluent UI System Icons elsewhere.
- **One script and one stylesheet** with every control, for pages without a build, at
  `https://cdn.winuihub.com/winonweb/`.
